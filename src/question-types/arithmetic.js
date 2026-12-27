import { findOperands, sumOrDifference } from './arithmetic-bounds.js';
import { formatDivision } from '../formatter.js';
import { operations } from '../operations.js';
import { randomInt, randomChoice } from '../random.js';

export function generateArithmetic(config, bounds) {
  const { min, max } = config.NUMBER_RANGE;
  const operation = randomChoice(config.OPERATIONS);
  if (bounds && (operation === '+' || operation === '-')) {
    const lower = config.AVOID_NEGATIVE_RESULTS
      ? Math.max(0, bounds.min)
      : bounds.min;
    const pair = sumOrDifference(
      operation,
      config.NUMBER_RANGE,
      lower,
      bounds.max
    );
    return pair && buildQuestion(config, operation, ...pair);
  }
  const needsDivisor = operation === '/' || operation === '%';
  let num1 = randomInt(min, max);
  let num2 =
    needsDivisor && config.AVOID_DIVISION_BY_ZERO
      ? randomNonzeroInt(min, max)
      : randomInt(min, max);

  if (needsDivisor && num2 === 0) return null;
  if (operation === '-' && config.AVOID_NEGATIVE_RESULTS && num1 < num2) {
    [num1, num2] = [num2, num1];
  }

  return buildQuestion(config, operation, num1, num2);
}

export function findArithmeticQuestion(config, bounds) {
  const lower = config.AVOID_NEGATIVE_RESULTS
    ? Math.max(0, bounds.min)
    : bounds.min;
  if (lower > bounds.max) return null;
  for (const operation of new Set(config.OPERATIONS)) {
    const pair = findOperands(
      operation,
      config.NUMBER_RANGE,
      lower,
      bounds.max
    );
    if (pair) return buildQuestion(config, operation, ...pair);
  }
  return null;
}

function buildQuestion(config, operation, num1, num2) {
  const numericAnswer = operations[operation](num1, num2);
  if (operation !== '/' && !Number.isSafeInteger(numericAnswer)) return null;
  if (config.AVOID_NEGATIVE_RESULTS && numericAnswer < 0) return null;

  return {
    question: `${num1} ${operation} ${num2}`,
    answer:
      operation === '/'
        ? formatDivision(num1, num2, config.DIVISION_PRECISION)
        : String(numericAnswer),
    numericAnswer,
    operation,
    operands: [num1, num2],
    type: 'arithmetic',
  };
}

function randomNonzeroInt(min, max) {
  if (min > 0 || max < 0) return randomInt(min, max);
  if (min === max) return 0;
  // Sample one fewer value, then skip zero without biasing either sign.
  const value = randomInt(min, max - 1);
  return value < 0 ? value : value + 1;
}
