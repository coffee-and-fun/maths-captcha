const OPERATION_DIFFICULTY = new Map([
  ['+', 1],
  ['-', 2],
  ['*', 3],
  ['/', 4],
  ['%', 4],
  ['^', 5],
  ['√', 5],
  ['expr', 6],
  ['pct', 4],
  ['solve', 7],
  ['seq', 6],
]);

export function getQuestionStats(question) {
  const [num1, num2] = question.operands;
  const result = question.numericAnswer;

  return {
    operands: { num1, num2 },
    result,
    operation: question.operation,
    difficulty: calculateDifficulty(question),
    hasDecimals:
      String(question.answer).includes('.') || !Number.isInteger(result),
  };
}

export function calculateDifficulty(question) {
  const { operation, operands = [], numericAnswer, answer } = question;
  let score = 1 + (OPERATION_DIFFICULTY.get(operation) ?? 1);

  let maxOperand = 0;
  for (const operand of operands) {
    if (Number.isFinite(operand)) {
      maxOperand = Math.max(maxOperand, Math.abs(operand));
    }
  }
  if (maxOperand > 50) score += 2;
  else if (maxOperand > 20) score += 1;

  if (operation === '/' && String(answer).includes('.')) score += 2;
  if (numericAnswer > 100) score += 1;
  return Math.min(score, 10);
}
