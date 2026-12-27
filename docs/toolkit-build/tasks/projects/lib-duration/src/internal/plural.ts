/** "1 hour", "2 hours". */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
