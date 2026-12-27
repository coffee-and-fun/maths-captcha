import { supportedOperations } from './operations.js';

export const DEFAULT_CONFIG = Object.freeze({
  DIVISION_PRECISION: 2,
  NUMBER_RANGE: Object.freeze({ min: 1, max: 100 }),
  TOLERANCE: 1e-10,
  OPERATIONS: Object.freeze(['+', '-', '*', '/']),
  QUESTION_TYPES: Object.freeze(['arithmetic']),
  AVOID_DIVISION_BY_ZERO: true,
  AVOID_NEGATIVE_RESULTS: true,
  MAX_ATTEMPTS: 10,
});

let activeConfig = DEFAULT_CONFIG;
const configKeys = Object.keys(DEFAULT_CONFIG);
const constraintKeys = [
  'operations',
  'numberRange',
  'maxResult',
  'minResult',
  'precision',
  'questionTypes',
];

// The two public APIs use different spellings for several shared settings.
function checkKeys(options, allowed, label) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError(`${label} must be an object`);
  }
  for (const key of Object.keys(options)) {
    if (allowed.includes(key)) continue;
    const suggestion = allowed.find(
      (name) => optionName(name) === optionName(key)
    );
    const hint = suggestion ? ` Did you mean "${suggestion}"?` : '';
    throw new TypeError(`${label} has an unknown option "${key}".${hint}`);
  }
}

function optionName(key) {
  return key
    .replaceAll('_', '')
    .toLowerCase()
    .replace(/^divisionprecision$/, 'precision');
}

export function checkConstraints(constraints) {
  checkKeys(constraints, constraintKeys, 'Constraints');
}

export function getConfig() {
  return cloneConfig(activeConfig);
}

export function setConfig(updates) {
  activeConfig = snapshotConfig(updates);
}

export function resetConfig() {
  activeConfig = DEFAULT_CONFIG;
}

export function snapshotConfig(overrides) {
  if (overrides === undefined) return getConfig();
  checkKeys(overrides, configKeys, 'Configuration');
  const config = { ...activeConfig, ...overrides };
  checkKeys(config.NUMBER_RANGE, ['min', 'max'], 'NUMBER_RANGE');
  const { min, max } = config.NUMBER_RANGE;
  config.NUMBER_RANGE = { min, max };
  validateConfig(config);
  return cloneConfig(config);
}

export function cloneConfig(source) {
  return {
    ...source,
    NUMBER_RANGE: { ...source.NUMBER_RANGE },
    OPERATIONS: [...source.OPERATIONS],
    QUESTION_TYPES: [...source.QUESTION_TYPES],
  };
}

function validateConfig(config) {
  const { min, max } = config.NUMBER_RANGE;
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max) {
    throw new RangeError('NUMBER_RANGE requires safe integers with min <= max');
  }

  const precision = config.DIVISION_PRECISION;
  if (!Number.isInteger(precision) || precision < 0 || precision > 100) {
    throw new RangeError('DIVISION_PRECISION must be an integer from 0 to 100');
  }
  if (!Number.isSafeInteger(config.MAX_ATTEMPTS) || config.MAX_ATTEMPTS <= 0) {
    throw new RangeError('MAX_ATTEMPTS must be a positive integer');
  }
  if (!Number.isFinite(config.TOLERANCE) || config.TOLERANCE < 0) {
    throw new RangeError('TOLERANCE must be a finite nonnegative number');
  }
  for (const key of ['AVOID_NEGATIVE_RESULTS', 'AVOID_DIVISION_BY_ZERO']) {
    if (typeof config[key] !== 'boolean') {
      throw new TypeError(`${key} must be a boolean`);
    }
  }

  const { OPERATIONS, QUESTION_TYPES } = config;
  if (!isNonEmptyList(OPERATIONS, (op) => supportedOperations.includes(op))) {
    throw new TypeError(
      `OPERATIONS must contain one or more of ${supportedOperations.join(', ')}`
    );
  }
  if (
    !isNonEmptyList(
      QUESTION_TYPES,
      (name) => typeof name === 'string' && name.trim()
    )
  ) {
    throw new TypeError(
      'QUESTION_TYPES must contain one or more non-empty names'
    );
  }
}

function isNonEmptyList(items, isValid) {
  if (!Array.isArray(items) || items.length === 0) return false;
  for (const item of items) {
    if (!isValid(item)) return false;
  }
  return true;
}
