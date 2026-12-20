import { useSyncExternalStore } from "react";

/** Local calendar date as YYYY-MM-DD (the visitor's own "today"). */
export function dateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Small, stable string hash (FNV-1a) -> unsigned 32-bit int. */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic PRNG (mulberry32). Same seed -> same sequence. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates shuffle using a supplied RNG. Returns a new array. */
export function shuffle<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Pick `count` distinct items for a given day. Everyone gets the same picks on
 * the same date, with no server or database needed.
 */
export function pickDaily<T>(pool: readonly T[], key: string, salt: string, count = 1): T[] {
  const rng = seededRandom(hashString(`${salt}:${key}`));
  return shuffle(pool, rng).slice(0, Math.min(count, pool.length));
}

const noopSubscribe = () => () => {};

/** Today's date key on the client; null during server render / hydration (avoids mismatches). */
export function useToday(): string | null {
  return useSyncExternalStore(noopSubscribe, () => dateKey(), () => null);
}
