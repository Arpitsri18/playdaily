import { clearPendingRef, readPendingRef } from "./referral-capture";

/**
 * Claims the remembered referral code after sign-in.
 *
 * The browser only *asks*: public.claim_referral() decides everything (code valid, account new enough,
 * no self-referral, no swaps) and no points are ever calculated here. This file only decides what to do
 * with the locally stored code afterwards:
 *   - a FINAL answer from the server (used, or can never be used) clears it so it isn't retried forever;
 *   - a TEMPORARY problem (network error, profile not created yet, unknown reply) keeps it for next time.
 */

export type ClaimView = {
  kind: "success" | "info" | "retry";
  message: string;
  /** true = the server gave a final answer, forget the stored code */
  clear: boolean;
};

const RETRY: ClaimView = {
  kind: "retry",
  message: "We couldn't apply your referral link just yet. We'll try again the next time you sign in.",
  clear: false,
};

const VIEWS: Record<string, ClaimView> = {
  claimed: { kind: "success", message: "Referral applied. Finish the required games to complete it and earn your welcome bonus.", clear: true },
  already_referred: { kind: "info", message: "This account already has a referral, so the link wasn't used.", clear: true },
  invalid_code: { kind: "info", message: "That referral link isn't valid, so it wasn't used.", clear: true },
  own_code: { kind: "info", message: "That's your own referral link, so it wasn't used.", clear: true },
  account_too_old: { kind: "info", message: "Referral links only work for brand-new accounts, so it wasn't used.", clear: true },
  referrer_not_eligible: { kind: "info", message: "That referral link can't be used with this account.", clear: true },
  // no_profile: the profile row isn't there (yet). Not final, so it falls through to RETRY below.
};

/** Turns the text returned by claim_referral() into what the page shows and whether to forget the code. */
export function describeClaim(status: unknown): ClaimView {
  if (typeof status === "string" && Object.prototype.hasOwnProperty.call(VIEWS, status)) return VIEWS[status];
  return RETRY; // no_profile, null, a new status we don't know, anything unexpected
}

/** The one method of the Supabase client we use, so tests can pass a fake. */
export type RpcClient = {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: unknown }>;
};

export type ClaimResult = { attempted: false } | { attempted: true; view: ClaimView };

type Deps = { read: () => string | null; clear: () => void };
const REAL: Deps = { read: () => readPendingRef(), clear: clearPendingRef };

let inflight: Promise<ClaimResult> | null = null;

/**
 * Claims the stored code, if any. Concurrent calls (React strict-mode double effects) share one request
 * and one result. Never throws.
 */
export function claimPendingReferral(client: RpcClient, deps: Deps = REAL): Promise<ClaimResult> {
  if (inflight) return inflight;
  const code = deps.read();
  if (!code) return Promise.resolve({ attempted: false });

  const run = (async (): Promise<ClaimResult> => {
    try {
      const { data, error } = await client.rpc("claim_referral", { p_code: code });
      if (error) return { attempted: true, view: RETRY };
      const view = describeClaim(data);
      if (view.clear) deps.clear();
      return { attempted: true, view };
    } catch {
      return { attempted: true, view: RETRY };
    } finally {
      inflight = null;
    }
  })();
  inflight = run;
  return run;
}
