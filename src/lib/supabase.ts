import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Lazy Supabase browser client.
 *
 * - The SDK is fetched with a dynamic import() the first time getSupabase() is called, so
 *   pages that never sign anyone in (every SEO page, every tool) never download it.
 * - Only the PUBLIC (publishable / anon) key is ever used here. validatePublicConfig() refuses
 *   a secret or service_role key, so a mistake in .env.local fails loudly instead of leaking
 *   privileged access into the browser bundle.
 * - All reward logic lives in the database (RPC functions); this file only creates the client.
 */

export type ConfigProblem =
  | "missing_url"
  | "missing_key"
  | "bad_url"
  | "url_has_path"
  | "secret_key"
  | "bad_key";

export type ConfigCheck = { ok: true; url: string; key: string } | { ok: false; problem: ConfigProblem };

/** Decode the role claim of a legacy JWT-style key, or null when it is not a readable JWT. */
function jwtRole(key: string): string | null {
  try {
    const part = key.split(".")[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
    const payload = JSON.parse(atob(b64)) as { role?: unknown };
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

/**
 * Pure check of the two public settings. Never echoes the key back in its result.
 * Accepts https://<ref>.supabase.co, or http://localhost / 127.0.0.1 for a local Supabase.
 */
export function validatePublicConfig(rawUrl: string | undefined, rawKey: string | undefined): ConfigCheck {
  const url = (rawUrl ?? "").trim();
  const key = (rawKey ?? "").trim();
  if (!url) return { ok: false, problem: "missing_url" };
  if (!key) return { ok: false, problem: "missing_key" };

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, problem: "bad_url" };
  }
  const local = parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
  const hosted = parsed.protocol === "https:" && /^[a-z0-9-]+\.supabase\.co$/.test(parsed.hostname);
  if (!local && !hosted) return { ok: false, problem: "bad_url" };
  // e.g. ".../rest/v1" pasted by mistake: the client adds its own paths.
  if (parsed.pathname !== "/" || parsed.search || parsed.hash) return { ok: false, problem: "url_has_path" };

  if (key.startsWith("sb_secret_")) return { ok: false, problem: "secret_key" };
  if (key.startsWith("eyJ")) {
    const role = jwtRole(key);
    if (role === null) return { ok: false, problem: "bad_key" };
    if (role !== "anon") return { ok: false, problem: "secret_key" }; // service_role or anything non-anon
  } else if (!key.startsWith("sb_publishable_")) {
    return { ok: false, problem: "bad_key" };
  }
  if (key.length < 20) return { ok: false, problem: "bad_key" };

  return { ok: true, url: parsed.origin, key };
}

export class AuthUnavailableError extends Error {
  readonly problem: ConfigProblem | "server";
  constructor(problem: ConfigProblem | "server") {
    super(`Sign-in is unavailable (${problem}).`); // never includes the URL or key
    this.name = "AuthUnavailableError";
    this.problem = problem;
  }
}

// process.env.NEXT_PUBLIC_* must be referenced literally so Next can inline it at build time.
const config = validatePublicConfig(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** True when the public settings are present and valid (does not load the SDK). */
export function isAuthConfigured(): boolean {
  return config.ok;
}

/**
 * Why the public settings were rejected, as a short code (null when they are fine).
 * Safe to show to the visitor: it never contains the URL or the key.
 */
export function authConfigProblem(): ConfigProblem | null {
  return config.ok ? null : config.problem;
}

let clientPromise: Promise<SupabaseClient> | null = null;

/**
 * Resolves to the shared browser client, loading the SDK on first use.
 * Rejects with AuthUnavailableError when not configured or called on the server.
 * A failed SDK download is not cached, so the next call retries.
 */
export function getSupabase(): Promise<SupabaseClient> {
  if (typeof window === "undefined") return Promise.reject(new AuthUnavailableError("server"));
  if (!config.ok) return Promise.reject(new AuthUnavailableError(config.problem));
  if (!clientPromise) {
    const { url, key } = config;
    clientPromise = import("@supabase/supabase-js")
      .then(({ createClient }) =>
        createClient(url, key, {
          auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
        }),
      )
      .catch((err: unknown) => {
        clientPromise = null;
        throw err;
      });
  }
  return clientPromise;
}
