import { describe, expect, it, vi } from "vitest";
import { classifyPlayError, isGameSlug, processPlays, type GameSlug, type PlayClient, type PlayStore } from "@/lib/game-tracking";

function makeStore(pending: GameSlug[] = [], sent: GameSlug[] = []) {
  let p = [...pending];
  const s = [...sent];
  const store: PlayStore = {
    readPending: () => [...p],
    writePending: (_u, g) => void (p = [...g]),
    readSent: () => [...s],
    addSent: (_u, g) => void (s.includes(g) || s.push(g)),
  };
  return { store, pending: () => p, sent: () => s };
}
type Reply = { data: unknown; error: unknown };
const ok = (): Reply => ({ data: { games_completed: 1, qualified: false }, error: null });
const err = (code?: string): Reply => ({ data: null, error: { message: "x", code } });

function client(replies: Array<Reply | "throw">) {
  const calls: Array<{ fn: string; args: Record<string, unknown> }> = [];
  let i = 0;
  const c: PlayClient = {
    rpc: (fn, args) => {
      calls.push({ fn, args });
      const r = replies[Math.min(i++, replies.length - 1)];
      return r === "throw" ? Promise.reject(new Error("network down")) : Promise.resolve(r);
    },
  };
  return { c, calls };
}
const run = (c: PlayClient, st: PlayStore, delays?: readonly number[]) => {
  const sleep = vi.fn(async (ms: number) => void ms);
  return processPlays({ client: c, uid: "u1", store: st, sleep, delays }).then((left) => ({ left, sleep }));
};

describe("classifyPlayError", () => {
  it("drops only not-authenticated and invalid-game; everything else retries", () => {
    expect(classifyPlayError({ code: "28000" })).toBe("drop");
    expect(classifyPlayError({ code: "22023" })).toBe("drop");
    for (const e of [{ code: "P0002" }, { code: "PGRST301" }, { code: "500" }, { message: "x" }, null, undefined, "boom", 5]) expect(classifyPlayError(e)).toBe("retry");
  });
});

describe("isGameSlug", () => {
  it("accepts exactly the three games", () => {
    for (const g of ["daily-brain-quiz", "guess-the-movie", "memory-match"]) expect(isGameSlug(g)).toBe(true);
    for (const g of ["", "other", null, 1, "Memory-Match"]) expect(isGameSlug(g)).toBe(false);
  });
});

describe("processPlays", () => {
  it("sends one record_play per pending game with only the slug, then clears and marks sent", async () => {
    const t = makeStore(["memory-match", "daily-brain-quiz"]);
    const { c, calls } = client([ok()]);
    const { left } = await run(c, t.store);
    expect(calls.every((x) => x.fn === "record_play" && Object.keys(x.args).join() === "p_game")).toBe(true);
    expect(calls.map((x) => x.args.p_game).sort()).toEqual(["daily-brain-quiz", "memory-match"]);
    expect(left).toEqual([]);
    expect(t.sent().sort()).toEqual(["daily-brain-quiz", "memory-match"]);
  });

  it("does nothing when nothing is pending", async () => {
    const { c, calls } = client([ok()]);
    expect((await run(c, makeStore().store)).left).toEqual([]);
    expect(calls).toHaveLength(0);
  });

  it("retries temporary failures with the configured back-off, then succeeds", async () => {
    const t = makeStore(["memory-match"]);
    const { c, calls } = client([err("P0002"), "throw", ok()]);
    const { left, sleep } = await run(c, t.store);
    expect(calls).toHaveLength(3);
    expect(sleep.mock.calls.map((a) => a[0])).toEqual([3000, 10000]);
    expect(left).toEqual([]);
    expect(t.sent()).toEqual(["memory-match"]);
  });

  it("keeps the play pending (not sent) when every attempt fails", async () => {
    const t = makeStore(["memory-match"]);
    const { c, calls } = client([err("500")]);
    const { left } = await run(c, t.store);
    expect(calls).toHaveLength(3);
    expect(left).toEqual(["memory-match"]);
    expect(t.sent()).toEqual([]);
  });

  it("a failing game does not block the next one", async () => {
    const t = makeStore(["daily-brain-quiz", "memory-match"]);
    const replies: Reply[] = [err("500"), err("500"), err("500"), ok()]; // first game (insertion order) fails 3x
    const { c } = client(replies);
    const { left } = await run(c, t.store);
    expect(left).toEqual(["daily-brain-quiz"]);
    expect(t.sent()).toEqual(["memory-match"]);
  });

  it("drops (no retry, not marked sent) on a final server answer", async () => {
    for (const code of ["28000", "22023"]) {
      const t = makeStore(["memory-match"]);
      const { c, calls } = client([err(code)]);
      const { left } = await run(c, t.store);
      expect(calls).toHaveLength(1);
      expect(left).toEqual([]);
      expect(t.sent()).toEqual([]);
    }
  });

  it("a one-attempt run (dashboard flush) never waits", async () => {
    const t = makeStore(["memory-match"]);
    const { c, calls } = client([err("500")]);
    const { left, sleep } = await run(c, t.store, [0]);
    expect(calls).toHaveLength(1);
    expect(sleep).not.toHaveBeenCalled();
    expect(left).toEqual(["memory-match"]);
  });

  it("never throws, even if the client throws synchronously-rejected promises", async () => {
    const t = makeStore(["memory-match"]);
    const { c } = client(["throw"]);
    await expect(run(c, t.store)).resolves.toBeTruthy();
  });
});
