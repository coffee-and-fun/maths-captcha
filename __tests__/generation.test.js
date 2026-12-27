import { jest } from '@jest/globals';
import {
  DEFAULT_CONFIG,
  generateMultipleQuestions,
  generateQuestionWithConstraints,
  generateRandomMathQuestion,
  getConfig,
  listQuestionTypes,
  registerQuestionType,
  resetConfig,
  setConfig,
  unregisterQuestionType,
  validateAnswer,
  validateAnswerFlexible,
  validateAnswerWithFeedback,
} from '../index.js';

function customQuestion(numericAnswer) {
  return {
    question: 'What number is shown?',
    answer: String(numericAnswer),
    numericAnswer,
    operation: 'custom',
    operands: [numericAnswer],
    type: 'custom',
  };
}

afterEach(() => {
  jest.restoreAllMocks();
  resetConfig();
  unregisterQuestionType('arithmetic');
  unregisterQuestionType('custom');
});

describe('configuration', () => {
  test('settings are independent of both the supplied and returned objects', () => {
    const settings = {
      NUMBER_RANGE: { min: 7, max: 7 },
      OPERATIONS: ['+'],
      QUESTION_TYPES: ['arithmetic'],
    };
    setConfig(settings);
    for (const copy of [settings, getConfig()]) {
      copy.NUMBER_RANGE.min = 1;
      copy.OPERATIONS.push('-');
      copy.QUESTION_TYPES.length = 0;
    }

    expect(generateRandomMathQuestion().question).toBe('7 + 7');
    expect(getConfig().OPERATIONS).toEqual(['+']);
    expect(getConfig().NUMBER_RANGE).toEqual({ min: 7, max: 7 });
    resetConfig();
    expect(getConfig()).toEqual(DEFAULT_CONFIG);
  });

  test('per-call options and generator mutations stay local', () => {
    registerQuestionType('custom', (config) => {
      config.OPERATIONS.pop();
      config.NUMBER_RANGE.min = 99;
      return customQuestion(1);
    });
    const options = { QUESTION_TYPES: ['custom'], OPERATIONS: ['-'] };
    expect(generateRandomMathQuestion(options).answer).toBe('1');
    expect(options.OPERATIONS).toEqual(['-']);
    expect(getConfig()).toEqual(DEFAULT_CONFIG);
  });

  test.each([
    ['NUMBER_RANGE', { min: 3, max: 2 }],
    ['NUMBER_RANGE', { min: 0.5, max: 10 }],
    ['NUMBER_RANGE', null],
    ['DIVISION_PRECISION', -1],
    ['DIVISION_PRECISION', 101],
    ['DIVISION_PRECISION', 1.5],
    ['OPERATIONS', []],
    ['OPERATIONS', Array(1)],
    ['OPERATIONS', ['+', '?']],
    ['QUESTION_TYPES', 'power'],
    ['QUESTION_TYPES', ['  ']],
    ['QUESTION_TYPES', []],
    ['MAX_ATTEMPTS', Infinity],
    ['MAX_ATTEMPTS', 0],
    ['TOLERANCE', -1],
    ['TOLERANCE', NaN],
    ['AVOID_NEGATIVE_RESULTS', 'false'],
    ['AVOID_DIVISION_BY_ZERO', null],
  ])('rejects invalid %s (%p) before changing any settings', (key, value) => {
    const invalid = { OPERATIONS: ['*'], [key]: value };
    expect(() => setConfig(invalid)).toThrow(key);
    expect(getConfig()).toEqual(DEFAULT_CONFIG);
    expect(() => generateRandomMathQuestion(invalid)).toThrow(key);
  });

  test('rejects non-object configuration', () => {
    expect(() => setConfig('hello')).toThrow(/Configuration/);
    expect(() => generateRandomMathQuestion([])).toThrow(/Configuration/);
  });

  test('defaults to one question when the batch size is omitted', () => {
    expect(generateMultipleQuestions()).toHaveLength(1);
    expect(generateQuestionWithConstraints().type).toBe('arithmetic');
  });

  test.each([-1, 0.5, NaN, Infinity, '3'])('rejects batch size %p', (count) => {
    expect(() => generateMultipleQuestions(count)).toThrow(/count/);
  });
});

