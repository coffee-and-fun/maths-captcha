import { roundToDecimalPlaces } from '../src/formatter.js';
import {
  checkIfSolvedCorrectly,
  normalizeNumericString,
  resetConfig,
  setConfig,
  validateAnswer,
  validateAnswerFlexible,
  validateAnswerStrict,
  validateAnswerWithFeedback,
} from '../index.js';

afterEach(resetConfig);

describe.each(
  Object.entries({
    validateAnswer,
    validateAnswerStrict,
    checkIfSolvedCorrectly,
  })
)('strict validation with %s', (name, validate) => {
  test.each([
    ['10.00', '9.995', true],
    ['10.00', '9.99499999999999999999', false],
    ['1.30', '1.295', true],
    ['1.30', '1.305', false],
    ['0.00', '-0', true],
    ['0.00', '-0.00', false],
    ['3', '3.0', false],
    ['3', ' 3 ', true],
    ['3', '03', false],
    ['9007199254740993.00', '9007199254740992.995', true],
  ])('checks %s against %s', (answer, input, valid) => {
    expect(validate({ answer }, input)).toBe(valid);
  });
});

describe('flexible validation and feedback', () => {
  const third = { operation: '/', answer: '0.33', numericAnswer: 1 / 3 };

  test.each([
    ['0.33', true],
    [' 0.330 ', true],
    [1 / 3, true],
    ['0.33333', true],
    ['0.335', false],
    ['0.34', false],
    ['0.32', false],
  ])('checks %p against one third at two decimal places', (input, valid) => {
    setConfig({ DIVISION_PRECISION: 6 });
    expect(validateAnswerFlexible(third, input)).toBe(valid);
    expect(validateAnswerWithFeedback(third, input)).toEqual({
      isValid: valid,
      reason: valid ? 'Correct' : 'Incorrect value',
      userInput: String(input).trim(),
      userNumber: Number(input),
      expected: third.answer,
      expectedNumber: third.numericAnswer,
    });
  });

  test('supports negative division and zero decimal places', () => {
    const negative = { operation: '/', answer: '-0.67', numericAnswer: -2 / 3 };
    expect(validateAnswerFlexible(negative, '-0.67')).toBe(true);
    expect(validateAnswerFlexible(negative, '-0.66')).toBe(false);
    const integer = { ...third, answer: '0' };
    expect(validateAnswerFlexible(integer, '0.0')).toBe(true);
    expect(validateAnswerFlexible(integer, 1 / 3)).toBe(true);
    expect(validateAnswerFlexible(integer, 1)).toBe(false);
  });

  test('tolerance zero still permits an exact match', () => {
    setConfig({ TOLERANCE: 0 });
    expect(validateAnswerFlexible({ answer: '3' }, '3.0')).toBe(true);
    expect(validateAnswerFlexible({ answer: '3' }, '3.00000000001')).toBe(
      false
    );
  });

  test('compares unrounded values with the configured tolerance', () => {
    setConfig({ TOLERANCE: 0.01 });
    expect(validateAnswerFlexible({ answer: '3' }, '3.009')).toBe(true);
    expect(validateAnswerFlexible({ answer: '3' }, '3.011')).toBe(false);
  });

  test.each([
    [null, 'No answer provided'],
    [undefined, 'No answer provided'],
    ['1e0', 'Invalid numeric format'],
    ['0x1', 'Invalid numeric format'],
    [[1], 'Invalid numeric format'],
    [{ toString: null }, 'Invalid numeric format'],
    ['9'.repeat(310), 'User input is not a finite number'],
  ])('rejects invalid input %p', (input, reason) => {
    const question = { answer: '1' };
    expect(validateAnswer(question, input)).toBe(false);
    expect(validateAnswerFlexible(question, input)).toBe(false);
    expect(validateAnswerWithFeedback(question, input)).toMatchObject({
      isValid: false,
      reason,
    });
  });

  test('distinguishes adjacent integers beyond JavaScript number precision', () => {
    const question = { answer: '9007199254740993' };
    expect(validateAnswerFlexible(question, '9007199254740993.00')).toBe(true);
    expect(validateAnswerFlexible(question, '9007199254740992')).toBe(false);
  });

  test('rejects an empty expected answer even when the input equals zero', () => {
    expect(validateAnswerFlexible({ answer: '' }, '0')).toBe(false);
  });

  test('rejects non-finite expected values', () => {
    const question = { answer: '1', numericAnswer: Infinity };
    expect(validateAnswerFlexible(question, '1')).toBe(false);
    expect(validateAnswerWithFeedback(question, '1').reason).toBe(
      'Expected answer is not a finite number'
    );
  });
});

test.each([
  ['9007199254740993.00', '9007199254740993'],
  ['0.0000000001000', '0.0000000001'],
  ['-0010.0100', '-10.01'],
  ['-0.000', '0'],
  [' 0100 ', '100'],
  ['1e-10', '1e-10'],
])('normalizes %s without losing significant digits', (input, expected) => {
  expect(normalizeNumericString(input)).toBe(expected);
});

