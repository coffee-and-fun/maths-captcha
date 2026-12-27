import { jest } from '@jest/globals';
import { findOperands } from '../src/question-types/arithmetic-bounds.js';
import {
  generateQuestionWithConstraints,
  registerQuestionType,
  resetConfig,
  setConfig,
  unregisterQuestionType,
  validateAnswer,
} from '../index.js';

afterEach(() => {
  jest.restoreAllMocks();
  resetConfig();
  unregisterQuestionType('arithmetic');
});

describe('tight arithmetic constraints', () => {
  test.each([
    ['+', 2, 0.99],
    ['+', 200, 0],
    ['-', 99, 0.5],
    ['*', 97 * 89, 0],
    ['/', 1 / 97, 0.5],
    ['%', 99 % 100, 0.5],
  ])(
    'finds a valid %s pair for %s even when random draws miss',
    (operation, target, draw) => {
      jest.spyOn(Math, 'random').mockReturnValue(draw);
      const q = generateQuestionWithConstraints({
        operations: [operation],
        minResult: target,
        maxResult: target,
      });
      expect(q.numericAnswer).toBe(target);
      expect(q.operation).toBe(operation);
      expect(q.operands.every((n) => n >= 1 && n <= 100)).toBe(true);
      expect(validateAnswer(q, q.answer)).toBe(true);
    }
  );

  test('finds a feasible operation in a mixed list with fractional bounds', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const q = generateQuestionWithConstraints({
      operations: ['-', '+'],
      minResult: 199.9,
      maxResult: 200.1,
    });
    expect(q.question).toBe('100 + 100');
  });

  test('supports large ranges without enumerating operand pairs', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    const q = generateQuestionWithConstraints({
      operations: ['+'],
      numberRange: { min: 1, max: 1000000000 },
      maxResult: 2,
    });
    expect(q.question).toBe('1 + 1');
  });

  test.each([
    ['+', -20],
    ['-', -9],
    ['*', -90],
    ['/', -10],
    ['%', -9],
  ])('supports negative %s results only when enabled', (operation, target) => {
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    const constraints = {
      operations: [operation],
      numberRange: { min: -10, max: 10 },
      minResult: target,
      maxResult: target,
    };
    expect(() => generateQuestionWithConstraints(constraints)).toThrow(
      /within constraints/
    );
    setConfig({ AVOID_NEGATIVE_RESULTS: false });
    const q = generateQuestionWithConstraints(constraints);
    expect(q.numericAnswer).toBe(target);
  });

  test('does not substitute a built-in for an overridden generator', () => {
    registerQuestionType('arithmetic', () => ({
      type: 'arithmetic',
      operation: 'custom',
      question: 'Ten?',
      operands: [],
      numericAnswer: 10,
      answer: '10',
    }));
    expect(() =>
      generateQuestionWithConstraints({ operations: ['+'], maxResult: 2 })
    ).toThrow(/within constraints/);
  });
});

test('the arithmetic search agrees with exhaustive enumeration on small ranges', () => {
  const operations = {
    '+': (a, b) => a + b,
    '-': (a, b) => a - b,
    '*': (a, b) => a * b,
    '/': (a, b) => a / b,
    '%': (a, b) => a % b,
  };
  const failures = [];
  for (const [operation, compute] of Object.entries(operations)) {
    for (let min = -4; min <= 4; min++) {
      for (let max = min; max <= 4; max++) {
        const answers = new Set();
        for (let a = min; a <= max; a++) {
          for (let b = min; b <= max; b++) {
            const answer = compute(a, b);
            if (Number.isFinite(answer)) answers.add(answer);
          }
        }
        const targets = new Set([...answers, -17, -1, 0, 1, 2, 17, 0.5]);
        for (const target of targets) {
          const pair = findOperands(operation, { min, max }, target, target);
          const valid =
            pair &&
            pair.every((n) => Number.isInteger(n) && n >= min && n <= max) &&
            compute(...pair) === target;
          if (answers.has(target) ? !valid : pair !== null) {
            failures.push({ operation, min, max, target, pair });
          }
        }
      }
    }
  }
  expect(failures).toEqual([]);
});

test.each([
  ['/', 1, 1000000, 7 / 25],
  ['/', -1000000, -1, 1 / 97],
  ['/', -1000000, 1000000, 1 / 97],
  ['/', -1, 1000000, 1 / 97],
  ['/', -1000000, 1, 1 / 97],
  ['*', 1, 1000000, 77777 * 7],
  ['%', 900000, 1000000, 1234],
])(
  'finds a narrow %s target across a wide operand range',
  (operation, min, max, target) => {
    jest.spyOn(Math, 'random').mockReturnValue(0.9);
    const question = generateQuestionWithConstraints({
      operations: [operation],
      numberRange: { min, max },
      minResult: target,
      maxResult: target,
    });
    expect(question.numericAnswer).toBe(target);
    expect(question.operands.every((n) => n >= min && n <= max)).toBe(true);
  }
);

test('search never returns an unsafe product', () => {
  const max = Number.MAX_SAFE_INTEGER;
  expect(findOperands('*', { min: max, max }, 0, Infinity)).toBeNull();
});
