// ---------- Age ----------
export type Age = { years: number; months: number; days: number; totalDays: number; daysToBirthday: number; nextBirthdayWeekday: string };

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
const DAY_MS = 86400000;
const dayDiff = (a: Date, b: Date) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY_MS);

/** Exact age between a birth date and `today` (both local dates). Returns null if birth is after today. */
export function calculateAge(birth: Date, today: Date): Age | null {
  const b = startOfDay(birth);
  const t = startOfDay(today);
  if (b > t) return null;

  // Whole months elapsed: add n months to the birth date (day clamped to month end,
  // so Jan 31 + 1 month = Feb 28/29) and keep the largest n that doesn't pass today.
  const addMonths = (n: number) => {
    const y = b.getFullYear() + Math.floor((b.getMonth() + n) / 12);
    const m = (b.getMonth() + n) % 12;
    return new Date(y, m, Math.min(b.getDate(), daysInMonth(y, m)));
  };
  let totalMonths = (t.getFullYear() - b.getFullYear()) * 12 + (t.getMonth() - b.getMonth());
  if (addMonths(totalMonths) > t) totalMonths -= 1;
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const days = dayDiff(addMonths(totalMonths), t);

  // Next birthday (Feb 29 birthdays are celebrated on Mar 1 in non-leap years)
  const birthdayIn = (year: number) => {
    if (b.getMonth() === 1 && b.getDate() === 29 && daysInMonth(year, 1) === 28) return new Date(year, 2, 1);
    return new Date(year, b.getMonth(), b.getDate());
  };
  let next = birthdayIn(t.getFullYear());
  if (next < t) next = birthdayIn(t.getFullYear() + 1);

  return {
    years,
    months,
    days,
    totalDays: dayDiff(b, t),
    daysToBirthday: dayDiff(t, next),
    nextBirthdayWeekday: next.toLocaleDateString("en-US", { weekday: "long" }),
  };
}

/** Parse "YYYY-MM-DD" (from <input type=date>) as a local date; null if invalid. */
export function parseDateInput(v: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d ? date : null;
}

// ---------- Percentages ----------
/** X% of Y */
export const percentOf = (pct: number, of: number) => (pct / 100) * of;
/** X is what percent of Y (null if Y is 0) */
export const whatPercent = (part: number, whole: number) => (whole === 0 ? null : (part / whole) * 100);
/** Percentage change from a to b (null if a is 0) */
export const percentChange = (from: number, to: number) => (from === 0 ? null : ((to - from) / Math.abs(from)) * 100);

/** Round for display without floating-point noise (e.g. 0.1+0.2). */
export function fmt(n: number, digits = 4): string {
  if (!Number.isFinite(n)) return "–";
  return String(Number(n.toFixed(digits)));
}

// ---------- Text ----------
export type TextStats = { words: number; characters: number; charactersNoSpaces: number; sentences: number; paragraphs: number; readingMinutes: number; speakingMinutes: number };

export function textStats(text: string): TextStats {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const sentences = trimmed ? trimmed.split(/[.!?]+(?:\s+|$)/).filter((s) => /\S/.test(s)).length : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => /\S/.test(p)).length : 0;
  return {
    words,
    characters: [...text].length,
    charactersNoSpaces: [...text.replace(/\s/g, "")].length,
    sentences,
    paragraphs,
    readingMinutes: words / 238,
    speakingMinutes: words / 130,
  };
}

export function formatMinutes(m: number): string {
  if (m === 0) return "0 sec";
  const secs = Math.round(m * 60);
  if (secs < 60) return `${secs} sec`;
  const min = Math.floor(secs / 60);
  const rem = secs % 60;
  return rem ? `${min} min ${rem} sec` : `${min} min`;
}