describe('generation limits', () => {
  test.each(['/', '%'])('never substitutes addition for %s', (operation) => {
    const numberRange = { min: 0, max: 0 };
    expect(() =>
      generateQuestionWithConstraints({
        operations: [operation],
        numberRange,
      })
    ).toThrow('Could not generate question within constraints');
    expect(() =>
      generateRandomMathQuestion({
        OPERATIONS: [operation],
        NUMBER_RANGE: numberRange,
        AVOID_DIVISION_BY_ZERO: false,
      })
    ).toThrow(/Could not generate/);
  });

  test.each(['/', '%'])(
    'can pick a nonzero divisor for %s on the first try',
    (operation) => {
      jest.spyOn(Math, 'random').mockReturnValue(0);
      const question = generateRandomMathQuestion({
        NUMBER_RANGE: { min: 0, max: 1 },
        OPERATIONS: [operation],
        MAX_ATTEMPTS: 1,
      });
      expect(question.operands).toEqual([0, 1]);
      expect(question.numericAnswer).toBe(0);
    }
  );

  test('respects the nonnegative setting even with wholly negative operands', () => {
    const options = {
      NUMBER_RANGE: { min: -2, max: -2 },
      OPERATIONS: ['+'],
    };
    expect(() => generateRandomMathQuestion(options)).toThrow(
      /Could not generate/
    );
    expect(
      generateRandomMathQuestion({
        ...options,
        AVOID_NEGATIVE_RESULTS: false,
      }).answer
    ).toBe('-4');
  });

  test('can draw negative divisors from a range spanning zero', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const question = generateRandomMathQuestion({
      NUMBER_RANGE: { min: -1, max: 1 },
      OPERATIONS: ['/'],
    });
    expect(question.operands).toEqual([-1, -1]);
    expect(question.numericAnswer).toBe(1);
  });

  test('avoids arithmetic results outside the safe integer range', () => {
    const max = Number.MAX_SAFE_INTEGER;
    expect(() =>
      generateRandomMathQuestion({
        NUMBER_RANGE: { min: max, max },
        OPERATIONS: ['*'],
      })
    ).toThrow(/Could not generate/);
  });

  test('includes the endpoints and rejects invalid bounds', () => {
    const constraints = {
      operations: ['/'],
      numberRange: { min: 4, max: 4 },
      precision: 0,
      minResult: 1,
      maxResult: 1,
    };
    expect(generateQuestionWithConstraints(constraints).answer).toBe('1');
    expect(() =>
      generateQuestionWithConstraints({
        ...constraints,
        maxResult: 0,
      })
    ).toThrow(/minResult/);
    expect(() =>
      generateQuestionWithConstraints({
        ...constraints,
        minResult: NaN,
      })
    ).toThrow(/minResult/);
  });

  test('checks the unrounded result when filtering custom questions', () => {
    const generate = jest
      .fn()
      .mockReturnValueOnce({
        ...customQuestion(1 / 3),
        question: '1 / 3',
        operation: '/',
        operands: [1, 3],
        answer: '0.33',
      })
      .mockReturnValueOnce(customQuestion(0.33));
    registerQuestionType('custom', generate);
    const question = generateQuestionWithConstraints({
      questionTypes: ['custom'],
      maxResult: 0.33,
    });
    expect(question.numericAnswer).toBe(0.33);
    expect(generate).toHaveBeenCalledTimes(2);
  });

  test('each validator accepts the generated precision even after a config change', () => {
    // The first operand is 1 and the second is 3.
    jest.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(0.99);
    const question = generateRandomMathQuestion({
      NUMBER_RANGE: { min: 1, max: 3 },
      OPERATIONS: ['/'],
      DIVISION_PRECISION: 3,
    });
    setConfig({ DIVISION_PRECISION: 0 });
    expect(question.answer).toBe('0.333');
    expect(validateAnswer(question, question.answer)).toBe(true);
    expect(validateAnswerFlexible(question, question.answer)).toBe(true);
    expect(validateAnswerWithFeedback(question, question.answer).isValid).toBe(
      true
    );
  });
});

