import { describe, expect, it, vi } from "vitest";
import { claimPendingReferral, describeClaim, type RpcClient } from "@/lib/referral-claim";

const FINAL = ["claimed", "already_referred", "invalid_code", "own_code", "account_too_old", "referrer_not_eligible"];

function setup(code: string | null, reply: () => Promise<{ data: unknown; error: unknown }>) {
  const calls: Array<{ fn: string; args: Record<string, unknown> }> = [];
  const client: RpcClient = {
    rpc: (fn, args) => {
      calls.push({ fn, args });
      return reply();
    },
  };
  const clear = vi.fn();
  const deps = { read: () => code, clear };
  return { client, deps, calls, clear };
}
const ok = (data: unknown) => () => Promise.resolve({ data, error: null });

describe("describeClaim", () => {
  it("treats every final server answer as clear-the-code", () => {
    for (const s of FINAL) expect(describeClaim(s).clear).toBe(true);
  });

  it("only 'claimed' is a success", () => {
    expect(describeClaim("claimed").kind).toBe("success");
    for (const s of FINAL.filter((x) => x !== "claimed")) expect(describeClaim(s).kind).toBe("info");
  });

  it("keeps the code for no_profile and anything unknown", () => {
    for (const s of ["no_profile", "", "CLAIMED", "something_new", null, undefined, 5, {}, ["claimed"], "__proto__", "constructor", "toString"]) {
      const v = describeClaim(s);
      expect(v.clear).toBe(false);
      expect(v.kind).toBe("retry");
    }
  });

  it("every message is non-empty, plain text, with no raw status or internals", () => {
    for (const s of [...FINAL, "no_profile"]) {
      const m = describeClaim(s).message;
      expect(m.length).toBeGreaterThan(10);
      expect(m).not.toMatch(/_|rpc|sql|supabase|jwt|error/i);
    }
  });
});

describe("claimPendingReferral", () => {
  it("does nothing (no request) when there is no stored code", async () => {
    const t = setup(null, ok("claimed"));
    expect(await claimPendingReferral(t.client, t.deps)).toEqual({ attempted: false });
    expect(t.calls).toHaveLength(0);
    expect(t.clear).not.toHaveBeenCalled();
  });

  it("sends exactly one claim_referral call with only the code, and clears on success", async () => {
    const t = setup("ABCD2345", ok("claimed"));
    const r = await claimPendingReferral(t.client, t.deps);
    expect(t.calls).toEqual([{ fn: "claim_referral", args: { p_code: "ABCD2345" } }]);
    expect(r).toMatchObject({ attempted: true, view: { kind: "success", clear: true } });
    expect(t.clear).toHaveBeenCalledTimes(1);
  });

  it("clears on each final answer", async () => {
    for (const s of FINAL) {
      const t = setup("ABCD2345", ok(s));
      await claimPendingReferral(t.client, t.deps);
      expect(t.clear, s).toHaveBeenCalledTimes(1);
    }
  });

  it("keeps the code on no_profile, unknown replies, rpc errors and thrown errors", async () => {
    const replies: Array<() => Promise<{ data: unknown; error: unknown }>> = [
      ok("no_profile"),
      ok("brand_new_status"),
      ok(null),
      () => Promise.resolve({ data: null, error: { message: "JWT expired" } }),
      () => Promise.resolve({ data: "claimed", error: { message: "boom" } }), // an error wins over data
      () => Promise.reject(new Error("network down")),
    ];
    for (const reply of replies) {
      const t = setup("ABCD2345", reply);
      const r = await claimPendingReferral(t.client, t.deps);
      expect(r).toMatchObject({ attempted: true, view: { kind: "retry", clear: false } });
      expect(t.clear).not.toHaveBeenCalled();
    }
  });

  it("concurrent calls share one request and one result (strict-mode double effect)", async () => {
    let resolve!: (v: { data: unknown; error: unknown }) => void;
    const t = setup("ABCD2345", () => new Promise((r) => (resolve = r)));
    const a = claimPendingReferral(t.client, t.deps);
    const b = claimPendingReferral(t.client, t.deps);
    resolve({ data: "claimed", error: null });
    const [ra, rb] = await Promise.all([a, b]);
    expect(t.calls).toHaveLength(1);
    expect(ra).toBe(rb);
    expect(t.clear).toHaveBeenCalledTimes(1);
  });

  it("a later call after completion can run again (not stuck in-flight), e.g. after a retryable result", async () => {
    const t = setup("ABCD2345", ok("no_profile"));
    await claimPendingReferral(t.client, t.deps);
    await claimPendingReferral(t.client, t.deps);
    expect(t.calls).toHaveLength(2);
  });
});
