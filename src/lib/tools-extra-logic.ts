/**
 * Pure logic for the second batch of tools. No React, no DOM (except where a
 * function takes an injected random source), so everything here is unit-tested.
 */

// ====================== Password ======================
export type PasswordOptions = {
  length: number;
  lower: boolean;
  upper: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
};

export const PASSWORD_MIN = 4;
export const PASSWORD_MAX = 128;

const SETS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  numbers: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/",
};
const AMBIGUOUS = /[O0oIl1|]/g;

/** Uniform random integer in [0, max) using crypto.getRandomValues + rejection sampling (no modulo bias). */
export function secureInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 0xffffffff) throw new RangeError("max out of range");
  const limit = Math.floor(0x100000000 / max) * max; // largest multiple of max below 2^32
  const buf = new Uint32Array(1);
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

export function charPools(o: PasswordOptions): string[] {
  const pools: string[] = [];
  (["lower", "upper", "numbers", "symbols"] as const).forEach((k) => {
    if (o[k]) {
      const chars = o.excludeAmbiguous ? SETS[k].replace(AMBIGUOUS, "") : SETS[k];
      if (chars) pools.push(chars);
    }
  });
  return pools;
}

/**
 * Generate a password. Guarantees at least one character from every selected
 * set, fills the rest from the combined pool, then shuffles (Fisher–Yates).
 * Returns null if no character set is selected or the length is invalid.
 */
