import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/Section";
import { SearchBar } from "@/components/layout/SearchBar";
import { ITEMS, hrefFor } from "@/content/registry";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: true } };

export default function NotFound() {
  const picks = ITEMS.filter((i) => i.popular).slice(0, 6);
  return (
    <PageContainer narrow>
      <p className="text-sm font-semibold uppercase tracking-wider text-brand">Error 404</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">We couldn&apos;t find that page</h1>
      <p className="mt-3 text-muted">The link may be old or mistyped. Try searching, or jump to something popular:</p>
      <SearchBar className="mt-5 max-w-md" />
      <h2 className="mt-8 font-display text-lg font-bold">Popular right now</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {picks.map((i) => (
          <li key={`${i.kind}-${i.slug}`}>
            <Link href={hrefFor(i)} className="flex min-h-12 items-center gap-3 rounded-xl border border-border bg-surface px-4 py-2 font-medium hover:bg-surface-2">
              <span aria-hidden="true">{i.emoji}</span> {i.title}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm">
        <Link href="/" className="font-semibold text-brand hover:underline">← Back to the homepage</Link>
      </p>
    </PageContainer>
  );
}
