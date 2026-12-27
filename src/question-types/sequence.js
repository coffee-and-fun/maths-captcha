import { randomInt, randomChoice } from '../random.js';

export function generateSequence() {
  const style = randomChoice(['arithmetic', 'geometric']);
  const geometric = style === 'geometric';
  const start = randomInt(1, geometric ? 4 : 10);
  const step = geometric ? randomInt(2, 4) : randomInt(1, 9);
  const terms = [];
  let next = start;
  for (let i = 0; i < 4; i++) {
    terms.push(next);
    next = geometric ? next * step : next + step;
  }
  return {
    question: `${terms.join(', ')}, ?`,
    answer: String(next),
    numericAnswer: next,
    operation: 'seq',
    operands: [start, step],
    type: 'sequence',
    style,
  };
}
