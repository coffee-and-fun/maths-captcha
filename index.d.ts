// Type definitions for @coffeeandfun/maths-captcha

export interface NumberRange {
  min: number;
  max: number;
}

export interface MathCaptchaConfig {
  DIVISION_PRECISION: number;
  NUMBER_RANGE: NumberRange;
  TOLERANCE: number;
  OPERATIONS: string[];
  QUESTION_TYPES: string[];
  AVOID_DIVISION_BY_ZERO: boolean;
  AVOID_NEGATIVE_RESULTS: boolean;
  MAX_ATTEMPTS: number;
}

export interface MathQuestion {
  question: string;
  answer: string;
  numericAnswer: number;
  operation: string;
  operands: number[];
  type: string;
  style?: string;
}

export interface QuestionConstraints {
  operations?: readonly string[];
  numberRange?: NumberRange;
  maxResult?: number;
  minResult?: number;
  precision?: number;
  questionTypes?: readonly string[];
}

export interface ValidationFeedback {
  isValid: boolean;
  reason: string;
  userInput: unknown;
  expected: string;
  userNumber?: number;
  expectedNumber?: number;
}

export interface BatchValidationResult {
  question: string;
  isValid: boolean;
  expectedAnswer: string;
}

export interface QuestionStats {
  operands: { num1: number | undefined; num2: number | undefined };
  result: number;
  operation: string;
  difficulty: number;
  hasDecimals: boolean;
}

export type QuestionGenerator = (config: MathCaptchaConfig) => MathQuestion;

// Configuration
export const DEFAULT_CONFIG: {
  readonly [Key in keyof MathCaptchaConfig]: Readonly<MathCaptchaConfig[Key]>;
};
export type ConfigOptions = Partial<typeof DEFAULT_CONFIG>;
export function getConfig(): MathCaptchaConfig;
export function setConfig(updates: ConfigOptions): void;
export function resetConfig(): void;

// Generators
export function generateRandomMathQuestion(
  precisionOrConfig?: number | ConfigOptions
): MathQuestion;

export function generateMultipleQuestions(
  count?: number,
  precisionOrConfig?: number | ConfigOptions
): MathQuestion[];

export function generateQuestionWithConstraints(
  constraints?: QuestionConstraints
): MathQuestion;

export function registerQuestionType(
  name: string,
  generator: QuestionGenerator
): void;

export function unregisterQuestionType(name: string): void;
export function listQuestionTypes(): string[];

// Validators only need the answer. A generated question also provides the
// unrounded numeric result and operation for flexible comparisons.
export type AnswerQuestion = Pick<MathQuestion, 'answer'> &
  Partial<MathQuestion>;
export type UserAnswer = string | number | null | undefined;

export function validateAnswer(
  question: AnswerQuestion | { answer: number },
  userAnswer: UserAnswer
): boolean;

export {
  validateAnswer as validateAnswerStrict,
  validateAnswer as checkIfSolvedCorrectly,
};

export function validateAnswerFlexible(
  question: AnswerQuestion,
  userAnswer: UserAnswer
): boolean;

export function validateAnswerWithFeedback(
  question: AnswerQuestion,
  userAnswer: UserAnswer
): ValidationFeedback;

export function validateAnswers(
  pairs: ReadonlyArray<{
    question: AnswerQuestion & { question: string };
    answer: UserAnswer;
  }>
): BatchValidationResult[];

// Stats
export function getQuestionStats(question: MathQuestion): QuestionStats;
export function calculateDifficulty(question: MathQuestion): number;

// Helpers
export function normalizeNumericString(value: string): string;
