import Link from "next/link";
import { ITEMS, hrefFor } from "@/content/registry";
import { SITE } from "@/lib/site";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-display text-lg font-bold">{SITE.name}</p>
          <p className="mt-2 max-w-sm text-sm text-muted">{SITE.description}</p>
        </div>
        <div>
          <p className="text-sm font-semibold">Explore</p>
          <ul className="mt-3 space-y-0 text-sm text-muted">
            <li><Link className="inline-block py-2 hover:text-foreground" href="/games">Daily Games</Link></li>
            <li><Link className="inline-block py-2 hover:text-foreground" href="/quizzes">Entertainment</Link></li>
            <li><Link className="inline-block py-2 hover:text-foreground" href="/tools">Online Tools</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">Popular tools</p>
          <ul className="mt-3 space-y-0 text-sm text-muted">
            {ITEMS.filter((i) => i.kind === "tool" && i.popular).slice(0, 5).map((i) => (
              <li key={i.slug}><Link className="inline-block py-2 hover:text-foreground" href={hrefFor(i)}>{i.title}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">Company</p>
          <ul className="mt-3 space-y-0 text-sm text-muted">
            <li><Link className="inline-block py-2 hover:text-foreground" href="/about">About</Link></li>
            <li><Link className="inline-block py-2 hover:text-foreground" href="/contact">Contact</Link></li>
            <li><Link className="inline-block py-2 hover:text-foreground" href="/privacy">Privacy Policy</Link></li>
            <li><Link className="inline-block py-2 hover:text-foreground" href="/terms">Terms</Link></li>
            <li><Link className="inline-block py-2 hover:text-foreground" href="/leaderboard">Leaderboard</Link></li>
            <li><Link className="inline-block py-2 hover:text-foreground" href="/signin">Sign in</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted">
        © {SITE.name}. All rights reserved.
      </div>
    </footer>
  );
}
