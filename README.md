# 🧮 @coffeeandfun/maths-captcha

A small Node.js library that generates maths questions and checks answers. It has no runtime dependencies.

Simple arithmetic is easy to automate. For a public form, combine these questions with server-side rate limits and other abuse controls. Keep the expected answer on the server.

Examples of what it can ask:

- `7 + 3`
- `25% of 80`
- `√64`
- `2x + 3 = 11`
- `2, 4, 6, 8, ?`

---

## 📦 Install

```bash
npm install @coffeeandfun/maths-captcha
```

Requires Node.js 16 or newer. The package uses ES modules and includes TypeScript declarations.

---

## 🚀 Quick start

```js
import {
  generateRandomMathQuestion,
  validateAnswer,
} from '@coffeeandfun/maths-captcha';

// Fix the operands for this example. Omit the options for random arithmetic.
const question = generateRandomMathQuestion({
  OPERATIONS: ['+'],
  NUMBER_RANGE: { min: 5, max: 5 },
});
console.log(question.question); // "5 + 5"
console.log(validateAnswer(question, '10')); // true
console.log(validateAnswer(question, '11')); // false
```

Show the user only `question.question`. Store the full object until you check their answer.

---

## 📝 What you get back

For example, an arithmetic question looks like this.

```js
{
  question: '7 + 3',     // The text to show the user
  answer: '10',          // The correct answer as a string
  numericAnswer: 10,     // The correct answer as a number
  operation: '+',        // The operator or category
  operands: [7, 3],      // The numbers used to build the question
  type: 'arithmetic',    // Which question type produced it
}
```

Some types add a `style` field (for example, `square`, `cube`, `geometric`). A square root has only one operand. For division, `answer` is rounded directly from the integer operands to the requested precision. For example, `3 / 40` gives `"0.08"` at two places. The `numericAnswer` field holds the JavaScript number for the unrounded quotient, which can have fewer significant digits than `answer`.

---

## 🎲 Question types

By default the library only asks basic arithmetic. You can switch on more types when you want harder or more varied questions.

| Type         | Example         | Notes                                |
| ------------ | --------------- | ------------------------------------ |
| `arithmetic` | `7 + 3`         | `+` `-` `*` `/` and `%` (modulo)     |
| `power`      | `5^2`, `√64`    | Squares, cubes, perfect square roots |
| `percentage` | `25% of 80`     | Always whole-number answers          |
| `pemdas`     | `(2 + 3) * 4`   | Order of operations                  |
| `solve-x`    | `2x + 3 = 11`   | Solve for `x`                        |
| `sequence`   | `2, 4, 6, 8, ?` | Arithmetic and geometric patterns    |

Turn on extra types with `setConfig`:

```js
import {
  setConfig,
  generateRandomMathQuestion,
} from '@coffeeandfun/maths-captcha';

setConfig({
  QUESTION_TYPES: ['arithmetic', 'power', 'percentage', 'solve-x'],
});

const question = generateRandomMathQuestion();
// e.g. { question: '√64', answer: '8', type: 'power', style: 'sqrt', ... }
```

---

## ✅ Checking answers

There are three ways to check an answer. Pick the one that fits how strict you want to be.

### `validateAnswer(question, userAnswer)`

The default check is strict. Integer text must match exactly after trimming whitespace. For a decimal answer, missing places are padded with zeros and halfway values round away from zero. For `0.00`, both `-0.001` and `0.001` round to zero. The original signed-zero rule still accepts `-0` and rejects `-0.00`.

All validators accept the exact JavaScript `numericAnswer` for a generated division, even at zero or very high precision. Text inputs must use plain decimal notation. For example, the number `1e-7` is accepted for `0.0000001` while the text `"1e-7"` is rejected.

```js
validateAnswer({ answer: '15' }, '15'); // ✅ true
validateAnswer({ answer: '15' }, '15.0'); // ❌ false
validateAnswer({ answer: '15' }, '16'); // ❌ false
validateAnswer({ answer: '1.34' }, '1.335'); // true
validateAnswer({ answer: '-2.50' }, '-2.5'); // true
```

### `validateAnswerFlexible(question, userAnswer)`

Flexible checks accept equivalent decimal forms. A positive `TOLERANCE` allows differences strictly below that limit, provided they preserve the displayed decimal places. For example, an expected answer of `0.333333333333` rejects `0.333333333334` even with the default tolerance.

