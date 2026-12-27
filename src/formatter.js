export function isValidNumericString(value) {
  return typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value);
}

export function getDecimalPlaces(value) {
  const point = value.indexOf('.');
  return point === -1 ? 0 : value.length - point - 1;
}

// JavaScript prints some numbers in exponent notation. Expand only numeric
// values so that text submissions still have to use plain decimal digits.
export function decimalString(value) {
  const text = String(value);
  if (typeof value !== 'number' || !text.includes('e')) return text;

  const [coefficient, exponent] = String(Math.abs(value)).split('e');
  const digits = coefficient.replace('.', '');
  const places = getDecimalPlaces(coefficient) - Number(exponent);
  return formatDigits(digits, places, value < 0);
}

// Scale before dividing so a halfway result like 3 / 40 rounds to 0.08.
// BigInt keeps the remainder exact even at 100 decimal places.
export function formatDivision(numerator, denominator, places) {
  const scaled = BigInt(Math.abs(numerator)) * 10n ** BigInt(places);
  const divisor = BigInt(Math.abs(denominator));
  const rounded = (scaled + divisor / 2n) / divisor;
  const negative = numerator * denominator < 0;
  return formatDigits(String(rounded), places, negative);
}

// Round decimal digits directly so values like 1.335 round to 1.34 even
// when the nearest JavaScript number is slightly below the halfway point.
export function roundToDecimalPlaces(value, places) {
  const negative = value.startsWith('-');
  const [whole, fraction = ''] = (negative ? value.slice(1) : value).split('.');
  let digits = whole + fraction.slice(0, places).padEnd(places, '0');

  if (fraction[places] >= '5') {
    digits = incrementDigits(digits);
  }

  return formatDigits(digits, places, negative);
}

function formatDigits(digits, places, negative) {
  const sign = negative && /[1-9]/.test(digits) ? '-' : '';
  if (places <= 0) return sign + digits + '0'.repeat(-places);
  const padded = digits.padStart(places + 1, '0');
  return sign + padded.slice(0, -places) + '.' + padded.slice(-places);
}

function incrementDigits(digits) {
  let index = digits.length - 1;
  while (digits[index] === '9') index--;
  if (index < 0) return '1' + '0'.repeat(digits.length);
  const next = Number(digits[index]) + 1;
  return digits.slice(0, index) + next + '0'.repeat(digits.length - index - 1);
}

export function normalizeNumericString(value) {
  const trimmed = value.trim();
  if (!isValidNumericString(trimmed)) return trimmed;

  const [whole, fraction = ''] = trimmed.split('.');
  const integer = whole.replace(/^(-?)0+(?=\d)/, '$1');
  let end = fraction.length;
  while (fraction[end - 1] === '0') end--;
  const decimals = fraction.slice(0, end);
  if (decimals) return `${integer}.${decimals}`;
  return integer === '-0' ? '0' : integer;
}

// Compare normalized decimal strings in the same integer units. The extra
// digit records a nonzero tail beyond the precision of both bounds. Its
// magnitude cannot affect the comparison, only whether it is zero.
function comparisonUnits(value, places) {
  const [whole, fraction = ''] = value.split('.');
  const digits = fraction.slice(0, places).padEnd(places, '0');
  const tail = fraction.length > places ? '1' : '0';
  return BigInt(whole + digits + tail);
}

export function withinTolerance(input, expected, tolerance) {
  const limit = decimalString(tolerance);
  const places = Math.max(getDecimalPlaces(expected), getDecimalPlaces(limit));
  const difference =
    comparisonUnits(input, places) - comparisonUnits(expected, places);
  const threshold = comparisonUnits(limit, places);
  return difference > -threshold && difference < threshold;
}
