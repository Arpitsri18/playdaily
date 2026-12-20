import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CardGrid } from "@/components/cards/ItemCard";
import { PageContainer } from "@/components/Section";
import { SearchBar } from "@/components/layout/SearchBar";
import { search } from "@/content/registry";

export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: true }, // keep thin search-result pages out of Google
};

async function Results({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.slice(0, 80) ?? "";
  const results = search(q);

  if (!q.trim()) return <p className="mt-6 text-muted">Type something above to search games, quizzes and tools.</p>;

  return (
    <>
      <p className="mt-6 text-sm text-muted">
        {results.length} result{results.length === 1 ? "" : "s"} for “{q}”
      </p>
      {results.length > 0 ? (
        <div className="mt-4">
          <CardGrid items={results} />
        </div>
      ) : (
        <p className="mt-4">
          Nothing found. Try a broader word like “quiz” or “calculator”, or browse{" "}
          <Link href="/games" className="font-semibold text-brand underline">all games</Link> and{" "}
          <Link href="/tools" className="font-semibold text-brand underline">tools</Link>.
        </p>
      )}
    </>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <PageContainer>
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Search</h1>
      <SearchBar className="mt-4 max-w-md" />
      <Suspense fallback={<p className="mt-6 text-muted">Searching…</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
