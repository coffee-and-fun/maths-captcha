import { randomInt, randomChoice } from '../random.js';

const POWER_STYLES = ['square', 'cube', 'sqrt'];

export function generatePower() {
  const style = randomChoice(POWER_STYLES);
  if (style === 'sqrt') return buildSquareRoot();

  const exponent = style === 'square' ? 2 : 3;
  const base = randomInt(2, exponent === 2 ? 12 : 6);
  const result = base ** exponent;
  return {
    question: `${base}^${exponent}`,
    answer: String(result),
    numericAnswer: result,
    operation: '^',
    operands: [base, exponent],
    type: 'power',
    style,
  };
}

function buildSquareRoot() {
  const root = randomInt(2, 15);
  const radicand = root * root;
  return {
    question: `√${radicand}`,
    answer: String(root),
    numericAnswer: root,
    operation: '√',
    operands: [radicand],
    type: 'power',
    style: 'sqrt',
  };
}
