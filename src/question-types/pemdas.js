import { operations } from '../operations.js';
import { randomInt, randomChoice } from '../random.js';

const OPERATORS = ['+', '-', '*'];

export function generatePemdas(config) {
  const a = randomInt(2, 12);
  const b = randomInt(2, 12);
  const c = randomInt(2, 12);
  const first = randomChoice(OPERATORS);
  const second = randomChoice(OPERATORS);
  const group = Math.random() < 0.4 ? randomChoice(['left', 'right']) : 'none';
  const { question, answer } = buildExpression(a, first, b, second, c, group);
  if (config.AVOID_NEGATIVE_RESULTS && answer < 0) return null;

  return {
    question,
    answer: String(answer),
    numericAnswer: answer,
    operation: 'expr',
    operands: [a, b, c],
    type: 'pemdas',
  };
}

export function buildExpression(a, first, b, second, c, group = 'none') {
  // Without parentheses, only a higher-precedence second operator goes first.
  const rightFirst =
    group === 'right' || (group === 'none' && second === '*' && first !== '*');
  const left = operations[first];
  const right = operations[second];
  const answer = rightFirst ? left(a, right(b, c)) : right(left(a, b), c);

  let question = `${a} ${first} ${b} ${second} ${c}`;
  if (group === 'left') question = `(${a} ${first} ${b}) ${second} ${c}`;
  if (group === 'right') question = `${a} ${first} (${b} ${second} ${c})`;
  return { question, answer };
}
