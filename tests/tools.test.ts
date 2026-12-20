import { describe, expect, it } from "vitest";
import { calculateAge, fmt, formatMinutes, parseDateInput, percentChange, percentOf, textStats, whatPercent } from "@/lib/tools-logic";

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

describe("calculateAge", () => {
  it("computes exact years/months/days", () => {
    const a = calculateAge(d(1990, 5, 15), d(2026, 12, 4))!;
    expect([a.years, a.months, a.days]).toEqual([36, 6, 19]);
  });
  it("borrows days from the previous month", () => {
    const a = calculateAge(d(2000, 1, 31), d(2000, 3, 1))!;
    expect([a.years, a.months, a.days]).toEqual([0, 1, 1]);
  });
  it("is zero on the birth date (birthday is today) and rejects future dates", () => {
    const a = calculateAge(d(2026, 12, 4), d(2026, 12, 4))!;
    expect([a.years, a.months, a.days, a.totalDays, a.daysToBirthday]).toEqual([0, 0, 0, 0, 0]);
    expect(calculateAge(d(2027, 1, 1), d(2026, 12, 4))).toBeNull();
  });
  it("counts total days and days to next birthday", () => {
    const a = calculateAge(d(2000, 1, 1), d(2001, 1, 1))!;
    expect(a.totalDays).toBe(366); // 2000 is a leap year
    expect(a.daysToBirthday).toBe(0);
    expect(calculateAge(d(1990, 12, 25), d(2026, 12, 4))!.daysToBirthday).toBe(21);
  });
  it("handles Feb 29 birthdays", () => {
    expect(calculateAge(d(2000, 2, 29), d(2027, 2, 1))!.daysToBirthday).toBe(28); // Mar 1 2027
  });
});

describe("parseDateInput", () => {
  it("accepts valid and rejects invalid dates", () => {
    expect(parseDateInput("2024-02-29")).not.toBeNull();
    expect(parseDateInput("2023-02-29")).toBeNull();
    expect(parseDateInput("")).toBeNull();
  });
});

describe("percentages", () => {
  it("percentOf", () => expect(percentOf(20, 150)).toBe(30));
  it("whatPercent", () => { expect(whatPercent(25, 200)).toBe(12.5); expect(whatPercent(1, 0)).toBeNull(); });
  it("percentChange", () => {
    expect(percentChange(80, 100)).toBe(25);
    expect(percentChange(100, 75)).toBe(-25);
    expect(percentChange(0, 5)).toBeNull();
  });
  it("fmt removes float noise", () => { expect(fmt(0.1 + 0.2)).toBe("0.3"); expect(fmt(NaN)).toBe("–"); });
});

describe("textStats", () => {
  it("handles empty text", () => expect(textStats("  ")).toMatchObject({ words: 0, sentences: 0, paragraphs: 0 }));
  it("counts words, sentences, paragraphs", () => {
    const s = textStats("Hello world. How are you?\n\nFine, thanks!");
    expect([s.words, s.sentences, s.paragraphs]).toEqual([7, 3, 2]);
  });
  it("counts characters incl. emoji as single chars", () => {
    const s = textStats("a b 😀");
    expect([s.characters, s.charactersNoSpaces]).toEqual([5, 3]);
  });
  it("formats reading time", () => { expect(formatMinutes(0)).toBe("0 sec"); expect(formatMinutes(238 / 238 * 2)).toBe("2 min"); });
});
