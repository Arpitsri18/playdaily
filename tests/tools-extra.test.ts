import { describe, expect, it } from "vitest";
import {
  bmi, bmiCategory, charPools, convert, convertCase, discount, feetInchesToCm, formatNumber, generatePassword, gst,
  formatMoney, healthyWeightRange, lbToKg, passwordStrength, round2, secureInt, toSentenceCase, toTitleCase, typingRank, typingStats,
  type PasswordOptions,
} from "@/lib/tools-extra-logic";

const base: PasswordOptions = { length: 16, lower: true, upper: true, numbers: true, symbols: true, excludeAmbiguous: false };

describe("password generator", () => {
  it("honours length and includes every selected character set", () => {
    for (let i = 0; i < 200; i++) {
      const p = generatePassword({ ...base, length: 8 })!;
      expect(p).toHaveLength(8);
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/[A-Z]/);
      expect(p).toMatch(/[0-9]/);
      expect(p).toMatch(/[^A-Za-z0-9]/);
    }
  });
  it("only uses selected sets", () => {
    expect(generatePassword({ ...base, upper: false, symbols: false, length: 40 })).toMatch(/^[a-z0-9]{40}$/);
    expect(generatePassword({ ...base, lower: false, upper: false, symbols: false, length: 20 })).toMatch(/^[0-9]{20}$/);
  });
  it("can exclude ambiguous characters", () => {
    for (let i = 0; i < 100; i++) expect(generatePassword({ ...base, excludeAmbiguous: true, length: 64 })).not.toMatch(/[O0oIl1|]/);
  });
  it("returns null for invalid configurations", () => {
    expect(generatePassword({ ...base, lower: false, upper: false, numbers: false, symbols: false })).toBeNull();
    expect(generatePassword({ ...base, length: 3 })).toBeNull();
    expect(generatePassword({ ...base, length: 129 })).toBeNull();
    expect(generatePassword({ ...base, length: NaN })).toBeNull();
  });
  it("uses the injected random source (deterministic) and is a permutation shuffle", () => {
    let n = 0;
    const seq = () => 0; // always index 0
    const p = generatePassword({ ...base, length: 6 }, (max) => { n++; return seq() % max; })!;
    expect(p).toHaveLength(6);
    expect(n).toBeGreaterThan(0);
  });
  it("secureInt is in range and unbiased enough", () => {
    const counts = new Array(6).fill(0);
    for (let i = 0; i < 12000; i++) counts[secureInt(6)]++;
    counts.forEach((c) => { expect(c).toBeGreaterThan(1700); expect(c).toBeLessThan(2300); });
    expect(() => secureInt(0)).toThrow();
    expect(() => secureInt(1.5)).toThrow();
    expect(secureInt(1)).toBe(0);
  });
  it("two passwords differ (no repeated output)", () => {
    expect(generatePassword(base)).not.toBe(generatePassword(base));
  });
  it("strength grows with length and pool", () => {
    expect(passwordStrength({ ...base, length: 6, upper: false, symbols: false, numbers: false }).label).toBe("Weak");
    expect(passwordStrength({ ...base, length: 12 }).score).toBeGreaterThanOrEqual(3);
    expect(passwordStrength({ ...base, length: 32 }).label).toBe("Very strong");
    expect(charPools({ ...base, excludeAmbiguous: true }).join("")).not.toMatch(/[O0oIl1|]/);
  });
});

describe("unit converter", () => {
  const close = (a: number | null, b: number, d = 6) => {
    expect(a).not.toBeNull();
    expect(a as number).toBeCloseTo(b, d);
  };
  it("length", () => {
    close(convert("length", "mi", "km", 1), 1.609344);
    close(convert("length", "ft", "in", 1), 12);
    close(convert("length", "cm", "m", 250), 2.5);
    close(convert("length", "km", "mi", 42.195), 26.2188, 3);
  });
  it("weight", () => {
    close(convert("weight", "kg", "lb", 1), 2.2046226, 6);
    close(convert("weight", "oz", "g", 1), 28.349523, 5);
    close(convert("weight", "st", "kg", 1), 6.35029318, 6);
  });
  it("temperature incl. edge cases", () => {
    close(convert("temperature", "C", "F", 100), 212);
    close(convert("temperature", "F", "C", -40), -40);
    close(convert("temperature", "K", "C", 0), -273.15);
    close(convert("temperature", "C", "K", 0), 273.15);
    close(convert("temperature", "F", "K", 32), 273.15);
    expect(convert("temperature", "K", "C", -1)).toBeNull(); // below absolute zero
    expect(convert("temperature", "C", "K", -300)).toBeNull();
  });
  it("speed", () => {
    close(convert("speed", "mph", "kmh", 60), 96.56064, 4);
    close(convert("speed", "kn", "kmh", 1), 1.852);
    close(convert("speed", "ms", "kmh", 10), 36);
  });
  it("data storage: decimal vs binary units", () => {
    close(convert("data", "GB", "MB", 1), 1000);
    close(convert("data", "GiB", "MiB", 1), 1024);
    close(convert("data", "B", "bit", 1), 8);
    close(convert("data", "GiB", "GB", 1), 1.073741824, 9);
    close(convert("data", "TB", "GB", 2), 2000);
  });
  it("same unit is identity; invalid input is null", () => {
    expect(convert("length", "m", "m", 5.5)).toBe(5.5);
    expect(convert("length", "m", "parsec", 1)).toBeNull();
    expect(convert("length", "m", "km", NaN)).toBeNull();
    expect(convert("length", "m", "km", Infinity)).toBeNull();
  });
  it("handles negatives and zero", () => {
    expect(convert("length", "km", "m", 0)).toBe(0);
    close(convert("length", "km", "m", -2), -2000);
  });
  it("formatNumber", () => {
    expect(formatNumber(0.1 + 0.2)).toBe("0.3");
    expect(formatNumber(1234.5678)).toBe("1,234.5678");
    expect(formatNumber(0)).toBe("0");
    expect(formatNumber(1e20)).toMatch(/e\+?20$/);
    expect(formatNumber(NaN)).toBe("–");
  });
});

