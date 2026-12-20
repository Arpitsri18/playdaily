"use client";

import Link from "next/link";
import { useState } from "react";
import { SITE } from "@/lib/site";
import { AuthLink } from "./AuthLink";
import { ThemeToggle } from "./ThemeToggle";
import { SearchBar } from "./SearchBar";

const LINKS = [
  { href: "/games", label: "Daily Games" },
  { href: "/quizzes", label: "Entertainment" },
  { href: "/tools", label: "Online Tools" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-display text-lg font-bold tracking-tight" onClick={() => setOpen(false)}>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-brand-2 text-sm text-white" aria-hidden="true">
            P
          </span>
          {SITE.name}
        </Link>

        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface-2 hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </nav>

        <SearchBar className="ml-auto hidden w-full max-w-xs md:block" />

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <AuthLink />
          <ThemeToggle />
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-border bg-background px-4 pb-4 pt-3 md:hidden">
          <SearchBar className="mb-3" />
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-base font-medium hover:bg-surface-2">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