export function generatePassword(o: PasswordOptions, rand: (max: number) => number = secureInt): string | null {
  const pools = charPools(o);
  const length = Math.floor(o.length);
  if (pools.length === 0 || !(length >= PASSWORD_MIN) || length > PASSWORD_MAX || length < pools.length) return null;
  const all = pools.join("");
  const chars = pools.map((p) => p[rand(p.length)]);
  while (chars.length < length) chars.push(all[rand(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export type Strength = { bits: number; label: "Weak" | "Fair" | "Strong" | "Very strong"; score: 1 | 2 | 3 | 4 };

/** Entropy estimate for a uniformly random password: length × log2(pool size). */
export function passwordStrength(o: PasswordOptions): Strength {
  const pool = charPools(o).join("").length;
  const bits = pool > 1 ? Math.floor(Math.floor(o.length) * Math.log2(pool)) : 0;
  if (bits < 40) return { bits, label: "Weak", score: 1 };
  if (bits < 60) return { bits, label: "Fair", score: 2 };
  if (bits < 100) return { bits, label: "Strong", score: 3 };
  return { bits, label: "Very strong", score: 4 };
}

// ====================== Unit converter ======================
export type Category = "length" | "weight" | "temperature" | "speed" | "data";
export type UnitDef = { id: string; label: string; factor: number }; // factor = how many base units in 1 of this unit

export const UNITS: Record<Exclude<Category, "temperature">, { base: string; units: UnitDef[] }> = {
  length: {
    base: "metre",
    units: [
      { id: "mm", label: "Millimetres (mm)", factor: 0.001 },
      { id: "cm", label: "Centimetres (cm)", factor: 0.01 },
      { id: "m", label: "Metres (m)", factor: 1 },
      { id: "km", label: "Kilometres (km)", factor: 1000 },
      { id: "in", label: "Inches (in)", factor: 0.0254 },
      { id: "ft", label: "Feet (ft)", factor: 0.3048 },
      { id: "yd", label: "Yards (yd)", factor: 0.9144 },
      { id: "mi", label: "Miles (mi)", factor: 1609.344 },
    ],
  },
  weight: {
    base: "kilogram",
    units: [
      { id: "mg", label: "Milligrams (mg)", factor: 0.000001 },
      { id: "g", label: "Grams (g)", factor: 0.001 },
      { id: "kg", label: "Kilograms (kg)", factor: 1 },
      { id: "t", label: "Tonnes (t)", factor: 1000 },
      { id: "oz", label: "Ounces (oz)", factor: 0.028349523125 },
      { id: "lb", label: "Pounds (lb)", factor: 0.45359237 },
      { id: "st", label: "Stone (st)", factor: 6.35029318 },
    ],
  },
  speed: {
    base: "metre per second",
    units: [
      { id: "ms", label: "Metres/second (m/s)", factor: 1 },
      { id: "kmh", label: "Kilometres/hour (km/h)", factor: 1 / 3.6 },
      { id: "mph", label: "Miles/hour (mph)", factor: 0.44704 },
      { id: "kn", label: "Knots (kn)", factor: 1852 / 3600 },
      { id: "fts", label: "Feet/second (ft/s)", factor: 0.3048 },
    ],
  },
  data: {
    base: "byte",
    units: [
      { id: "bit", label: "Bits (bit)", factor: 1 / 8 },
      { id: "B", label: "Bytes (B)", factor: 1 },
      { id: "KB", label: "Kilobytes (KB, 1000 B)", factor: 1e3 },
      { id: "MB", label: "Megabytes (MB, 1000² B)", factor: 1e6 },
      { id: "GB", label: "Gigabytes (GB, 1000³ B)", factor: 1e9 },
      { id: "TB", label: "Terabytes (TB, 1000⁴ B)", factor: 1e12 },
      { id: "KiB", label: "Kibibytes (KiB, 1024 B)", factor: 1024 },
      { id: "MiB", label: "Mebibytes (MiB, 1024² B)", factor: 1024 ** 2 },
      { id: "GiB", label: "Gibibytes (GiB, 1024³ B)", factor: 1024 ** 3 },
      { id: "TiB", label: "Tebibytes (TiB, 1024⁴ B)", factor: 1024 ** 4 },
    ],
  },
};

export const TEMPERATURE_UNITS: UnitDef[] = [
  { id: "C", label: "Celsius (°C)", factor: 1 },
  { id: "F", label: "Fahrenheit (°F)", factor: 1 },
  { id: "K", label: "Kelvin (K)", factor: 1 },
];

export const unitsFor = (c: Category): UnitDef[] => (c === "temperature" ? TEMPERATURE_UNITS : UNITS[c].units);

const toCelsius = (v: number, u: string) => (u === "C" ? v : u === "F" ? ((v - 32) * 5) / 9 : v - 273.15);
const fromCelsius = (c: number, u: string) => (u === "C" ? c : u === "F" ? (c * 9) / 5 + 32 : c + 273.15);

/** Convert `value` between two units of one category. Returns null for unknown units or temperatures below absolute zero. */
export function convert(category: Category, from: string, to: string, value: number): number | null {
  if (!Number.isFinite(value)) return null;
  if (category === "temperature") {
    if (!["C", "F", "K"].includes(from) || !["C", "F", "K"].includes(to)) return null;
    const c = toCelsius(value, from);
    if (c < -273.15 - 1e-9) return null;
    return fromCelsius(c, to);
  }
  const units = UNITS[category].units;
  const a = units.find((u) => u.id === from);
  const b = units.find((u) => u.id === to);
  if (!a || !b) return null;
  return (value * a.factor) / b.factor;
}

/** Display-friendly number: up to 8 significant digits, no float noise, exponent for extreme values. */
export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "–";
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1e15 || abs < 1e-6) return n.toExponential(4).replace(/\.?0+e/, "e");
  const s = Number(n.toPrecision(8));
  return s.toLocaleString("en-US", { maximumFractionDigits: 10 });
}

// ====================== BMI ======================
export type BmiCategory = { label: "Underweight" | "Normal weight" | "Overweight" | "Obesity"; detail: string };

export function bmi(weightKg: number, heightCm: number): number | null {
  if (!(weightKg > 0) || !(heightCm > 0)) return null;
  const m = heightCm / 100;
  return weightKg / (m * m);
}

/** WHO adult BMI categories. */
export function bmiCategory(value: number): BmiCategory {
  if (value < 18.5) return { label: "Underweight", detail: "Below 18.5" };
  if (value < 25) return { label: "Normal weight", detail: "18.5 – 24.9" };
  if (value < 30) return { label: "Overweight", detail: "25 – 29.9" };
  if (value < 35) return { label: "Obesity", detail: "Class I (30 – 34.9)" };
  if (value < 40) return { label: "Obesity", detail: "Class II (35 – 39.9)" };
  return { label: "Obesity", detail: "Class III (40 or above)" };
}

/** Weight range (kg) that gives a BMI of 18.5–24.9 at the given height. */
export function healthyWeightRange(heightCm: number): { min: number; max: number } | null {
  if (!(heightCm > 0)) return null;
  const m2 = (heightCm / 100) ** 2;
  return { min: 18.5 * m2, max: 24.9 * m2 };
}

export const feetInchesToCm = (ft: number, inches: number) => (ft * 12 + inches) * 2.54;
export const lbToKg = (lb: number) => lb * 0.45359237;
export const kgToLb = (kg: number) => kg / 0.45359237;

/** Plausible human ranges, so typos like 1700 cm are caught instead of producing nonsense. */
export const BMI_LIMITS = { heightCm: [50, 272], weightKg: [2, 650] } as const;

// ====================== Money ======================
/** Round to 2 decimals, half away from zero, avoiding float artefacts (1.005 -> 1.01). */
export const round2 = (n: number) => Math.sign(n) * Math.round((Math.abs(n) + Number.EPSILON) * 100) / 100;

export type Discount = { savings: number; final: number };

/** Apply a percentage discount. Null when inputs are out of range. */
export function discount(price: number, percent: number): Discount | null {
  if (!Number.isFinite(price) || !Number.isFinite(percent) || price < 0 || percent < 0 || percent > 100) return null;
  const savings = round2((price * percent) / 100);
  return { savings, final: round2(price - savings) };
}

export type Gst = { base: number; gst: number; cgst: number; sgst: number; total: number };

/**
 * GST calculation.
 *  - "exclusive": `amount` is the price before tax; GST is added on top.
 *  - "inclusive": `amount` already contains GST; it is separated out.
 * CGST and SGST (intra-state supply) are each half of the GST amount.
 */
export function gst(amount: number, ratePercent: number, mode: "exclusive" | "inclusive"): Gst | null {
  if (!Number.isFinite(amount) || !Number.isFinite(ratePercent) || amount < 0 || ratePercent < 0 || ratePercent > 100) return null;
  let base: number, tax: number, total: number;
  if (mode === "exclusive") {
    base = round2(amount);
    tax = round2((amount * ratePercent) / 100);
    total = round2(base + tax);
  } else {
    total = round2(amount);
    base = round2(amount / (1 + ratePercent / 100));
    tax = round2(total - base);
  }
  const half = round2(tax / 2);
  return { base, gst: tax, cgst: half, sgst: round2(tax - half), total };
}

// ====================== Typing test ======================
export type TypingStats = { wpm: number; grossWpm: number; accuracy: number; correctChars: number; errors: number; typedChars: number };

/**
 * Standard typing metrics: one "word" = 5 characters.
 *  - grossWpm counts everything typed; wpm (net) counts only correct characters.
 *  - accuracy = correct characters / characters typed.
 * Characters are compared by position, so a typo stays an error even if corrected later is not tracked:
 * the final text is what's scored.
 */
export function typingStats(target: string, typed: string, elapsedSeconds: number): TypingStats {
  const typedChars = typed.length;
  let correct = 0;
  for (let i = 0; i < typedChars && i < target.length; i++) if (typed[i] === target[i]) correct++;
  const minutes = Math.max(elapsedSeconds, 1) / 60; // avoid absurd WPM from sub-second runs
  return {
    wpm: Math.round(correct / 5 / minutes),
    grossWpm: Math.round(typedChars / 5 / minutes),
    accuracy: typedChars === 0 ? 0 : Math.round((correct / typedChars) * 1000) / 10,
    correctChars: correct,
    errors: typedChars - correct,
    typedChars,
  };
}

export function typingRank(wpm: number): string {
  if (wpm >= 80) return "Speed demon ⚡";
  if (wpm >= 60) return "Fast typist 🚀";
  if (wpm >= 40) return "Above average 👍";
  if (wpm >= 25) return "Getting there 🙂";
  return "Keep practising 🌱";
}

// ====================== Case converter ======================
export type CaseMode = "upper" | "lower" | "title" | "sentence";

// Short words kept lowercase in the middle of a title (common AP/Chicago style set).
const MINOR = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "in", "nor", "of", "on", "or", "so", "the", "to", "up", "yet", "via"]);

