"use client";

import { useEffect, useState } from "react";
import { getSupabase, isAuthConfigured } from "@/lib/supabase";
import { parseLeaderboard, type LeaderboardRow } from "@/lib/referral-api";

type View = { s: "loading" } | { s: "unavailable" } | { s: "error" } | { s: "ready"; rows: LeaderboardRow[] };

export function LeaderboardList() {
  const [view, setView] = useState<View>(() => (isAuthConfigured() ? { s: "loading" } : { s: "unavailable" }));
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!isAuthConfigured()) return;
    let cancelled = false;
    (async () => {
      const sb = await getSupabase(); // public data: works signed out, with only the publishable key
      const { data, error } = await sb.rpc("get_leaderboard");
      if (cancelled) return;
      const rows = error ? null : parseLeaderboard(data);
      setView(rows ? { s: "ready", rows } : { s: "error" });
    })().catch(() => {
      if (!cancelled) setView({ s: "error" });
    });
    return () => {
      cancelled = true;
    };
  }, [reload]);

  const box = "rounded-2xl border border-border bg-surface p-5 sm:p-6";
  if (view.s === "loading") return <div className={box}><p className="text-muted" role="status">Loading the leaderboard…</p></div>;
  if (view.s === "unavailable") return <div className={box}><p className="text-muted" role="status">The leaderboard is not available right now.</p></div>;
  if (view.s === "error")
    return (
      <div className={box}>
        <p role="alert">We couldn&apos;t load the leaderboard. Please try again in a moment.</p>
        <button type="button" className="mt-4 rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold hover:bg-surface-2" onClick={() => { setView({ s: "loading" }); setReload((n) => n + 1); }}>Try again</button>
      </div>
    );
  if (view.rows.length === 0) return <div className={box}><p className="text-muted">No one is on the leaderboard yet. Be the first to invite a friend!</p></div>;

  return (
    <div className={`${box} overflow-x-auto`}>
      <table className="w-full text-left">
        <caption className="sr-only">Top players by successful referrals</caption>
        <thead>
          <tr className="text-xs uppercase tracking-wide text-muted">
            <th scope="col" className="py-2 pr-3">Rank</th>
            <th scope="col" className="py-2 pr-3">Player</th>
            <th scope="col" className="py-2 text-right">Successful referrals</th>
          </tr>
        </thead>
        <tbody>
          {view.rows.map((r) => (
            <tr key={`${r.rank}-${r.displayName}`} className="border-t border-border">
              <td className="py-2 pr-3 font-bold">{r.rank}</td>
              <td className="py-2 pr-3">{r.displayName}</td>
              <td className="py-2 text-right font-semibold">{r.successfulReferrals}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
