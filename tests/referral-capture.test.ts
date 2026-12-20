import { afterEach, beforeEach, describe, expect, it } from "vitest";
import vm from "node:vm";
import {
  REF_CAPTURE_SCRIPT,
  REF_MAX_AGE_MS,
  REF_STORAGE_KEY,
  clearPendingRef,
  normalizeRefCode,
  parseRefFromSearch,
  readPendingRef,
} from "@/lib/referral-capture";

const CODE = "ABCD2345";
const DAY = 24 * 60 * 60 * 1000;

type Store = Map<string, string>;

/** Run the real inline script in an isolated context that only has location + localStorage + Date. */
function runScript(search: string, store: Store, opts: { now?: number; blocked?: boolean } = {}) {
  const now = opts.now ?? Date.now();
  const localStorage = {
    getItem: (k: string) => {
      if (opts.blocked) throw new Error("blocked");
      return store.has(k) ? (store.get(k) as string) : null;
    },
    setItem: (k: string, v: string) => {
      if (opts.blocked) throw new Error("blocked");
      store.set(k, v);
    },
  };
  const FakeDate = { now: () => now };
  const ctx = vm.createContext({ location: { search }, localStorage, Date: FakeDate, JSON, decodeURIComponent });
  vm.runInContext(REF_CAPTURE_SCRIPT, ctx); // must never throw
}

const stored = (s: Store) => {
  const raw = s.get(REF_STORAGE_KEY);
  return raw ? (JSON.parse(raw) as { code: string; at: number }) : null;
};

describe("normalizeRefCode", () => {
  it("accepts valid codes case-insensitively and trims", () => {
    expect(normalizeRefCode("abcd2345")).toBe("ABCD2345");
    expect(normalizeRefCode("  ABCD2345 ")).toBe("ABCD2345");
    expect(normalizeRefCode("ABCD2345\n")).toBe("ABCD2345"); // surrounding whitespace is trimmed
    expect(normalizeRefCode("23456789")).toBe("23456789");
    expect(normalizeRefCode("MNPQRSTU")).toBe("MNPQRSTU");
  });

  it("rejects wrong length, forbidden characters and non-strings", () => {
    for (const bad of ["", "ABCD234", "ABCD23456", "ABCD234I", "ABCD234O", "ABCD234L", "ABCD2340", "ABCD2341", "ABCD 345", "ABCD-345", "<script>", "AB\nCD2345", null, undefined, 12345678, {}]) {
      expect(normalizeRefCode(bad as unknown)).toBeNull();
    }
  });
});

describe("parseRefFromSearch", () => {
  it("reads the first ref parameter", () => {
    expect(parseRefFromSearch(`?ref=${CODE}`)).toBe(CODE);
    expect(parseRefFromSearch(`?utm=x&ref=${CODE.toLowerCase()}&b=1`)).toBe(CODE);
    expect(parseRefFromSearch(`?ref=BAD&ref=${CODE}`)).toBeNull(); // first one wins, and it is invalid
    expect(parseRefFromSearch("")).toBeNull();
    expect(parseRefFromSearch("?reference=ABCD2345")).toBeNull();
  });
});

