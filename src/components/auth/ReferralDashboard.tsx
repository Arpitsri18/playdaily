"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase, isAuthConfigured } from "@/lib/supabase";
import { buildShareLink, parseStats, type ReferralStats } from "@/lib/referral-api";
import { btnGhost, btnPrimary } from "@/components/tools/ui";
import { flushPendingPlays } from "@/lib/game-tracking";

type View =
  | { s: "loading" }
  | { s: "unavailable" }
  | { s: "signed-out" }
  | { s: "error"; message: string }
  | { s: "ready"; stats: ReferralStats };

export function ReferralDashboard() {
  const [view, setView] = useState<View>(() => (isAuthConfigured() ? { s: "loading" } : { s: "unavailable" }));
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);
  const [origin, setOrigin] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!isAuthConfigured()) return;
    let cancelled = false;
    (async () => {
      const sb = await getSupabase();
      const { data: s } = await sb.auth.getSession();
      if (cancelled) return;
      if (!s.session) return setView({ s: "signed-out" });
      setOrigin(window.location.origin);
      await flushPendingPlays(); // send any plays that couldn't be sent earlier (one quick attempt, never throws)
      if (cancelled) return;
      // The database decides every number (and releases waiting referrals on open); we only display.
      const { data, error } = await sb.rpc("my_referral_stats");
      if (cancelled) return;
      const stats = error ? null : parseStats(data);
      setView(stats ? { s: "ready", stats } : { s: "error", message: "We couldn't load your referral numbers. Please try again in a moment." });
    })().catch(() => {
      if (!cancelled) setView({ s: "error", message: "We couldn't load your referral numbers. Please try again in a moment." });
    });
    return () => {
      cancelled = true;
    };
  }, [reload]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("fail"); // the link stays visible and selectable
    }
  }

  const box = "rounded-2xl border border-border bg-surface p-5 sm:p-6";

  if (view.s === "loading") return <div className={box}><p className="text-muted" role="status">Loading your referral numbers…</p></div>;
  if (view.s === "unavailable") return <div className={box}><p className="text-muted" role="status">Referrals are not available right now. You can keep playing without an account.</p></div>;
  if (view.s === "signed-out")
    return (
      <div className={box}>
        <p>Sign in to get your personal referral link and see your progress.</p>
        <Link href="/signin" className={`${btnPrimary} mt-4 inline-block`}>Go to sign in</Link>
      </div>
    );
  if (view.s === "error")
    return (
      <div className={box}>
        <p role="alert">{view.message}</p>
        <button type="button" className={`${btnGhost} mt-4`} onClick={() => { setView({ s: "loading" }); setReload((n) => n + 1); }}>Try again</button>
      </div>
    );

  const st = view.stats;
  const link = buildShareLink(origin, st.referralCode);
  const gamesLeft = Math.max(0, st.gamesRequired - st.gamesCompleted);
  const stat = (label: string, value: number | string) => (
    <div className="rounded-xl border border-border bg-surface-2 p-4">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-extrabold">{value}</dd>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className={box}>
        <p className="text-sm text-muted">Playing as</p>
        <p className="font-display text-xl font-extrabold text-brand">{st.displayName}</p>
        <h2 className="mt-5 text-lg font-bold">Your referral link</h2>
        <p className="mt-1 text-sm text-muted">Friends who sign up with this link and finish {st.gamesRequired} different games earn you points, and them a welcome bonus.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input readOnly aria-label="Your referral link" value={link ?? ""} onFocus={(e) => e.currentTarget.select()} className="h-12 w-full min-w-0 rounded-xl border-2 border-border bg-surface px-4 text-sm" />
          <button type="button" disabled={!link} onClick={() => link && copy(link)} className={`${btnPrimary} min-h-12 shrink-0`}>Copy link</button>
        </div>
        <p className="mt-2 text-sm" role="status">{copied === "ok" ? "Copied." : copied === "fail" ? "Couldn't copy automatically. Select the link and copy it." : " "}</p>
        <p className="text-xs text-muted">Your code: {st.referralCode}</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stat("Points", st.points)}
        {stat("Successful", st.successful)}
        {stat("Waiting", st.pending)}
        {stat("Invited", st.invited)}
      </dl>

      <div className={box}>
        <h2 className="text-lg font-bold">Today</h2>
        <p className="mt-1 text-sm text-muted">
          {st.rewardedToday} of {st.dailyCap} referral rewards used today (resets at midnight India time).
          {st.pendingWaitingForDailyLimit > 0 && ` ${st.pendingWaitingForDailyLimit} more ready and will count after the daily limit resets.`}
        </p>
      </div>

      {st.wasReferred && (
        <div className={box}>
          <h2 className="text-lg font-bold">Your welcome bonus</h2>
          {st.rewardReceived ? (
            <p className="mt-1 text-sm text-muted">You received your welcome bonus.</p>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted">Finished {st.gamesCompleted} of {st.gamesRequired} different games{gamesLeft > 0 ? `, ${gamesLeft} to go.` : "."}</p>
              <progress className="mt-3 h-2 w-full" max={st.gamesRequired} value={Math.min(st.gamesCompleted, st.gamesRequired)} aria-label="Games finished" />
            </>
          )}
        </div>
      )}

      <p className="text-sm text-muted">
        <Link href="/leaderboard" className="underline">See the leaderboard</Link> · <Link href="/signin" className="underline">Account</Link>
      </p>
    </div>
  );
}
