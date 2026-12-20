import { describe, expect, it } from "vitest";
import { AuthUnavailableError, getSupabase, isAuthConfigured, validatePublicConfig } from "@/lib/supabase";

const URL_OK = "https://abcdefghij.supabase.co";
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (role: string) => `eyJhbGciOiJIUzI1NiJ9.${b64({ role, iss: "supabase" })}.sig-sig-sig-sig`;
const PUBLISHABLE = "sb_publishable_AbCdEf0123456789xyz";

describe("validatePublicConfig", () => {
  it("accepts a hosted URL with a publishable key", () => {
    expect(validatePublicConfig(URL_OK, PUBLISHABLE)).toEqual({ ok: true, url: URL_OK, key: PUBLISHABLE });
  });

  it("accepts a legacy anon JWT key", () => {
    const key = jwt("anon");
    expect(validatePublicConfig(URL_OK, key)).toEqual({ ok: true, url: URL_OK, key });
  });

  it("accepts a local Supabase over http on localhost / 127.0.0.1", () => {
    expect(validatePublicConfig("http://127.0.0.1:54321", PUBLISHABLE).ok).toBe(true);
    expect(validatePublicConfig("http://localhost:54321", PUBLISHABLE).ok).toBe(true);
  });

  it("trims whitespace and a trailing slash", () => {
    const r = validatePublicConfig(` ${URL_OK}/ `, ` ${PUBLISHABLE} `);
    expect(r).toEqual({ ok: true, url: URL_OK, key: PUBLISHABLE });
  });

  it("reports missing values", () => {
    expect(validatePublicConfig(undefined, PUBLISHABLE)).toEqual({ ok: false, problem: "missing_url" });
    expect(validatePublicConfig("", PUBLISHABLE)).toEqual({ ok: false, problem: "missing_url" });
    expect(validatePublicConfig(URL_OK, undefined)).toEqual({ ok: false, problem: "missing_key" });
    expect(validatePublicConfig(URL_OK, "   ")).toEqual({ ok: false, problem: "missing_key" });
  });

  it("rejects unsafe or wrong URLs", () => {
    for (const u of ["not a url", "http://abcdefghij.supabase.co", "https://example.com", "https://abcdefghij.supabase.co.evil.com", "ftp://x.supabase.co"]) {
      expect(validatePublicConfig(u, PUBLISHABLE)).toEqual({ ok: false, problem: "bad_url" });
    }
  });

  it("rejects a URL with a path, query or hash (e.g. pasted /rest/v1)", () => {
    for (const u of [`${URL_OK}/rest/v1`, `${URL_OK}/rest/v1/`, `${URL_OK}?x=1`, `${URL_OK}/#a`]) {
      expect(validatePublicConfig(u, PUBLISHABLE)).toEqual({ ok: false, problem: "url_has_path" });
    }
  });

  it("refuses secret and service_role keys", () => {
    expect(validatePublicConfig(URL_OK, "sb_secret_AbCdEf0123456789xyz")).toEqual({ ok: false, problem: "secret_key" });
    expect(validatePublicConfig(URL_OK, jwt("service_role"))).toEqual({ ok: false, problem: "secret_key" });
    expect(validatePublicConfig(URL_OK, jwt("authenticated"))).toEqual({ ok: false, problem: "secret_key" });
  });

  it("refuses unreadable or unknown keys", () => {
    expect(validatePublicConfig(URL_OK, "eyJhbGci.!!!.sig")).toEqual({ ok: false, problem: "bad_key" });
    expect(validatePublicConfig(URL_OK, "eyJhbGciOiJIUzI1NiJ9")).toEqual({ ok: false, problem: "bad_key" });
    expect(validatePublicConfig(URL_OK, "random-looking-string-that-is-long-enough")).toEqual({ ok: false, problem: "bad_key" });
    expect(validatePublicConfig(URL_OK, "sb_publishable_")).toEqual({ ok: false, problem: "bad_key" });
  });

  it("never echoes the key or URL in failure results or error messages", () => {
    const secret = "sb_secret_SHOULD-NOT-APPEAR-ANYWHERE";
    const r = validatePublicConfig(URL_OK, secret);
    expect(JSON.stringify(r)).not.toContain("SHOULD-NOT-APPEAR");
    expect(new AuthUnavailableError("secret_key").message).not.toMatch(/sb_|supabase\.co/);
  });
});

describe("lazy client without configuration", () => {
  it("reports not configured and rejects (no SDK is loaded, no network)", async () => {
    // The test environment has no NEXT_PUBLIC_SUPABASE_* values.
    expect(isAuthConfigured()).toBe(false);
    await expect(getSupabase()).rejects.toBeInstanceOf(AuthUnavailableError);
  });
});
