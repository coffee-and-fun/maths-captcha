import { checkConstraints, cloneConfig, snapshotConfig } from './config.js';
import { checkCustomQuestion } from './question.js';
import { randomChoice } from './random.js';
import {
  findArithmeticQuestion,
  generateArithmetic,
} from './question-types/arithmetic.js';
import { generatePower } from './question-types/power.js';
import { generatePercentage } from './question-types/percentage.js';
import { generatePemdas } from './question-types/pemdas.js';
import { generateSolveForX } from './question-types/solve-x.js';
import { generateSequence } from './question-types/sequence.js';

const builtins = new Map([
  ['arithmetic', generateArithmetic],
  ['power', generatePower],
  ['percentage', generatePercentage],
  ['pemdas', generatePemdas],
  ['solve-x', generateSolveForX],
  ['sequence', generateSequence],
]);

const customGenerators = new Map();

export function registerQuestionType(name, generator) {
  if (typeof name !== 'string' || !name.trim()) {
    throw new TypeError('Question type name must be a non-empty string');
  }
  if (typeof generator !== 'function') {
    throw new TypeError('Question type generator must be a function');
  }
  customGenerators.set(name, generator);
}

export function unregisterQuestionType(name) {
  customGenerators.delete(name);
}

export function listQuestionTypes() {
  return [...new Set([...builtins.keys(), ...customGenerators.keys()])];
}

function generationConfig(precisionOrConfig) {
  const overrides =
    typeof precisionOrConfig === 'number'
      ? { DIVISION_PRECISION: precisionOrConfig }
      : precisionOrConfig;
  return snapshotConfig(overrides);
}

export function generateRandomMathQuestion(precisionOrConfig) {
  return generate(generationConfig(precisionOrConfig));
}

export function generateMultipleQuestions(count = 1, precisionOrConfig) {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new RangeError('count must be a nonnegative integer');
  }
  const config = generationConfig(precisionOrConfig);
  return Array.from({ length: count }, () => generate(config));
}

export function generateQuestionWithConstraints(constraints = {}) {
  checkConstraints(constraints);
  const {
    operations,
    numberRange,
    maxResult = Infinity,
    minResult = -Infinity,
    precision,
    questionTypes,
  } = constraints;

  if (
    typeof minResult !== 'number' ||
    typeof maxResult !== 'number' ||
    !(minResult <= maxResult)
  ) {
    throw new RangeError('Expected numeric bounds with minResult <= maxResult');
  }

  const overrides = {};
  if (operations !== undefined) overrides.OPERATIONS = operations;
  if (numberRange !== undefined) overrides.NUMBER_RANGE = numberRange;
  if (precision !== undefined) overrides.DIVISION_PRECISION = precision;
  if (questionTypes !== undefined) overrides.QUESTION_TYPES = questionTypes;

  const config = snapshotConfig(overrides);
  return generate(config, { min: minResult, max: maxResult });
}

function generate(config, bounds) {
  const attempts = bounds
    ? Math.max(config.MAX_ATTEMPTS, 100)
    : config.MAX_ATTEMPTS;
  const generators = config.QUESTION_TYPES.map(resolveGenerator);
  for (let attempt = 0; attempt < attempts; attempt++) {
    const generator = randomChoice(generators);
    const question = generator(config, bounds);
    // A built-in returns null when its operands violate the settings.
    if (question === null) continue;
    if (
      !bounds ||
      (question.numericAnswer >= bounds.min &&
        question.numericAnswer <= bounds.max)
    ) {
      return question;
    }
  }
  // Only search for built-in arithmetic if it was actually enabled.
  if (bounds && generators.includes(generateArithmetic)) {
    const question = findArithmeticQuestion(config, bounds);
    if (question) return question;
  }
  throw new Error('Could not generate question within constraints');
}

function resolveGenerator(type) {
  const custom = customGenerators.get(type);
  // Every custom draw gets a fresh copy, including retries within one call.
  if (custom) {
    return (config) => {
      const question = custom(cloneConfig(config));
      checkCustomQuestion(type, question);
      return question;
    };
  }

  const generator = builtins.get(type);
  if (!generator) {
    throw new Error(`Unknown question type: ${type}`);
  }
  return generator;
}
