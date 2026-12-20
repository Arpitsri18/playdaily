"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js"; // type only: erased at build, the SDK itself is loaded lazily
import { AuthUnavailableError, authConfigProblem, getSupabase, isAuthConfigured } from "@/lib/supabase";
import { claimPendingReferral, type ClaimView } from "@/lib/referral-claim";
import { btnGhost, btnPrimary } from "@/components/tools/ui";

type Phase = "loading" | "unavailable" | "signed-out" | "signed-in";

const MSG_FAILED = "Sign-in didn't complete. Please try again.";
const MSG_DENIED = "Google sign-in was cancelled or isn't allowed for this account. Please try again.";
const MSG_UNAVAILABLE = "Sign-in is not available right now. You can keep playing without an account.";

/** Remove OAuth leftovers (?code=, ?error=...) from the address bar without reloading. */
function cleanUrl() {
  try {
    window.history.replaceState(window.history.state, "", window.location.pathname);
  } catch {
    /* ignore */
  }
}

export function SignInPanel() {
  // isAuthConfigured() is fixed at build time (inlined env), so server and browser agree: no hydration mismatch.
  const [phase, setPhase] = useState<Phase>(() => (isAuthConfigured() ? "loading" : "unavailable"));
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [claim, setClaim] = useState<ClaimView | null>(null);
  const [name, setName] = useState<string | null>(null);
  // Short, non-sensitive code explaining WHY sign-in is unavailable (never the URL or key).
  const [reason, setReason] = useState<string | null>(() => authConfigProblem());

  // 1) Load the SDK, finish a Google round-trip if the URL carries one, then follow the session.
  useEffect(() => {
    if (!isAuthConfigured()) return; // already showing the "unavailable" message
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const query = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const returnedError = query.has("error") || query.has("error_code") || hash.has("error");
    const returnedCode = query.has("code");
    // Do NOT clean the URL before the SDK has started: it reads ?code= itself during start-up.

    getSupabase()
      .then(async (sb) => {
        // getSession() waits for the SDK's start-up, which includes exchanging ?code= for a session.
        const { data } = await sb.auth.getSession();
        if (cancelled) return;
        setSession(data.session);
        setPhase(data.session ? "signed-in" : "signed-out");
        if (returnedError) setNotice(MSG_DENIED);
        else if (returnedCode && !data.session) setNotice(MSG_FAILED);
        if (returnedError || returnedCode) cleanUrl(); // safe now: start-up and the code exchange are finished
        const { data: sub } = sb.auth.onAuthStateChange((_event, next) => {
          // Keep this callback synchronous: awaiting Supabase calls inside it can deadlock.
          if (cancelled) return;
          setSession(next);
          setPhase(next ? "signed-in" : "signed-out");
        });
        unsubscribe = () => sub.subscription.unsubscribe();
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setPhase("unavailable");
        setNotice(MSG_UNAVAILABLE);
        setReason(err instanceof AuthUnavailableError ? err.problem : "load_failed");
        // Name only (e.g. "TypeError"): enough to tell causes apart, nothing sensitive.
        console.warn("[signin] setup failed:", err instanceof Error ? err.name : typeof err);
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  // 2) Once signed in: claim the remembered referral code (once), then read the generated player name.
  const userId = session?.user.id ?? null;
  useEffect(() => {
    if (!userId) return;
    (async () => {
      const sb = await getSupabase();
      // Concurrent calls (strict-mode double effect) share one request; the stored code is cleared after a final answer.
      const result = await claimPendingReferral(sb);
      if (result.attempted) setClaim(result.view);
      const { data } = await sb.from("profiles").select("display_name").eq("id", userId).maybeSingle();
      setName(typeof data?.display_name === "string" ? data.display_name : null);
    })().catch(() => {
      /* the page still works; the stored code is kept for the next sign-in */
    });
  }, [userId]);

  async function signIn() {
    setBusy(true);
    setNotice(null);
    try {
      const sb = await getSupabase();
      const { error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/signin`, queryParams: { prompt: "select_account" } },
      });
      if (error) throw error; // on success the browser is already navigating to Google
    } catch {
      setNotice(MSG_FAILED);
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      const sb = await getSupabase();
      await sb.auth.signOut({ scope: "local" }); // this browser only
    } catch {
      /* fall through: clear what the page shows either way */
    }
    setSession(null);
    setClaim(null);
    setName(null);
    setPhase("signed-out");
    setBusy(false);
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      {phase === "loading" && <p className="text-muted" role="status">Checking your sign-in…</p>}

      {phase === "unavailable" && (
        <p className="text-muted" role="status">
          {notice ?? MSG_UNAVAILABLE}
          {reason && <span className="mt-1 block text-xs">Technical code: {reason}</span>}
        </p>
      )}

      {phase === "signed-out" && (
        <div>
          <button type="button" onClick={signIn} disabled={busy} className={`${btnPrimary} min-h-11`}>
            {busy ? "Opening Google…" : "Continue with Google"}
          </button>
          <p className="mt-3 text-sm text-muted">
            We only ask Google for your basic profile and email address, to create your account. We never post anything on your behalf.
          </p>
        </div>
      )}

      {phase === "signed-in" && (
        <div>
          <p className="font-semibold" role="status">
            You&apos;re signed in{name ? <> as <span className="text-brand">{name}</span></> : ""}.
          </p>
          <p className="mt-1 text-sm text-muted">This generated name is the only thing other players see.</p>
          <p className="mt-3 text-sm">
            <Link href="/referrals" className="underline">Open your referral dashboard</Link> · <Link href="/leaderboard" className="underline">Leaderboard</Link>
          </p>
          <button type="button" onClick={signOut} disabled={busy} className={`${btnGhost} mt-4 min-h-11`}>
            Sign out
          </button>
        </div>
      )}

      {claim && (
        <p
          role="status"
          className={`mt-4 rounded-xl border px-4 py-3 text-sm ${claim.kind === "success" ? "border-brand bg-surface-2" : "border-border bg-surface-2 text-muted"}`}
        >
          {claim.message}
        </p>
      )}

      {notice && phase !== "unavailable" && (
        <p role="alert" className="mt-4 rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm">
          {notice}
        </p>
      )}
    </div>
  );
}
