import { operations } from '../operations.js';
import { randomInt } from '../random.js';

// Subtraction has the same bounds as addition with the second range negated.
// Pick a reachable result, then solve for a pair of operands that gives it.
export function sumOrDifference(operation, range, lower, upper) {
  const { min, max } = range;
  const subtract = operation === '-';
  const secondMin = subtract ? -max : min;
  const secondMax = subtract ? -min : max;
  const firstResult = Math.max(
    min + secondMin,
    Math.ceil(lower),
    Number.MIN_SAFE_INTEGER
  );
  const lastResult = Math.min(
    max + secondMax,
    Math.floor(upper),
    Number.MAX_SAFE_INTEGER
  );
  if (firstResult > lastResult) return null;

  const result = randomInt(firstResult, lastResult);
  const a = randomInt(
    Math.max(min, result - secondMax),
    Math.min(max, result - secondMin)
  );
  return [a, subtract ? a - result : result - a];
}

// For a positive remainder r, either r itself is in range and a larger
// divisor exists, or the smallest possible dividend is min + r.
function positiveRemainder(min, max, lower, upper) {
  const divisor = Math.abs(min) > Math.abs(max) ? min : max;
  const first = Math.max(1, Math.ceil(lower));
  const last = Math.min(max, Math.abs(divisor) - 1, Math.floor(upper));
  if (first > last) return null;
  if (min <= last) return [Math.max(first, min), divisor];
  return min + first <= max ? [min + first, min] : null;
}

function remainderPair({ min, max }, lower, upper) {
  const nonzero = max || min;
  if (nonzero && lower <= 0 && upper >= 0) return [nonzero, nonzero];
  const positive = positiveRemainder(min, max, lower, upper);
  if (positive) return positive;

  // JavaScript's remainder has the sign of the dividend.
  const negative = positiveRemainder(-max, -min, -upper, -lower);
  return negative && [-negative[0], -negative[1]];
}

// A fixed second operand makes products and quotients monotonic in the first.
// Invert the relevant bound, then verify using the original operation. Check
// the neighboring integer too, since (7 / 25) * 25 is slightly above 7.
function pairForSecondOperand(operation, range, lower, upper, b) {
  if (b === 0) return null;
  const bound = b > 0 ? lower : upper;
  const start = operation === '*' ? bound / b : bound * b;
  const first = Math.max(range.min, Math.ceil(start) - 1);
  const last = Math.min(range.max, first + 2);
  for (let a = first; a <= last; a++) {
    const result = operations[operation](a, b);
    if (operation === '*' && !Number.isSafeInteger(result)) continue;
    if (result >= lower && result <= upper) return [a, b];
  }
  return null;
}

// Keep very large requests bounded. Search from both ends, and around zero
// for ranges spanning both signs.
const SEARCH_LIMIT = 100_000;

function* secondOperands({ min, max }) {
  if (max - min < SEARCH_LIMIT) {
    for (let b = min; b <= max; b++) yield b;
    return;
  }
  for (let i = 0; i < SEARCH_LIMIT / 2; i++) {
    yield min + i;
    yield max - i;
    if (min < 0 && max > 0) {
      if (i <= max) yield i;
      if (-i >= min) yield -i;
    }
  }
}

export function findOperands(operation, range, lower, upper) {
  if (operation === '+' || operation === '-') {
    return sumOrDifference(operation, range, lower, upper);
  }
  if (operation === '%') return remainderPair(range, lower, upper);

  if (operation === '*') {
    lower = Math.max(lower, Number.MIN_SAFE_INTEGER);
    upper = Math.min(upper, Number.MAX_SAFE_INTEGER);
    if (range.min <= 0 && range.max >= 0 && lower <= 0 && upper >= 0) {
      return [0, 0];
    }
  }
  for (const b of secondOperands(range)) {
    const pair = pairForSecondOperand(operation, range, lower, upper, b);
    if (pair) return pair;
  }
  return null;
}
