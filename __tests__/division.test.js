import { jest } from '@jest/globals';
import {
  generateRandomMathQuestion,
  validateAnswer,
  validateAnswerFlexible,
  validateAnswerWithFeedback,
  validateAnswers,
} from '../index.js';

afterEach(() => jest.restoreAllMocks());

function divide(a, b, precision) {
  const min = Math.min(1, a, b);
  const max = Math.max(100, a, b);
  const draw = (value) => (value - min + 0.5) / (max - min + 1);
  jest
    .spyOn(Math, 'random')
    .mockReturnValueOnce(draw(a))
    .mockReturnValueOnce(draw(b));
  return generateRandomMathQuestion({
    OPERATIONS: ['/'],
    NUMBER_RANGE: { min, max },
    DIVISION_PRECISION: precision,
    AVOID_DIVISION_BY_ZERO: false,
    AVOID_NEGATIVE_RESULTS: false,
  });
}

test.each([
  [3, 40, 2, '0.08'],
  [29, 40, 2, '0.73'],
  [-5, 2, 2, '-2.50'],
  [3, -40, 2, '-0.08'],
  [-3, -40, 2, '0.08'],
  [-5, 2, 0, '-3'],
  [-1, 3, 0, '0'],
  [-1, 1000, 2, '0.00'],
  [1, 10000000, 7, '0.0000001'],
  [1, 3, 100, '0.' + '3'.repeat(100)],
  [2, 3, 100, '0.' + '6'.repeat(99) + '7'],
])('formats %i / %i at %i places as %s', (a, b, places, expected) => {
  const question = divide(a, b, places);
  expect(question.operands).toEqual([a, b]);
  expect(question.answer).toBe(expected);
  expect(question.numericAnswer).toBe(a / b);
  expect(validateAnswer(question, expected)).toBe(true);
  expect(validateAnswer(question, question.numericAnswer)).toBe(true);
  expect(validateAnswers([{ question, answer: expected }])[0].isValid).toBe(
    true
  );
  expect(validateAnswerFlexible(question, expected)).toBe(true);
  expect(validateAnswerWithFeedback(question, expected).isValid).toBe(true);
  expect(validateAnswerFlexible(question, question.numericAnswer)).toBe(true);
});

test('strict text checks still require integers at zero precision', () => {
  const question = divide(5, 2, 0);
  expect(validateAnswer(question, '3')).toBe(true);
  expect(validateAnswer(question, '2.5')).toBe(false);
  expect(validateAnswer(question, 2.5)).toBe(true);
  expect(validateAnswer(question, 2.51)).toBe(false);
});

test('all 10,000 default divisions agree with integer cents and validate', () => {
  const random = jest.spyOn(Math, 'random');
  const failures = [];
  for (let a = 1; a <= 100; a++) {
    for (let b = 1; b <= 100; b++) {
      random
        .mockReturnValueOnce((a - 0.5) / 100)
        .mockReturnValueOnce((b - 0.5) / 100);
      const q = generateRandomMathQuestion({ OPERATIONS: ['/'] });
      // Independent reference: increment the whole cents for a half-cent or more.
      const cents =
        Math.floor((100 * a) / b) + Number(2 * ((100 * a) % b) >= b);
      const expected = (cents / 100).toFixed(2);
      if (
        q.answer !== expected ||
        !validateAnswer(q, expected) ||
        !validateAnswer(q, String(q.numericAnswer)) ||
        !validateAnswerFlexible(q, expected)
      ) {
        failures.push({ a, b, expected, actual: q.answer });
      }
    }
  }
  expect(failures).toEqual([]);
});

test('strict validation rounds both sides of zero symmetrically', () => {
  const q = divide(-1, 1000, 2);
  expect(q.answer).toBe('0.00');
  for (const input of ['-0.001', '0.001', '-0.00499', '0.00499']) {
    expect(validateAnswer(q, input)).toBe(true);
    expect(validateAnswers([{ question: q, answer: input }])[0].isValid).toBe(
      true
    );
  }
  for (const input of ['-0.005', '0.005', '-0.00']) {
    expect(validateAnswer(q, input)).toBe(false);
  }
});
