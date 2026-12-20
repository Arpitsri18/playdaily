/**
 * Types and defensive parsing for the two read-only RPCs the pages display:
 *   my_referral_stats()  -> the signed-in user's own dashboard numbers
 *   get_leaderboard()    -> public list: rank, generated name, count
 * The database computes every number. This file only checks the shape of what came back, so a
 * surprising reply shows a friendly error instead of "NaN" or a crash. Nothing here writes anything.
 */
import { normalizeRefCode } from "./referral-capture";

export type ReferralStats = {
  referralCode: string;
  displayName: string;
  invited: number;
  successful: number;
  pending: number;
  pendingWaitingForDailyLimit: number;
  rewardedToday: number;
  dailyCap: number;
  points: number;
  gamesCompleted: number;
  gamesRequired: number;
  wasReferred: boolean;
  rewardReceived: boolean;
};

export type LeaderboardRow = { rank: number; displayName: string; successfulReferrals: number };

const num = (v: unknown): number | null => {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v; // bigint columns may arrive as strings
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : null;
};

/** Returns null when the reply isn't the expected object. */
export function parseStats(raw: unknown): ReferralStats | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const code = normalizeRefCode(o.referral_code);
  const ints = {
    invited: num(o.invited), successful: num(o.successful), pending: num(o.pending),
    pendingWaitingForDailyLimit: num(o.pending_waiting_for_daily_limit), rewardedToday: num(o.rewarded_today),
    dailyCap: num(o.daily_cap), points: num(o.points), gamesCompleted: num(o.games_completed), gamesRequired: num(o.games_required),
  };
  if (!code || typeof o.display_name !== "string" || typeof o.was_referred !== "boolean" || typeof o.reward_received !== "boolean") return null;
  if (Object.values(ints).some((v) => v === null)) return null;
  return {
    referralCode: code, displayName: o.display_name, wasReferred: o.was_referred, rewardReceived: o.reward_received,
    ...(ints as { [K in keyof typeof ints]: number }),
  };
}

/** Returns null when the reply isn't an array; silently drops malformed rows. */
export function parseLeaderboard(raw: unknown): LeaderboardRow[] | null {
  if (!Array.isArray(raw)) return null;
  const rows: LeaderboardRow[] = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    const rank = num(o.rank), count = num(o.successful_referrals);
    if (rank === null || count === null || typeof o.display_name !== "string") continue;
    rows.push({ rank, displayName: o.display_name, successfulReferrals: count });
  }
  return rows;
}

/** The link a user shares. `origin` is the site's own origin (window.location.origin). */
export function buildShareLink(origin: string, code: string): string | null {
  const c = normalizeRefCode(code);
  if (!c) return null;
  try {
    const u = new URL("/", origin);
    u.searchParams.set("ref", c);
    return u.toString();
  } catch {
    return null;
  }
}
