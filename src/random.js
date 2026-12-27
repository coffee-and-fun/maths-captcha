export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomChoice(items) {
  if (items.length === 1) return items[0];
  return items[randomInt(0, items.length - 1)];
}
