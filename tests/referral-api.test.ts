import { describe, expect, it } from "vitest";
import { buildShareLink, parseLeaderboard, parseStats } from "@/lib/referral-api";

const good = {
  referral_code: "ABCD2345", display_name: "Player-7K2Q", invited: 3, successful: 2, pending: 1,
  pending_waiting_for_daily_limit: 0, rewarded_today: 2, daily_cap: 20, points: 200, games_completed: 2,
  games_required: 3, was_referred: false, reward_received: false,
};

describe("parseStats", () => {
  it("maps a valid reply", () => {
    expect(parseStats(good)).toEqual({
      referralCode: "ABCD2345", displayName: "Player-7K2Q", invited: 3, successful: 2, pending: 1, pendingWaitingForDailyLimit: 0,
      rewardedToday: 2, dailyCap: 20, points: 200, gamesCompleted: 2, gamesRequired: 3, wasReferred: false, rewardReceived: false,
    });
  });
  it("accepts numeric strings (bigint) but not junk", () => {
    expect(parseStats({ ...good, points: "150" })?.points).toBe(150);
    for (const bad of ["abc", "", "-1", NaN, -5, null, {}, "1e999"]) expect(parseStats({ ...good, points: bad })).toBeNull();
  });
  it("rejects non-objects, missing fields and wrong types", () => {
    for (const bad of [null, undefined, 5, "x", [], {}]) expect(parseStats(bad)).toBeNull();
    for (const k of Object.keys(good)) {
      const o: Record<string, unknown> = { ...good };
      delete o[k];
      expect(parseStats(o), k).toBeNull();
    }
    expect(parseStats({ ...good, was_referred: "true" })).toBeNull();
    expect(parseStats({ ...good, referral_code: "bad" })).toBeNull();
    expect(parseStats({ ...good, display_name: 5 })).toBeNull();
  });
});

describe("parseLeaderboard", () => {
  it("maps rows and keeps order", () => {
    expect(parseLeaderboard([{ rank: 1, display_name: "Player-A", successful_referrals: 5 }, { rank: "2", display_name: "Player-B", successful_referrals: "3" }])).toEqual([
      { rank: 1, displayName: "Player-A", successfulReferrals: 5 }, { rank: 2, displayName: "Player-B", successfulReferrals: 3 },
    ]);
  });
  it("returns [] for an empty list, null for non-arrays, drops bad rows", () => {
    expect(parseLeaderboard([])).toEqual([]);
    for (const bad of [null, {}, "x", 5]) expect(parseLeaderboard(bad)).toBeNull();
    expect(parseLeaderboard([null, 3, { rank: 1 }, { rank: 1, display_name: 4, successful_referrals: 1 }, { rank: 1, display_name: "ok", successful_referrals: 1 }])).toHaveLength(1);
  });
  it("only exposes the three public fields even if more arrive", () => {
    const r = parseLeaderboard([{ rank: 1, display_name: "P", successful_referrals: 1, email: "a@b.c", id: "x" }]);
    expect(Object.keys(r![0]).sort()).toEqual(["displayName", "rank", "successfulReferrals"]);
  });
});

describe("buildShareLink", () => {
  it("builds origin + ?ref=CODE", () => {
    expect(buildShareLink("https://playdaily.example", "abcd2345")).toBe("https://playdaily.example/?ref=ABCD2345");
    expect(buildShareLink("http://localhost:3000", "ABCD2345")).toBe("http://localhost:3000/?ref=ABCD2345");
  });
  it("refuses bad codes or origins", () => {
    expect(buildShareLink("http://localhost:3000", "bad")).toBeNull();
    expect(buildShareLink("not a url", "ABCD2345")).toBeNull();
  });
});