For division with decimal places and positive tolerance, an input that rounds to the displayed answer is sufficient. Changing the global precision later leaves existing questions alone.

Set `TOLERANCE` to `0` to require the exact decimal value of the stored answer or the unrounded division result. Pass high-precision answers as strings to preserve every digit. JavaScript may already have rounded a numeric input before validation.

```js
const q = { answer: '4.00', numericAnswer: 4, operation: '/' };

validateAnswerFlexible(q, '4'); // ✅ true
validateAnswerFlexible(q, '4.0'); // ✅ true
validateAnswerFlexible(q, '4.00'); // ✅ true
validateAnswerFlexible(q, '3.99'); // ❌ false

const third = { answer: '0.33', numericAnswer: 1 / 3, operation: '/' };
validateAnswerFlexible(third, '0.33'); // true
validateAnswerFlexible(third, '0.33333'); // true
validateAnswerFlexible(third, '0.34'); // false
```

### `validateAnswerWithFeedback(question, userAnswer)`

Runs the same check as `validateAnswerFlexible` and explains the result. The returned object includes the answer, so keep it on the server.

```js
validateAnswerWithFeedback(question, 'abc');
// {
//   isValid: false,
//   reason: 'Invalid numeric format',
//   userInput: 'abc',
//   expected: '10'
// }
```

### Batch checks

Use `validateAnswers` to run the strict check on each pair. The results include the expected answers.

```js
validateAnswers([
  { question: q1, answer: '10' },
  { question: q2, answer: '7' },
]);
// [
//   { question: '5 + 5', isValid: true, expectedAnswer: '10' },
//   { question: '14 - 7', isValid: true, expectedAnswer: '7' },
// ]
```

---

## ⚙️ Configuration

Pass settings to a generator for one call. Use `setConfig` for shared defaults across the process. Both copy the supplied range and lists, and `getConfig()` returns an independent copy. `DEFAULT_CONFIG` is read-only.

```js
import { setConfig, getConfig, resetConfig } from '@coffeeandfun/maths-captcha';

setConfig({
  DIVISION_PRECISION: 3,
  NUMBER_RANGE: { min: 1, max: 50 },
  OPERATIONS: ['+', '-', '*'],
  QUESTION_TYPES: ['arithmetic', 'power'],
  AVOID_NEGATIVE_RESULTS: true,
  AVOID_DIVISION_BY_ZERO: true,
});

getConfig(); // Read the current settings
resetConfig(); // Restore the defaults
```

### Default settings

| Option                   | Default                |
| ------------------------ | ---------------------- |
| `DIVISION_PRECISION`     | `2`                    |
| `NUMBER_RANGE`           | `{ min: 1, max: 100 }` |
| `OPERATIONS`             | `['+', '-', '*', '/']` |
| `QUESTION_TYPES`         | `['arithmetic']`       |
| `AVOID_NEGATIVE_RESULTS` | `true`                 |
| `AVOID_DIVISION_BY_ZERO` | `true`                 |
| `MAX_ATTEMPTS`           | `10`                   |
| `TOLERANCE`              | `1e-10`                |

### Accepted settings

- `NUMBER_RANGE` uses inclusive safe integer bounds with `min <= max`. It and `OPERATIONS` apply to arithmetic questions. Other built-in types choose their own operands. Integer results outside JavaScript’s safe range are discarded.
- `OPERATIONS` must contain at least one of `+`, `-`, `*`, `/` or `%`. Every entry must be supported. `QUESTION_TYPES` must contain at least one name. Names are resolved when generating a question.
- `DIVISION_PRECISION` is an integer from 0 through 100. You can also pass it directly, as in `generateRandomMathQuestion(3)`.
- `AVOID_DIVISION_BY_ZERO` skips zero when choosing a divisor. If disabled, a zero draw uses up an attempt. Division and modulo never produce an invalid answer.
- `MAX_ATTEMPTS` is a positive integer. `TOLERANCE` is a finite nonnegative number. The two `AVOID_` settings are booleans.

Unknown keys throw before changing the active configuration. Use uppercase keys with `setConfig`, `generateRandomMathQuestion` and `generateMultipleQuestions`. Use camelCase with `generateQuestionWithConstraints`.

