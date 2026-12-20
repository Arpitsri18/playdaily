/**
 * Referral link capture.
 *
 * A share link looks like https://site/?ref=ABCD2345. A tiny inline script (REF_CAPTURE_SCRIPT,
 * injected in the root layout) remembers a *valid-looking* code in localStorage so it survives until
 * the visitor signs in. It makes no network call and never blocks rendering. The database is the
 * only authority: claim_referral() re-validates the code, the account age and every other rule.
 *
 * Rules (first touch wins):
 *  - a code must be 8 characters from the referral alphabet (no 0/O/1/I/L), case-insensitive;
 *  - an existing, unexpired, valid stored code is never overwritten;
 *  - stored codes expire after 30 days (the server also enforces a short claim window).
 */

export const REF_STORAGE_KEY = "pd-ref";
export const REF_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

// Mirrors private.random_token(): alphabet 23456789ABCDEFGHJKMNPQRSTUVWXYZ, length 8.
const CODE_RE = /^[2-9A-HJKMNP-Z]{8}$/;

/** Normalise and validate a raw code. Returns the upper-case code, or null if it can't be one. */
export function normalizeRefCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const code = raw.trim().toUpperCase();
  return CODE_RE.test(code) ? code : null;
}

/** First `ref` parameter of a query string (e.g. location.search), validated. */
export function parseRefFromSearch(search: string): string | null {
  try {
    return normalizeRefCode(new URLSearchParams(search).get("ref"));
  } catch {
    return null;
  }
}

type Stored = { code: string; at: number };

function parseStored(raw: string | null, now: number): Stored | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Partial<Stored> | null;
    if (!o || typeof o.at !== "number" || typeof o.code !== "string") return null;
    if (normalizeRefCode(o.code) !== o.code) return null;
    if (o.at > now || now - o.at >= REF_MAX_AGE_MS) return null; // from the future, or expired
    return { code: o.code, at: o.at };
  } catch {
    return null;
  }
}

/** The remembered referral code, or null when none / expired / corrupted / storage unavailable. */
export function readPendingRef(now: number = Date.now()): string | null {
  try {
    return parseStored(localStorage.getItem(REF_STORAGE_KEY), now)?.code ?? null;
  } catch {
    return null;
  }
}

/** Forget the remembered code (after it was claimed, or the server said it can never be used). */
export function clearPendingRef(): void {
  try {
    localStorage.removeItem(REF_STORAGE_KEY);
  } catch {
    /* storage blocked: nothing to clear */
  }
}

/**
 * Plain ES5 source run before first paint. Built from the constants above so the page script and the
 * helpers can't drift apart. Everything is inside try/catch: it must never throw or log.
 */
export const REF_CAPTURE_SCRIPT =
  "(function(){try{" +
  "var m=/[?&]ref=([^&#]*)/.exec(location.search);if(!m)return;" +
  "var c=decodeURIComponent(m[1]).replace(/^\\s+|\\s+$/g,'').toUpperCase();" +
  `if(!/${CODE_RE.source}/.test(c))return;` +
  `var k=${JSON.stringify(REF_STORAGE_KEY)},n=Date.now(),o=null;` +
  "try{o=JSON.parse(localStorage.getItem(k)||'null')}catch(e){}" +
  `if(o&&typeof o.code==='string'&&typeof o.at==='number'&&/${CODE_RE.source}/.test(o.code)&&o.at<=n&&n-o.at<${REF_MAX_AGE_MS})return;` +
  "localStorage.setItem(k,JSON.stringify({code:c,at:n}))" +
  "}catch(e){}})();";
