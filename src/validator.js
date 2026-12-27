import { getConfig } from './config.js';
import { hasConsistentAnswer } from './question.js';
import {
  decimalString,
  getDecimalPlaces,
  isValidNumericString,
  normalizeNumericString,
  roundToDecimalPlaces,
  withinTolerance,
} from './formatter.js';

function readInput(value) {
  if (typeof value === 'number') return decimalString(value);
  if (typeof value === 'string') return value.trim();
  return value;
}

export function validateAnswer(question, userAnswer) {
  const input = readInput(userAnswer);
  if (!isValidNumericString(input)) return false;

  const expected = decimalString(question.answer);
  if (
    !isValidNumericString(expected) ||
    !hasConsistentAnswer(question, expected)
  ) {
    return false;
  }

  // A numeric quotient can have more or fewer digits than the formatted
  // answer. Only an exact numeric match bypasses the text formatting rules.
  if (
    question.operation === '/' &&
    typeof userAnswer === 'number' &&
    userAnswer === question.numericAnswer
  ) {
    return true;
  }

  const places = getDecimalPlaces(expected);
  if (places === 0) return input === expected;

  // Only a literal negative decimal zero is disallowed. A nonzero input
  // on either side of zero may round to the displayed answer.
  if (/^-0+\.0+$/.test(input)) return false;
  return roundToDecimalPlaces(input, places) === expected;
}

export {
  validateAnswer as validateAnswerStrict,
  validateAnswer as checkIfSolvedCorrectly,
};

export function validateAnswerFlexible(question, userAnswer) {
  return validateAnswerWithFeedback(question, userAnswer).isValid;
}

export function validateAnswerWithFeedback(question, userAnswer) {
  const userInput = readInput(userAnswer);
  const expected = decimalString(question.answer);
  const invalid = (reason) => ({ isValid: false, reason, userInput, expected });

  if (userInput == null) return invalid('No answer provided');
  if (!isValidNumericString(userInput)) {
    return invalid('Invalid numeric format');
  }

  const userNumber = Number(userInput);
  const expectedNumber = question.numericAnswer ?? Number(expected);
  if (!Number.isFinite(userNumber)) {
    return invalid('User input is not a finite number');
  }
  if (!Number.isFinite(expectedNumber) || !isValidNumericString(expected)) {
    return invalid('Expected answer is not a finite number');
  }

  if (!hasConsistentAnswer(question, expected)) {
    return invalid('Inconsistent answer and numericAnswer');
  }

  const isValid = matchesFlexibleAnswer(userInput, expected, question);
  return {
    userInput,
    userNumber,
    expected,
    expectedNumber,
    isValid,
    reason: isValid ? 'Correct' : 'Incorrect value',
  };
}

function matchesFlexibleAnswer(userInput, expected, question) {
  const input = normalizeNumericString(userInput);
  const displayed = normalizeNumericString(expected);
  if (input === displayed) return true;

  const division = question.operation === '/';
  const target =
    division && question.numericAnswer != null
      ? decimalString(question.numericAnswer)
      : displayed;
  if (input === target) return true;

  const { TOLERANCE } = getConfig();
  if (TOLERANCE === 0) return false;

  // Tolerance must never erase a digit at the question's stored precision.
  const places = getDecimalPlaces(expected);
  if (places > 0) {
    const rounded = normalizeNumericString(roundToDecimalPlaces(input, places));
    if (rounded !== displayed) return false;
    if (division) return true;
  }
  return withinTolerance(input, target, TOLERANCE);
}

export function validateAnswers(pairs) {
  return pairs.map(({ question, answer }) => ({
    question: question.question,
    isValid: validateAnswer(question, answer),
    expectedAnswer: question.answer,
  }));
}