| Configuration key    | Constraint key  |
| -------------------- | --------------- |
| `OPERATIONS`         | `operations`    |
| `NUMBER_RANGE`       | `numberRange`   |
| `DIVISION_PRECISION` | `precision`     |
| `QUESTION_TYPES`     | `questionTypes` |

### Difficulty examples

Easy mode for kids:

```js
setConfig({
  QUESTION_TYPES: ['arithmetic'],
  OPERATIONS: ['+'],
  NUMBER_RANGE: { min: 1, max: 10 },
});
```

Harder mode for adults:

```js
setConfig({
  QUESTION_TYPES: ['arithmetic', 'pemdas', 'solve-x', 'sequence'],
  NUMBER_RANGE: { min: 1, max: 50 },
});
```

---

## 📚 Generating in bulk

The count defaults to one and must be a nonnegative integer. You can pass the same options as for a single question in the second argument.

```js
import { generateMultipleQuestions } from '@coffeeandfun/maths-captcha';

const ten = generateMultipleQuestions(10);
```

## 🎯 Generating with limits

If you need a question that fits specific bounds:

```js
import { generateQuestionWithConstraints } from '@coffeeandfun/maths-captcha';

const easy = generateQuestionWithConstraints({
  operations: ['+'],
  numberRange: { min: 1, max: 10 },
  maxResult: 20,
});
```

The optional `minResult` and `maxResult` bounds include both endpoints and apply to the unrounded `numericAnswer`. You can also pass `precision` and `questionTypes`.

Addition and subtraction choose a reachable result and work back to suitable operands. With the default range, asking for a sum of exactly `2` always gives `1 + 1`.

If random selection misses, built-in arithmetic gets a second pass. It constructs a valid remainder directly and checks possible second operands for products and quotients. For ranges wider than 100,000 integers, it limits the search to the ends of the range and, when applicable, values near zero. A rare product or quotient in a wider range can still be missed.

Other question types use up to `Math.max(MAX_ATTEMPTS, 100)` random attempts. Generation throws if it cannot find a matching question. Catch the error if you want to offer a different challenge.

---

## 🔌 Adding your own question type

A generator receives a fresh copy of the settings on every attempt. Changes to that copy stay local to the attempt. Registering a built-in name overrides it until you unregister that name. `resetConfig()` leaves the registry alone.

The library checks each custom result before returning it. Invalid results throw a `TypeError` naming the custom type and the problem.

- Use nonempty strings for `question`, `operation` and the optional `style`. Set `type` to the registered name.
- Provide an `operands` array of finite numbers. Use `[]` for a question without operands.
- Supply a plain decimal string for `answer` and a matching finite number for `numericAnswer`. Write zero without a minus sign.
- For `/`, include the dividend and nonzero divisor in `operands`. Store the unrounded quotient in `numericAnswer` and its rounded representation in `answer`.

Validators also reject contradictory answer fields in questions passed directly to them.

```js
import {
  registerQuestionType,
  setConfig,
  generateRandomMathQuestion,
} from '@coffeeandfun/maths-captcha';

registerQuestionType('double', () => {
  const n = Math.floor(Math.random() * 20) + 1;
  return {
    question: `Double ${n}`,
    answer: String(n * 2),
    numericAnswer: n * 2,
    operation: 'custom',
    operands: [n],
    type: 'double',
  };
});

setConfig({ QUESTION_TYPES: ['double'] });

generateRandomMathQuestion();
// { question: 'Double 7', answer: '14', ... }
```

To stop using the custom type, select the default settings before removing it.

```js
import {
  resetConfig,
  unregisterQuestionType,
} from '@coffeeandfun/maths-captcha';
resetConfig();
unregisterQuestionType('double');
```

To see every type that is currently available:

```js
import { listQuestionTypes } from '@coffeeandfun/maths-captcha';
listQuestionTypes();
// ['arithmetic', 'power', 'percentage', 'pemdas', 'solve-x', 'sequence']
```

---

## 🌐 Using it with Express

This example uses one challenge per session and discards it after an attempt or five minutes. Set `SESSION_SECRET` in your environment. For production, configure a persistent session store and rate limits. Apply the check in the route that performs the protected action.

