import { describe, expect, it } from "vitest";
import { MOVIES } from "@/content/movies";
import { QUESTIONS } from "@/content/questions";
import { pickDaily, seededRandom, dateKey } from "@/lib/daily";
import { createDeck, isBetter, LEVELS } from "@/lib/memory-logic";
import { isCorrectGuess, titlePattern } from "@/lib/movie-logic";

describe("daily picks", () => {
  it("are deterministic per date, differ across dates, and have no duplicates", () => {
    const a = pickDaily(QUESTIONS, "2026-12-04", "quiz", 5).map((q) => q.id);
    expect(pickDaily(QUESTIONS, "2026-12-04", "quiz", 5).map((q) => q.id)).toEqual(a);
    expect(new Set(a).size).toBe(5);
    const days = new Set(Array.from({ length: 10 }, (_, i) => pickDaily(QUESTIONS, `2026-12-${10 + i}`, "quiz", 5).map((q) => q.id).join()));
    expect(days.size).toBeGreaterThan(5);
  });
  it("dateKey formats local date", () => expect(dateKey(new Date(2026, 0, 5))).toBe("2026-01-05"));
});

describe("question bank", () => {
  it("each question has 4 unique options and a valid answer index", () => {
    for (const q of QUESTIONS) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
    }
    expect(new Set(QUESTIONS.map((q) => q.answer)).size).toBe(4); // answers vary in position
  });
});

describe("memory deck", () => {
  it("has exactly two of each symbol", () => {
    for (const { pairs } of Object.values(LEVELS)) {
      const deck = createDeck(pairs, seededRandom(1));
      expect(deck).toHaveLength(pairs * 2);
      const counts = new Map<string, number>();
      deck.forEach((c) => counts.set(c.symbol, (counts.get(c.symbol) ?? 0) + 1));
      expect([...counts.values()].every((n) => n === 2)).toBe(true);
      expect(deck.map((c) => c.id)).toEqual(deck.map((_, i) => i));
    }
  });
  it("isBetter prefers fewer moves then faster time", () => {
    expect(isBetter({ moves: 10, seconds: 50 }, null)).toBe(true);
    expect(isBetter({ moves: 9, seconds: 90 }, { moves: 10, seconds: 20 })).toBe(true);
    expect(isBetter({ moves: 10, seconds: 30 }, { moves: 10, seconds: 20 })).toBe(false);
  });
});

describe("movie guessing", () => {
  it("is forgiving about case, punctuation and leading 'the'", () => {
    const p = MOVIES.find((m) => m.id === "lion-king")!;
    for (const g of ["The Lion King", "lion king", "  LION   KING! "]) expect(isCorrectGuess(g, p)).toBe(true);
    expect(isCorrectGuess("lion", p)).toBe(false);
    expect(isCorrectGuess("", p)).toBe(false);
  });
  it("accepts alternates", () => {
    expect(isCorrectGuess("E.T.", MOVIES.find((m) => m.id === "et")!)).toBe(true);
    expect(isCorrectGuess("walle", MOVIES.find((m) => m.id === "wall-e")!)).toBe(true);
  });
  it("every puzzle accepts its own title and ids are unique", () => {
    expect(new Set(MOVIES.map((m) => m.id)).size).toBe(MOVIES.length);
    MOVIES.forEach((m) => expect(isCorrectGuess(m.title, m)).toBe(true));
  });
  it("titlePattern", () => expect(titlePattern("Up")).toBe("_ _"));
});
