import {
  decimalString,
  formatDivision,
  getDecimalPlaces,
  isValidNumericString,
  roundToDecimalPlaces,
} from './formatter.js';

// A stored question can come from a custom generator or be supplied directly
// to a validator. Never treat contradictory fields as two correct answers.
export function hasConsistentAnswer(question, expected) {
  const { numericAnswer, operation, operands } = question;
  if (numericAnswer === undefined) return true;
  if (!Number.isFinite(numericAnswer)) return false;
  if (operation !== '/') return Number(expected) === numericAnswer;

  const places = getDecimalPlaces(expected);
  if (operands !== undefined) {
    if (!Array.isArray(operands) || operands.length !== 2) return false;
    const [a, b] = operands;
    if (
      !Number.isFinite(a) ||
      !Number.isFinite(b) ||
      b === 0 ||
      a / b !== numericAnswer
    ) {
      return false;
    }
    if (Number.isSafeInteger(a) && Number.isSafeInteger(b)) {
      return formatDivision(a, b, places) === expected;
    }
  }

  // Partial questions and decimal operands use the supplied numeric value.
  return (
    Number(expected) === numericAnswer ||
    roundToDecimalPlaces(decimalString(numericAnswer), places) === expected
  );
}

export function checkCustomQuestion(type, question) {
  const invalid = (message) => {
    throw new TypeError(`Custom question "${type}" ${message}`);
  };

  if (!question || typeof question !== 'object' || Array.isArray(question)) {
    invalid('must be a question object');
  }
  if (!Number.isFinite(question.numericAnswer)) {
    invalid('must have a finite numericAnswer');
  }
  for (const field of ['question', 'operation', 'type']) {
    if (typeof question[field] !== 'string' || !question[field].trim()) {
      invalid(`must have a non-empty ${field} string`);
    }
  }
  if (question.type !== type) invalid('must match the registered type');
  if (
    question.style !== undefined &&
    (typeof question.style !== 'string' || !question.style.trim())
  ) {
    invalid('must have a non-empty style string when provided');
  }
  if (
    !Array.isArray(question.operands) ||
    ![...question.operands].every(Number.isFinite)
  ) {
    invalid('must have an operands array of finite numbers');
  }
  const { answer } = question;
  if (!isValidNumericString(answer) || /^-0+(?:\.0+)?$/.test(answer)) {
    invalid('must have a plain decimal answer string with unsigned zero');
  }
  if (!hasConsistentAnswer(question, answer)) {
    invalid('has inconsistent answer and numericAnswer values');
  }
}