const capFirst = (w: string) => w.replace(/\p{L}/u, (c) => c.toUpperCase());

export function toTitleCase(text: string): string {
  const parts = text.toLowerCase().split(/(\s+|-)/); // keep spaces/newlines and hyphens
  const words = parts.map((p, i) => (/\S/.test(p) && p !== "-" ? i : -1)).filter((i) => i >= 0);
  const endsSentence = (w: string) => /[.!?:]["')\]]*$/.test(w);
  // Text between two neighbouring words (spaces, a hyphen, or a line break)
  const between = (a: number, b: number) => parts.slice(a + 1, b).join("");

  return parts
    .map((p, i) => {
      if (!/\S/.test(p) || p === "-") return p;
      const k = words.indexOf(i);
      const prev = k > 0 ? words[k - 1] : -1;
      const next = k < words.length - 1 ? words[k + 1] : -1;
      // First word of the text, of a line, or of a new sentence; last word of the text, a line or a sentence
      const isFirst = prev === -1 || between(prev, i).includes("\n") || endsSentence(parts[prev]);
      const isLast = next === -1 || between(i, next).includes("\n") || endsSentence(p);
      const joinedByHyphen = between(prev, i) === "-" || (next !== -1 && between(i, next) === "-");
      const core = p.replace(/[^\p{L}\p{N}']/gu, ""); // judge "of," / "(the" without punctuation
      const minor = MINOR.has(core) && !isFirst && !isLast && !joinedByHyphen;
      return minor ? p : capFirst(p);
    })
    .join("");
}

export function toSentenceCase(text: string): string {
  const lower = text.toLowerCase();
  // Capitalise the first letter of the text and of each sentence (after . ! ? or a line break).
  // "e.g." and "i.e." don't end a sentence. Only opening quotes/brackets may sit between the boundary and the letter, so "3 apples" is untouched.
  return lower
    .replace(/(^|(?<!\be\.g|\bi\.e)[.!?]\s+|\n\s*)(["'“‘(\[]*)(\p{L})/gu, (_m, lead: string, open: string, letter: string) => lead + open + letter.toUpperCase())
    .replace(/\bi\b(?=$|[\s,!?;:'’]|\.(?!\w))/g, "I"); // the pronoun "I" (and I'm, I'll…) but not "i.e."
}

export function convertCase(text: string, mode: CaseMode): string {
  switch (mode) {
    case "upper":
      return text.toUpperCase();
    case "lower":
      return text.toLowerCase();
    case "title":
      return toTitleCase(text);
    case "sentence":
      return toSentenceCase(text);
  }
}

// ====================== Money formatting ======================
export const CURRENCIES = [
  { symbol: "₹", label: "₹ INR" },
  { symbol: "$", label: "$ USD" },
  { symbol: "€", label: "€ EUR" },
  { symbol: "£", label: "£ GBP" },
] as const;

/** 1234567.5 -> "₹12,34,567.50" (Indian grouping for ₹, international otherwise). */
export function formatMoney(n: number, symbol: string): string {
  const s = Math.abs(n).toLocaleString(symbol === "₹" ? "en-IN" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${n < 0 ? "-" : ""}${symbol}${s}`;
}
