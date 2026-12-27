import { calculateDifficulty, getQuestionStats } from '../index.js';

const root = {
  type: 'power',
  style: 'sqrt',
  question: '√64',
  operands: [64],
  operation: '√',
  numericAnswer: 8,
  answer: '8',
};

test('square roots only have one operand', () => {
  expect(getQuestionStats(root)).toStrictEqual({
    operands: { num1: 64, num2: undefined },
    operation: '√',
    difficulty: 8,
    result: 8,
    hasDecimals: false,
  });
});

test.each([
  ['4', 4, false],
  ['4.00', 4, true],
  ['3', 10 / 3, true],
])(
  'checks the displayed and numeric results of division (%s, %s)',
  (answer, numericAnswer, expected) => {
    const stats = getQuestionStats({
      operation: '/',
      operands: numericAnswer === 4 ? [8, 2] : [10, 3],
      answer,
      numericAnswer,
    });
    expect(stats.hasDecimals).toBe(expected);
  }
);

test.each([
  [20, 2],
  [21, 3],
  [-50, 3],
  [-51, 4],
])('scores operand magnitude at %s', (operand, score) => {
  expect(calculateDifficulty({ operation: '+', operands: [1, operand] })).toBe(
    score
  );
});

test('caps the total difficulty including result and operand bonuses', () => {
  expect(
    calculateDifficulty({
      operation: 'solve',
      operands: [2, 7, 207],
      numericAnswer: 101,
    })
  ).toBe(10);
});

test.each(['custom', 'constructor'])(
  'scores unknown operation %s with the default weight',
  (operation) => {
    expect(calculateDifficulty({ operation, operands: [] })).toBe(2);
  }
);

test('custom difficulty ignores missing and nonnumeric operands', () => {
  expect(calculateDifficulty({ operation: 'custom' })).toBe(2);
  expect(
    calculateDifficulty({ operation: 'custom', operands: [NaN, 60] })
  ).toBe(4);
});
