import { randomChoice } from '../random.js';

const FRIENDLY_PERCENTAGES = [10, 20, 25, 50, 75];
// Multiples of 20 give whole-number answers for every percentage above.
const FRIENDLY_BASES = [20, 40, 60, 80, 100, 120, 160, 200, 400];

export function generatePercentage() {
  const percentage = randomChoice(FRIENDLY_PERCENTAGES);
  const base = randomChoice(FRIENDLY_BASES);
  const result = (percentage * base) / 100;

  return {
    question: `${percentage}% of ${base}`,
    answer: result.toString(),
    numericAnswer: result,
    operation: 'pct',
    operands: [percentage, base],
    type: 'percentage',
  };
}