describe('question registry', () => {
  test.each(['constructor', 'toString', '__proto__'])(
    'rejects inherited name %s',
    (name) => {
      expect(() =>
        generateRandomMathQuestion({ QUESTION_TYPES: [name] })
      ).toThrow(`Unknown question type: ${name}`);
    }
  );

  test('lists an overridden built-in once and restores it on unregister', () => {
    const builtins = listQuestionTypes();
    registerQuestionType('arithmetic', () => ({
      ...customQuestion(42),
      type: 'arithmetic',
    }));
    expect(listQuestionTypes()).toEqual(builtins);
    expect(generateRandomMathQuestion().answer).toBe('42');
    unregisterQuestionType('arithmetic');
    expect(generateRandomMathQuestion().type).toBe('arithmetic');
  });

  test('reports a malformed custom result immediately', () => {
    const generate = jest.fn(() => ({
      answer: 'Infinity',
      numericAnswer: Infinity,
    }));
    registerQuestionType('custom', generate);
    expect(() =>
      generateRandomMathQuestion({ QUESTION_TYPES: ['custom'] })
    ).toThrow(/numericAnswer/);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  test('rejects blank names at registration', () => {
    expect(() => registerQuestionType('  ', () => ({}))).toThrow(/name/);
  });
});

test('a rejected custom question cannot change the next generator’s constraints', () => {
  const custom = jest.fn((config) => {
    config.OPERATIONS[0] = '-';
    config.NUMBER_RANGE.min = 2;
    config.NUMBER_RANGE.max = 2;
    return customQuestion(10);
  });
  registerQuestionType('custom', custom);
  jest.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(0.9);
  const question = generateQuestionWithConstraints({
    questionTypes: ['custom', 'arithmetic'],
    operations: ['+'],
    numberRange: { min: 1, max: 1 },
    maxResult: 3,
  });
  expect(custom).toHaveBeenCalledTimes(1);
  expect(question.question).toBe('1 + 1');
});

describe('configuration names', () => {
  test.each([
    ['operations', 'OPERATIONS'],
    ['numberRange', 'NUMBER_RANGE'],
    ['questionTypes', 'QUESTION_TYPES'],
    ['precision', 'DIVISION_PRECISION'],
    ['DIVISON_PRECISION', 'DIVISON_PRECISION'],
  ])(
    'reports unknown config option %s without changing active settings',
    (key, correct) => {
      const invalid = { MAX_ATTEMPTS: 3, [key]: ['+'] };
      for (const call of [
        () => setConfig(invalid),
        () => generateRandomMathQuestion(invalid),
        () => generateMultipleQuestions(2, invalid),
        () => generateMultipleQuestions(0, invalid),
      ]) {
        expect(call).toThrow(key);
        expect(call).toThrow(correct);
      }
      expect(getConfig()).toEqual(DEFAULT_CONFIG);
    }
  );

  test.each([
    ['OPERATIONS', 'operations'],
    ['NUMBER_RANGE', 'numberRange'],
    ['minresult', 'minResult'],
    ['DIVISION_PRECISION', 'precision'],
  ])('reports unknown constraint %s and suggests %s', (key, correct) => {
    const generate = () => generateQuestionWithConstraints({ [key]: 1 });
    expect(generate).toThrow(key);
    expect(generate).toThrow(correct);
  });

  test('reports extra keys inside number ranges', () => {
    const range = { min: 2, max: 3, maximum: 4 };
    expect(() => setConfig({ NUMBER_RANGE: range })).toThrow('maximum');
    expect(() =>
      generateQuestionWithConstraints({ numberRange: range })
    ).toThrow('maximum');
  });

  test('preserves bounds supplied by getters as an independent copy', () => {
    class Range {
      get min() {
        return 4;
      }
      get max() {
        return 4;
      }
    }
    setConfig({ NUMBER_RANGE: new Range(), OPERATIONS: ['+'] });
    expect(getConfig().NUMBER_RANGE).toEqual({ min: 4, max: 4 });
    expect(generateRandomMathQuestion().answer).toBe('8');
  });
});

describe('custom question contract', () => {
  test.each([
    [null, 'question'],
    [{ numericAnswer: 4 }, 'question'],
    [{ ...customQuestion(4), question: ' ' }, 'question'],
    [{ ...customQuestion(4), answer: 4 }, 'answer'],
    [{ ...customQuestion(4), answer: '4abc' }, 'answer'],
    [{ ...customQuestion(0), answer: '-0.00' }, 'answer'],
    [{ ...customQuestion(4), operation: '' }, 'operation'],
    [{ ...customQuestion(4), type: undefined }, 'type'],
    [{ ...customQuestion(4), type: 'other' }, 'type'],
    [{ ...customQuestion(4), style: 5 }, 'style'],
    [{ ...customQuestion(4), operands: undefined }, 'operands'],
    [{ ...customQuestion(4), operands: [1, NaN] }, 'operands'],
    [{ ...customQuestion(4), operands: Array(1) }, 'operands'],
    [{ ...customQuestion(4), answer: '99' }, 'numericAnswer'],
    [
      {
        ...customQuestion(99),
        question: '8 / 2',
        operation: '/',
        operands: [8, 2],
        answer: '4.00',
      },
      'numericAnswer',
    ],
  ])('rejects invalid custom result %#', (result, field) => {
    const custom = jest.fn(() => result);
    registerQuestionType('custom', custom);
    expect(() =>
      generateRandomMathQuestion({ QUESTION_TYPES: ['custom'] })
    ).toThrow(field);
    expect(custom).toHaveBeenCalledTimes(1);
  });

  test('accepts an accurately rounded custom division', () => {
    const result = {
      ...customQuestion(0.075),
      question: '3 / 40',
      operation: '/',
      operands: [3, 40],
      answer: '0.08',
      style: 'fraction',
    };
    registerQuestionType('custom', () => result);
    expect(generateRandomMathQuestion({ QUESTION_TYPES: ['custom'] })).toEqual(
      result
    );
  });
});