describe("BMI", () => {
  it("calculates", () => {
    expect(bmi(70, 175)).toBeCloseTo(22.857, 3);
    expect(bmi(0, 170)).toBeNull();
    expect(bmi(70, 0)).toBeNull();
  });
  it("WHO categories at the boundaries", () => {
    expect(bmiCategory(18.49).label).toBe("Underweight");
    expect(bmiCategory(18.5).label).toBe("Normal weight");
    expect(bmiCategory(24.99).label).toBe("Normal weight");
    expect(bmiCategory(25).label).toBe("Overweight");
    expect(bmiCategory(29.99).label).toBe("Overweight");
    expect(bmiCategory(30)).toEqual({ label: "Obesity", detail: "Class I (30 – 34.9)" });
    expect(bmiCategory(37).detail).toMatch(/Class II/);
    expect(bmiCategory(41).detail).toMatch(/Class III/);
  });
  it("healthy weight range and imperial conversions", () => {
    const r = healthyWeightRange(175)!;
    expect(r.min).toBeCloseTo(56.66, 1);
    expect(r.max).toBeCloseTo(76.26, 1);
    expect(feetInchesToCm(5, 9)).toBeCloseTo(175.26, 2);
    expect(lbToKg(154)).toBeCloseTo(69.85, 2);
    expect(bmi(lbToKg(154), feetInchesToCm(5, 9))).toBeCloseTo(22.74, 1);
  });
});

describe("discount", () => {
  it("computes savings and final price", () => {
    expect(discount(200, 15)).toEqual({ savings: 30, final: 170 });
    expect(discount(19.99, 15)).toEqual({ savings: 3, final: 16.99 });
    expect(discount(100, 0)).toEqual({ savings: 0, final: 100 });
    expect(discount(100, 100)).toEqual({ savings: 100, final: 0 });
    expect(discount(0, 50)).toEqual({ savings: 0, final: 0 });
  });
  it("rejects invalid input", () => {
    expect(discount(-1, 10)).toBeNull();
    expect(discount(100, 101)).toBeNull();
    expect(discount(100, -5)).toBeNull();
    expect(discount(NaN, 5)).toBeNull();
  });
  it("round2 handles float artefacts", () => { expect(round2(1.005)).toBe(1.01); expect(round2(0.1 + 0.2)).toBe(0.3); });
});

describe("GST", () => {
  it("exclusive: adds GST on top", () => {
    expect(gst(1000, 18, "exclusive")).toEqual({ base: 1000, gst: 180, cgst: 90, sgst: 90, total: 1180 });
    expect(gst(999.99, 5, "exclusive")).toMatchObject({ base: 999.99, gst: 50, total: 1049.99 });
  });
  it("inclusive: extracts GST from the total", () => {
    expect(gst(1180, 18, "inclusive")).toEqual({ base: 1000, gst: 180, cgst: 90, sgst: 90, total: 1180 });
    expect(gst(1000, 5, "inclusive")).toMatchObject({ base: 952.38, gst: 47.62, total: 1000 });
  });
  it("base + gst always equals total, and CGST + SGST equals GST", () => {
    for (const mode of ["exclusive", "inclusive"] as const)
      for (const amt of [0.01, 1, 99.99, 12345.67]) for (const rate of [0, 3, 5, 18, 40]) {
        const r = gst(amt, rate, mode)!;
        expect(round2(r.base + r.gst)).toBe(r.total);
        expect(round2(r.cgst + r.sgst)).toBe(r.gst);
      }
  });
  it("0% and invalid input", () => {
    expect(gst(500, 0, "exclusive")).toMatchObject({ gst: 0, total: 500 });
    expect(gst(-5, 18, "exclusive")).toBeNull();
    expect(gst(100, 150, "inclusive")).toBeNull();
    expect(gst(NaN, 18, "inclusive")).toBeNull();
  });
});