```js
import express from 'express';
import session from 'express-session';
import {
  generateRandomMathQuestion,
  validateAnswer,
} from '@coffeeandfun/maths-captcha';

const app = express();
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
  })
);

app.get('/captcha', (req, res) => {
  const question = generateRandomMathQuestion();
  req.session.captcha = { question, expiresAt: Date.now() + 5 * 60_000 };
  res.set('Cache-Control', 'no-store');
  res.json({ question: question.question });
});

app.post('/verify', (req, res) => {
  const challenge = req.session.captcha;
  delete req.session.captcha;
  if (!challenge || Date.now() >= challenge.expiresAt) {
    return res.status(400).json({ correct: false });
  }

  const correct = validateAnswer(challenge.question, req.body?.answer);
  res.json({ correct });
});
```

---

## 📖 API reference

### Generators

| Function                                               | What it does                                   |
| ------------------------------------------------------ | ---------------------------------------------- |
| `generateRandomMathQuestion(precisionOrConfig?)`       | Returns one question.                          |
| `generateMultipleQuestions(count, precisionOrConfig?)` | Returns an array of questions.                 |
| `generateQuestionWithConstraints(constraints)`         | Returns a question that fits the given limits. |
| `registerQuestionType(name, generator)`                | Adds your own question type.                   |
| `unregisterQuestionType(name)`                         | Removes a custom question type.                |
| `listQuestionTypes()`                                  | Lists every available type.                    |

### Validators

| Function                                   | What it does                                      |
| ------------------------------------------ | ------------------------------------------------- |
| `validateAnswer(question, answer)`         | Strict check. Returns `true` or `false`.          |
| `validateAnswerStrict(question, answer)`   | The same as `validateAnswer`. Kept for clarity.   |
| `validateAnswerFlexible(question, answer)` | Accepts equivalent decimal forms.                 |
| `validateAnswerWithFeedback(question, a)`  | Returns an object explaining the result.          |
| `validateAnswers(pairs)`                   | Checks many `{ question, answer }` pairs at once. |
| `checkIfSolvedCorrectly(question, answer)` | Alias for `validateAnswer`.                       |

### Configuration

| Function         | What it does                            |
| ---------------- | --------------------------------------- |
| `getConfig()`    | Returns a copy of the current settings. |
| `setConfig(obj)` | Merges `obj` into the active settings.  |
| `resetConfig()`  | Restores the default settings.          |

### Helpers

| Function                        | What it does                                                           |
| ------------------------------- | ---------------------------------------------------------------------- |
| `getQuestionStats(question)`    | Returns `{ operands, result, operation, difficulty, hasDecimals }`.    |
| `calculateDifficulty(question)` | Returns a difficulty score from 1 to 10.                               |
| `normalizeNumericString(value)` | Trims trailing zeros from a numeric string. For example, `5.00` → `5`. |

---

## 🧪 Testing

```bash
npm ci                  # Install locked development tools
npm run check           # Check formatting, declarations and coverage
npm test                # Run the JavaScript tests
npm run test:types      # Compile the TypeScript usage examples
npm run test:coverage   # Run Jest with coverage
npm run v1              # Run only the version 1 tests
npm run v2              # Run only the version 2 tests
npm run v3              # Run only the version 3 tests
```

The versioned suites cover earlier releases. The division suite checks all 10,000 operand pairs in the default range against an independent rounding calculation. The generation, validation and stats suites cover the current API and regression cases. CI runs `npm run check` on every Node.js version in its matrix.

---

## ⬆️ Upgrading to version 4

The basic `generateRandomMathQuestion()` and `validateAnswer(question, answer)` calls keep the same signatures. If you customize questions or settings, check these changes before upgrading from 3.x.

- `DEFAULT_CONFIG` and its nested values are read-only. Use `setConfig({ DIVISION_PRECISION: 3 })` to change shared settings or pass options to one generator call.
- Unknown keys and invalid settings now throw. Use uppercase keys such as `OPERATIONS` for configuration and camelCase keys such as `operations` for `generateQuestionWithConstraints`. Pass a nonnegative safe integer to `generateMultipleQuestions`.
- Custom generators must return a complete question whose `type` matches the registered name. Validators reject conflicting `answer` and `numericAnswer` values. For division, keep the unrounded quotient in `numericAnswer` and the rounded text in `answer`.
- In TypeScript, check for `undefined` before using `getQuestionStats(question).operands.num1` or `num2`. A question can have fewer than two operands.

If you are upgrading from version 2, version 3 also introduced more question types, custom generators and `resetConfig()`.

---

## 📄 License

MIT. See [LICENSE](LICENSE). 🧡