describe("inline capture script (executed for real)", () => {
  let store: Store;
  beforeEach(() => {
    store = new Map();
  });

  it("stores a valid code with a timestamp", () => {
    runScript(`?ref=${CODE}`, store, { now: 1_000_000 });
    expect(stored(store)).toEqual({ code: CODE, at: 1_000_000 });
  });

  it("normalises case and surrounding spaces", () => {
    runScript("?ref=%20abcd2345%20", store, { now: 5 });
    expect(stored(store)?.code).toBe(CODE);
  });

  it("works when ref is not the first parameter or sits before a hash", () => {
    runScript(`?utm_source=a&ref=${CODE}&x=1`, store);
    expect(stored(store)?.code).toBe(CODE);
    store.clear();
    runScript(`?ref=${CODE}#top`, store);
    expect(stored(store)?.code).toBe(CODE);
  });

  it("ignores missing, malformed and hostile values (nothing stored, no throw)", () => {
    const bad = ["", "?", "?ref=", "?ref=ABCD234", "?ref=ABCD2340", "?ref=<script>alert(1)</script>", "?ref=%E0%A4%A", "?ref=" + "A".repeat(5000), "?reference=ABCD2345", "?ref=ABCD2345XX"];
    for (const s of bad) {
      runScript(s, store);
      expect(store.size).toBe(0);
    }
  });

  it("first touch wins: a valid unexpired code is not overwritten", () => {
    runScript(`?ref=${CODE}`, store, { now: 1_000 });
    runScript("?ref=ZZZZ2222", store, { now: 2_000 });
    expect(stored(store)).toEqual({ code: CODE, at: 1_000 });
  });

  it("replaces an expired, corrupted, invalid or future-dated stored value", () => {
    const now = 100 * DAY;
    const cases: string[] = [
      JSON.stringify({ code: "ZZZZ2222", at: now - REF_MAX_AGE_MS }), // exactly expired
      "not json",
      JSON.stringify({ code: "bad", at: now }),
      JSON.stringify({ code: "ZZZZ2222", at: now + DAY }), // clock went backwards / tampered
      JSON.stringify({ code: 5, at: now }),
      JSON.stringify(null),
    ];
    for (const old of cases) {
      store.set(REF_STORAGE_KEY, old);
      runScript(`?ref=${CODE}`, store, { now });
      expect(stored(store)).toEqual({ code: CODE, at: now });
    }
  });

  it("keeps a code that is just inside the expiry window", () => {
    const now = 100 * DAY;
    store.set(REF_STORAGE_KEY, JSON.stringify({ code: "ZZZZ2222", at: now - REF_MAX_AGE_MS + 1 }));
    runScript(`?ref=${CODE}`, store, { now });
    expect(stored(store)?.code).toBe("ZZZZ2222");
  });

  it("does not throw when storage is blocked", () => {
    expect(() => runScript(`?ref=${CODE}`, store, { blocked: true })).not.toThrow();
    expect(store.size).toBe(0);
  });

  it("agrees with parseRefFromSearch on the first ref parameter", () => {
    for (const s of [`?ref=${CODE}`, "?ref=abcd2345", "?a=1&ref=ABCD2345", "?ref=BAD&ref=ABCD2345", "?ref=ABCD2345&ref=ZZZZ2222", "?ref=", "?x=1"]) {
      const s2: Store = new Map();
      runScript(s, s2);
      expect(stored(s2)?.code ?? null).toBe(parseRefFromSearch(s));
    }
  });

  it("is plain, small and self-contained", () => {
    expect(REF_CAPTURE_SCRIPT.length).toBeLessThan(900);
    expect(REF_CAPTURE_SCRIPT).not.toMatch(/fetch|XMLHttpRequest|sendBeacon|import\(|=>|\blet\b|\bconst\b/);
    expect(REF_CAPTURE_SCRIPT).not.toContain("</script");
  });
});

describe("readPendingRef / clearPendingRef", () => {
  const original = (globalThis as { localStorage?: unknown }).localStorage;
  let store: Store;

  function install(blocked = false) {
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => {
        if (blocked) throw new Error("blocked");
        return store.has(k) ? (store.get(k) as string) : null;
      },
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => {
        if (blocked) throw new Error("blocked");
        store.delete(k);
      },
    };
  }

  beforeEach(() => {
    store = new Map();
  });
  afterEach(() => {
    (globalThis as { localStorage?: unknown }).localStorage = original;
  });

  it("round-trips what the script stored, then clears it", () => {
    install();
    runScript(`?ref=${CODE}`, store);
    expect(readPendingRef()).toBe(CODE);
    clearPendingRef();
    expect(readPendingRef()).toBeNull();
    expect(store.size).toBe(0);
  });

  it("returns null for expired, corrupted, tampered or future values", () => {
    install();
    const now = 100 * DAY;
    for (const v of [
      JSON.stringify({ code: CODE, at: now - REF_MAX_AGE_MS }),
      JSON.stringify({ code: CODE, at: now + 1 }),
      JSON.stringify({ code: "abcd2345", at: now }), // must be stored normalised
      JSON.stringify({ code: "'; drop table profiles;--", at: now }),
      "{",
    ]) {
      store.set(REF_STORAGE_KEY, v);
      expect(readPendingRef(now)).toBeNull();
    }
  });

  it("returns a code just inside the window", () => {
    install();
    const now = 100 * DAY;
    store.set(REF_STORAGE_KEY, JSON.stringify({ code: CODE, at: now - REF_MAX_AGE_MS + 1 }));
    expect(readPendingRef(now)).toBe(CODE);
  });

  it("never throws when storage is blocked or missing", () => {
    install(true);
    expect(readPendingRef()).toBeNull();
    expect(() => clearPendingRef()).not.toThrow();
    (globalThis as { localStorage?: unknown }).localStorage = undefined;
    expect(readPendingRef()).toBeNull();
    expect(() => clearPendingRef()).not.toThrow();
  });
});