test('rounding to whole numbers handles carries and negative zero', () => {
  expect(roundToDecimalPlaces('99.5', 0)).toBe('100');
  expect(roundToDecimalPlaces('-1.5', 0)).toBe('-2');
  expect(roundToDecimalPlaces('-0.4', 0)).toBe('0');
});

describe('decimal precision', () => {
  test.each([
    ['1', '1.0000000000000001'],
    ['1000000000000000', '1000000000000000.01'],
    ['0.10000000000000001', '0.1'],
    ['0', '0.' + '0'.repeat(350) + '1'],
  ])('zero tolerance distinguishes %s from %s', (answer, input) => {
    setConfig({ TOLERANCE: 0 });
    const q = { answer, numericAnswer: Number(answer) };
    expect(validateAnswerFlexible(q, input)).toBe(false);
    expect(validateAnswerWithFeedback(q, input).isValid).toBe(false);
    expect(validateAnswerFlexible(q, answer)).toBe(true);
  });

  test('zero tolerance permits the displayed and raw division results only', () => {
    setConfig({ TOLERANCE: 0 });
    const third = { answer: '0.33', numericAnswer: 1 / 3, operation: '/' };
    expect(validateAnswerFlexible(third, '0.3300')).toBe(true);
    expect(validateAnswerFlexible(third, 1 / 3)).toBe(true);
    expect(validateAnswerFlexible(third, '0.33000000000000001')).toBe(false);
  });

  test.each([
    ['3.0099999999999999999', true],
    ['3.01', false],
    ['2.990000000000000001', true],
    ['2.99', false],
    ['2.989999999999999999', false],
  ])(
    'compares %s to tolerance without floating point error',
    (input, valid) => {
      setConfig({ TOLERANCE: 0.01 });
      expect(validateAnswerFlexible({ answer: '3' }, input)).toBe(valid);
    }
  );

  test.each([
    [1e-7, '0.0000001'],
    [-1.23e-7, '-0.000000123'],
    [1.2e21, '1200000000000000000000'],
  ])('expands numeric %p while rejecting exponent text', (value, answer) => {
    const q = { answer, numericAnswer: value };
    expect(validateAnswer(q, value)).toBe(true);
    expect(validateAnswer({ answer: value }, answer)).toBe(true);
    expect(validateAnswerFlexible(q, value)).toBe(true);
    expect(validateAnswerWithFeedback(q, value).userInput).toBe(answer);
    expect(validateAnswer(q, String(value))).toBe(false);
    expect(validateAnswerFlexible(q, String(value))).toBe(false);
  });
});

describe('answer consistency', () => {
  test.each([4, '4.00', 99, '99'])(
    'rejects contradictory division metadata for input %p',
    (input) => {
      const q = { answer: '4.00', operation: '/', numericAnswer: 99 };
      expect(validateAnswer(q, input)).toBe(false);
      expect(validateAnswerFlexible(q, input)).toBe(false);
      expect(validateAnswerWithFeedback(q, input)).toMatchObject({
        isValid: false,
        reason: expect.stringMatching(/inconsistent/i),
      });
    }
  );

  test.each(['0.333333333400', '0.333333333334', '0.333333333332'])(
    'default tolerance cannot hide a wrong displayed digit in %s',
    (input) => {
      const q = {
        answer: '0.333333333333',
        operation: '/',
        numericAnswer: 1 / 3,
      };
      expect(validateAnswerFlexible(q, input)).toBe(false);
      expect(validateAnswerWithFeedback(q, input).isValid).toBe(false);
      expect(validateAnswerFlexible(q, '0.3333333333334')).toBe(true);
      expect(validateAnswerFlexible(q, 1 / 3)).toBe(true);
    }
  );

  test('protects significant decimal places for non-division answers too', () => {
    const q = { answer: '0.000000000001' };
    expect(validateAnswerFlexible(q, '0')).toBe(false);
    expect(validateAnswerFlexible(q, '0.0000000000011')).toBe(true);
  });
});

test.each([
  { answer: '1', numericAnswer: NaN },
  { answer: '4', numericAnswer: 4, operation: '/', operands: '82' },
  { answer: '4', numericAnswer: 4, operation: '/', operands: [8] },
  { answer: '4', numericAnswer: 4, operation: '/', operands: [8, 0] },
  { answer: '4', numericAnswer: 4, operation: '/', operands: [NaN, 2] },
  { answer: '4', numericAnswer: 4, operation: '/', operands: [8, Infinity] },
])('rejects malformed answer metadata %#', (q) => {
  expect(validateAnswer(q, q.answer)).toBe(false);
  expect(validateAnswerFlexible(q, q.answer)).toBe(false);
});

test('supports decimal operands in a custom division', () => {
  const q = {
    answer: '0.25',
    numericAnswer: 0.25,
    operation: '/',
    operands: [0.5, 2],
  };
  expect(validateAnswer(q, '0.25')).toBe(true);
  expect(validateAnswerFlexible(q, '0.25')).toBe(true);
});
