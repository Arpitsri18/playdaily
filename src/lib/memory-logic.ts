import { shuffle } from "./daily";

export type Level = "easy" | "medium" | "hard";

export const LEVELS: Record<Level, { label: string; pairs: number }> = {
  easy: { label: "Easy", pairs: 6 },
  medium: { label: "Medium", pairs: 8 },
  hard: { label: "Hard", pairs: 12 },
};

export const SYMBOLS = ["🍎", "🚀", "🎸", "🐙", "🌵", "🎲", "🍕", "🦊", "🌈", "⚽", "🔮", "🐢"];

export type Card = { id: number; symbol: string };

/** Build a shuffled deck containing exactly two cards for each of `pairs` symbols. */
export function createDeck(pairs: number, rng: () => number = Math.random): Card[] {
  const chosen = shuffle(SYMBOLS, rng).slice(0, pairs);
  const cards = [...chosen, ...chosen].map((symbol, i) => ({ id: i, symbol }));
  return shuffle(cards, rng).map((c, i) => ({ ...c, id: i }));
}

export function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Is `candidate` a better result than `best`? Fewer moves wins; ties broken by time. */
export function isBetter(candidate: { moves: number; seconds: number }, best: { moves: number; seconds: number } | null) {
  if (!best) return true;
  return candidate.moves < best.moves || (candidate.moves === best.moves && candidate.seconds < best.seconds);
}
