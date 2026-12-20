import type { MoviePuzzle } from "@/content/movies";

/** Lowercase, strip accents/punctuation, drop a leading "the"/"a"/"an", collapse spaces. */
export function normalizeTitle(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^(the|a|an) /, "");
}

/** True when the guess matches the title or any accepted alternative. */
export function isCorrectGuess(guess: string, puzzle: Pick<MoviePuzzle, "title" | "accept">): boolean {
  const g = normalizeTitle(guess);
  if (!g) return false;
  return [puzzle.title, ...(puzzle.accept ?? [])].some((t) => normalizeTitle(t) === g);
}

export const MAX_ATTEMPTS = 6;

/** Letter-count pattern hint, e.g. "The Lion King" -> "_ _ _   _ _ _ _   _ _ _ _" */
export function titlePattern(title: string): string {
  return title
    .split(" ")
    .map((w) => w.replace(/[A-Za-z0-9]/g, "_ ").trim())
    .join("   ");
}