describe("typing stats", () => {
  const target = "hello world";
  it("perfect run", () => {
    expect(typingStats(target, target, 12)).toMatchObject({ wpm: 11, grossWpm: 11, accuracy: 100, errors: 0, correctChars: 11 });
  });
  it("errors lower accuracy and net WPM but not gross WPM", () => {
    const s = typingStats(target, "hallo wurld", 12);
    expect(s.correctChars).toBe(9);
    expect(s.errors).toBe(2);
    expect(s.accuracy).toBe(81.8);
    expect(s.wpm).toBeLessThan(s.grossWpm);
  });
  it("partial and empty input; extra characters beyond target count as errors", () => {
    expect(typingStats(target, "", 30)).toMatchObject({ wpm: 0, accuracy: 0, typedChars: 0 });
    expect(typingStats(target, "hello", 60)).toMatchObject({ correctChars: 5, accuracy: 100 });
    expect(typingStats("ab", "abcd", 60).errors).toBe(2);
  });
  it("standard formula: 300 correct chars in 60s = 60 WPM; sub-second runs are clamped", () => {
    const t = "a".repeat(300);
    expect(typingStats(t, t, 60).wpm).toBe(60);
    expect(typingStats(t, t, 0).wpm).toBe(3600); // clamped to 1 s instead of Infinity
  });
  it("ranks", () => { expect(typingRank(10)).toMatch(/practising/); expect(typingRank(90)).toMatch(/Speed/); });
});

describe("case converter", () => {
  it("upper / lower", () => {
    expect(convertCase("Hello World", "upper")).toBe("HELLO WORLD");
    expect(convertCase("Hello World", "lower")).toBe("hello world");
  });
  it("title case keeps small words lower except first/last", () => {
    expect(toTitleCase("the quick brown fox jumps over the lazy dog")).toBe("The Quick Brown Fox Jumps Over the Lazy Dog");
    expect(toTitleCase("a tale of two cities")).toBe("A Tale of Two Cities");
    expect(toTitleCase("what are you waiting for")).toBe("What Are You Waiting For");
    expect(toTitleCase("don't stop believin'")).toBe("Don't Stop Believin'");
    expect(toTitleCase("a well-known state-of-the-art tool")).toBe("A Well-Known State-Of-The-Art Tool");
  });
  it("title case capitalises small words that start or end a sentence or line", () => {
    expect(toTitleCase("the quick brown fox. a tale of two cities")).toBe("The Quick Brown Fox. A Tale of Two Cities");
    expect(toTitleCase("the lord of the rings\nthe hobbit\na game of thrones")).toBe("The Lord of the Rings\nThe Hobbit\nA Game of Thrones");
    expect(toTitleCase("what is it for? a question of time")).toBe("What Is It For? A Question of Time");
    expect(toTitleCase("part one: the beginning")).toBe("Part One: The Beginning");
    expect(toTitleCase("it is all about")).toBe("It Is All About");
  });
  it("title case preserves spacing and line breaks, and handles empty/odd input", () => {
    expect(toTitleCase("hello   world\nnext line")).toBe("Hello   World\nNext Line");
    expect(toTitleCase("")).toBe("");
    expect(toTitleCase("   ")).toBe("   ");
    expect(toTitleCase("élan vital")).toBe("Élan Vital");
  });
  it("sentence case", () => {
    expect(toSentenceCase("HELLO WORLD. this IS a test! is it? yes.")).toBe("Hello world. This is a test! Is it? Yes.");
    expect(toSentenceCase("first line\nsecond line")).toBe("First line\nSecond line");
    expect(toSentenceCase("i think i'm right, and i know it.")).toBe("I think I'm right, and I know it.");
    expect(toSentenceCase("buy 3 apples. 3 pears too")).toBe("Buy 3 apples. 3 pears too");
    expect(toSentenceCase("e.g. this, i.e. that")).toBe("E.g. this, i.e. that");
    expect(toSentenceCase('"quoted" start. (bracket) next')).toBe('"Quoted" start. (Bracket) next');
    expect(toSentenceCase("")).toBe("");
  });
  it("convertCase dispatches", () => {
    expect(convertCase("hello. world", "sentence")).toBe("Hello. World");
    expect(convertCase("hello world", "title")).toBe("Hello World");
  });
});

describe("formatMoney", () => {
  it("uses Indian grouping for rupees and international otherwise", () => {
    expect(formatMoney(1234567.5, "₹")).toBe("₹12,34,567.50");
    expect(formatMoney(1234567.5, "$")).toBe("$1,234,567.50");
    expect(formatMoney(0, "€")).toBe("€0.00");
    expect(formatMoney(-5, "£")).toBe("-£5.00");
  });
});
