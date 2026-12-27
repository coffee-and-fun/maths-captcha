import { jest } from '@jest/globals';
import { buildExpression } from '../src/question-types/pemdas.js';
import {
  generateRandomMathQuestion,
  generateMultipleQuestions,
  generateQuestionWithConstraints,
  registerQuestionType,
  unregisterQuestionType,
  listQuestionTypes,
  validateAnswer,
  validateAnswerWithFeedback,
  setConfig,
  resetConfig,
  getConfig,
} from '../index.js';

afterEach(() => {
  jest.restoreAllMocks();
  unregisterQuestionType('always-42');
  resetConfig();
});

describe('v3 — Question type registry', () => {
  test('listQuestionTypes returns all built-in types', () => {
    const types = listQuestionTypes();
    expect(types).toEqual(
      expect.arrayContaining([
        'arithmetic',
        'power',
        'percentage',
        'pemdas',
        'solve-x',
        'sequence',
      ])
    );
  });

  test('default config still produces only arithmetic questions', () => {
    for (let i = 0; i < 20; i++) {
      const question = generateRandomMathQuestion();
      expect(question.type).toBe('arithmetic');
    }
  });

  test('registerQuestionType allows custom generators', () => {
    registerQuestionType('always-42', () => ({
      question: 'What is the answer to life?',
      answer: '42',
      numericAnswer: 42,
      operation: 'meta',
      operands: [],
      type: 'always-42',
    }));

    setConfig({ QUESTION_TYPES: ['always-42'] });
    const question = generateRandomMathQuestion();
    expect(question.answer).toBe('42');
    expect(validateAnswer(question, '42')).toBe(true);
  });

  test('unknown question type throws clearly', () => {
    setConfig({ QUESTION_TYPES: ['nonexistent'] });
    expect(() => generateRandomMathQuestion()).toThrow(/Unknown question type/);
  });

  test('registerQuestionType validates inputs', () => {
    expect(() => registerQuestionType('', () => ({}))).toThrow();
    expect(() => registerQuestionType('foo', null)).toThrow();
  });
});

describe('v3 — Built-in question types', () => {
  // Fix the draw for each example so every style is exercised on every run.
  test.each([
    ['power', 0, 'square', '2^2', [2, 2], 4],
    ['power', 0.5, 'cube', '4^3', [4, 3], 64],
    ['power', 0.99, 'sqrt', '√225', [225], 15],
    ['sequence', 0, 'arithmetic', '1, 2, 3, 4, ?', [1, 1], 5],
    ['sequence', 0.99, 'geometric', '4, 16, 64, 256, ?', [4, 4], 1024],
    ['percentage', 0.5, undefined, '25% of 100', [25, 100], 25],
    ['solve-x', 0, undefined, '2x + 1 = 3', [2, 1, 3], 1],
    ['pemdas', 0, undefined, '(2 + 2) + 2', [2, 2, 2], 6],
  ])(
    'generates %s at draw %s (%s)',
    (type, draw, style, text, operands, result) => {
      jest.spyOn(Math, 'random').mockReturnValue(draw);
      const question = generateRandomMathQuestion({ QUESTION_TYPES: [type] });
      expect(question.type).toBe(type);
      expect(question.style).toBe(style);
      expect(question.question).toBe(text);
      expect(question.operands).toEqual(operands);
      expect(question.numericAnswer).toBe(result);
      expect(question.answer).toBe(String(result));
      expect(validateAnswer(question, question.answer)).toBe(true);
      expect(validateAnswer(question, String(result + 1))).toBe(false);
    }
  );

  test('percentages have integer results equal to the stated fraction', () => {
    const questions = generateMultipleQuestions(30, {
      QUESTION_TYPES: ['percentage'],
    });
    for (const question of questions) {
      const [percentage, base] = question.operands;
      expect(question.question).toBe(`${percentage}% of ${base}`);
      expect(question.numericAnswer).toBe((percentage / 100) * base);
      expect(Number.isInteger(question.numericAnswer)).toBe(true);
    }
  });

  test('the answer satisfies a linear equation with subtraction', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.9);
    const question = generateRandomMathQuestion({
      QUESTION_TYPES: ['solve-x'],
      AVOID_NEGATIVE_RESULTS: false,
    });
    const [a, b, c] = question.operands;
    expect(question.question).toBe(`${a}x - ${b} = ${c}`);
    expect(a * question.numericAnswer - b).toBe(c);
  });

  test('modulo returns the remainder', () => {
    jest.spyOn(Math, 'random').mockReturnValueOnce(0.8).mockReturnValue(0.3);
    const question = generateRandomMathQuestion({
      OPERATIONS: ['%'],
      NUMBER_RANGE: { min: 1, max: 10 },
    });
    expect(question.question).toBe('9 % 4');
    expect(question.numericAnswer).toBe(1);
  });
});

describe('v3 — Order of operations', () => {
  test.each([
    ['+', '*', 'none', '8 + 3 * 2', 14],
    ['*', '-', 'none', '8 * 3 - 2', 22],
    ['-', '-', 'none', '8 - 3 - 2', 3],
    ['*', '*', 'none', '8 * 3 * 2', 48],
    ['+', '*', 'left', '(8 + 3) * 2', 22],
    ['*', '-', 'right', '8 * (3 - 2)', 8],
  ])(
    'evaluates %s then %s with %s grouping',
    (first, second, group, question, answer) => {
      expect(buildExpression(8, first, 3, second, 2, group)).toEqual({
        question,
        answer,
      });
    }
  );

  test('uses standard precedence when no grouping is given', () => {
    expect(buildExpression(8, '-', 3, '*', 2)).toEqual({
      question: '8 - 3 * 2',
      answer: 2,
    });
  });

  test('stops retrying when every expression is negative', () => {
    // A draw of 0.5 always gives 7 - 7 - 7.
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    const config = { QUESTION_TYPES: ['pemdas'], MAX_ATTEMPTS: 2 };
    expect(() => generateRandomMathQuestion(config)).toThrow(
      /Could not generate/
    );
    const question = generateRandomMathQuestion({
      ...config,
      AVOID_NEGATIVE_RESULTS: false,
    });
    expect(question.numericAnswer).toBe(-7);
  });
});

describe('v3 — Mixed question types', () => {
  test('can choose any configured type', () => {
    const random = jest.spyOn(Math, 'random');
    const types = ['arithmetic', 'power', 'percentage'];
    setConfig({ QUESTION_TYPES: types });
    for (const [index, type] of types.entries()) {
      random.mockReturnValue(index / types.length);
      expect(generateRandomMathQuestion().type).toBe(type);
    }
  });

  test('generateMultipleQuestions respects active types', () => {
    setConfig({ QUESTION_TYPES: ['power'] });
    const questions = generateMultipleQuestions(10);
    questions.forEach((q) => expect(q.type).toBe('power'));
  });

  test('generateQuestionWithConstraints accepts a questionTypes override', () => {
    const question = generateQuestionWithConstraints({
      questionTypes: ['solve-x'],
    });
    expect(question.type).toBe('solve-x');
  });
});

describe('v3 — Bug fixes', () => {
  test('generateQuestionWithConstraints does not leak config mutation', () => {
    const before = getConfig();
    generateQuestionWithConstraints({
      operations: ['+'],
      numberRange: { min: 1, max: 5 },
    });
    expect(getConfig()).toEqual(before);
  });

  test.each([null, undefined])('handles missing input %p', (input) => {
    const question = {
      question: '5 + 5',
      answer: '10',
      numericAnswer: 10,
      operation: '+',
    };
    expect(validateAnswerWithFeedback(question, input).isValid).toBe(false);
  });
});
