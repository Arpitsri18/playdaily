"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

/**
 * Navbar entry to the Google sign-in page (/signin). It only looks for a saved session in
 * localStorage, so the sign-in SDK is never downloaded for ordinary page views. The server (and the
 * first client render) always show "Sign in"; the label becomes "Account" once a saved session is found.
 */
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

function hasSavedSession(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && /^sb-.+-auth-token$/.test(k)) return true;
    }
  } catch {
    /* storage blocked: treat as signed out */
  }
  return false;
}

export function AuthLink() {
  const signedIn = useSyncExternalStore(subscribe, hasSavedSession, () => false);
  const label = signedIn ? "Account" : "Sign in";
  return (
    <Link
      href="/signin"
      aria-label={label}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground transition hover:bg-surface-2 sm:w-auto sm:px-4 sm:text-sm sm:font-semibold"
    >
      {/* Phones: icon only (same size as the theme toggle). From 640px: the text label. */}
      <svg className="h-5 w-5 sm:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}
