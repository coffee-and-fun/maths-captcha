import {
  DEFAULT_CONFIG,
  checkIfSolvedCorrectly,
  generateMultipleQuestions,
  generateQuestionWithConstraints,
  generateRandomMathQuestion,
  getConfig,
  getQuestionStats,
  registerQuestionType,
  setConfig,
  validateAnswer,
  validateAnswerFlexible,
  validateAnswerStrict,
  validateAnswerWithFeedback,
  validateAnswers,
  type MathQuestion,
  type ValidationFeedback,
} from '@coffeeandfun/maths-captcha';

setConfig(DEFAULT_CONFIG);
setConfig({ OPERATIONS: ['+', '-'] as const });
getConfig().OPERATIONS.push('/');

const question: MathQuestion = generateRandomMathQuestion(3);
const batch: MathQuestion[] = generateMultipleQuestions(2, DEFAULT_CONFIG);
const limited = generateQuestionWithConstraints({
  operations: ['/'],
  precision: 2,
});
registerQuestionType('custom', (config) => ({
  question: 'What is the smallest allowed operand?',
  answer: String(config.NUMBER_RANGE.min),
  numericAnswer: config.NUMBER_RANGE.min,
  operation: 'minimum',
  type: 'custom',
  operands: [config.NUMBER_RANGE.min],
}));

validateAnswer({ answer: '10' }, 10);
validateAnswerStrict({ answer: 15 }, 15);
checkIfSolvedCorrectly(question, undefined);
validateAnswerFlexible(
  { answer: '4.00', numericAnswer: 4, operation: '/' },
  '4'
);
const feedback: ValidationFeedback = validateAnswerWithFeedback(limited, null);
validateAnswers([
  { question: { question: '5 + 5', answer: '10' }, answer: '10' },
]);

// @ts-expect-error The defaults cannot be modified in place.
DEFAULT_CONFIG.OPERATIONS.push('%');
// @ts-expect-error A question must have an expected answer.
validateAnswer({}, '1');
// @ts-expect-error A square root has no second operand.
const second: number = getQuestionStats(batch[0]).operands.num2;

// @ts-expect-error Single-question options use uppercase keys.
generateRandomMathQuestion({ operations: ['+'] });
// @ts-expect-error Constraints use camelCase keys.
generateQuestionWithConstraints({ OPERATIONS: ['+'] });
// @ts-expect-error Custom generators must return a complete question.
registerQuestionType('incomplete', () => ({ numericAnswer: 4 }));
