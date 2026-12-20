import Link from "next/link";
import { AdSlot } from "@/components/ads/AdSlot";
import { CardGrid, ItemCard } from "@/components/cards/ItemCard";
import { PageContainer, SectionHeading } from "@/components/Section";
import { ITEMS, bySection, gameBySlug, recent } from "@/content/registry";
import { SearchBar } from "@/components/layout/SearchBar";
import { JsonLd } from "@/components/seo/JsonLd";
import type { Metadata } from "next";
import { pageMetadata, websiteSchemas } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  ...pageMetadata({ title: `${SITE.name}: ${SITE.tagline}`, description: SITE.description, path: "/" }),
  title: { absolute: `${SITE.name}: ${SITE.tagline}` }, // homepage uses the full brand title, not "Title | Brand"
};

export default function Home() {
  const featured = gameBySlug("daily-brain-quiz")!;
  const popular = ITEMS.filter((i) => i.kind === "game" && i.popular);
  const trending = ITEMS.filter((i) => i.kind === "game" && i.trending);
  const tools = [...bySection("tools")].sort((a, b) => Number(!!b.popular) - Number(!!a.popular)).slice(0, 6);
  const newest = recent(6);

  return (
    <PageContainer>
      {/* Hero + featured daily challenge */}
      <section className="grid gap-6 lg:grid-cols-5">
        <div className="flex flex-col justify-center lg:col-span-3">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand">New every day</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Play a daily challenge.
            <span className="block bg-gradient-to-r from-brand to-brand-2 bg-clip-text text-transparent">Beat your best.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">
            Quick quizzes, brain games and handy tools. Free, fast and no sign-up required.
          </p>
          <SearchBar className="mt-6 max-w-md" />
        </div>

        <Link
          href={`/games/${featured.slug}`}
          className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br ${featured.gradient} p-6 text-white shadow-lg transition hover:shadow-xl lg:col-span-2`}
        >
          <div>
            <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
              ⭐ Featured daily challenge
            </span>
            <h2 className="mt-4 font-display text-2xl font-bold">{featured.title}</h2>
            <p className="mt-2 text-sm text-white/90">{featured.description}</p>
          </div>
          <div className="mt-6 flex items-end justify-between">
            <span className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-violet-700 transition group-hover:scale-105">
              Play today&apos;s quiz →
            </span>
            <span className="text-6xl" aria-hidden="true">{featured.emoji}</span>
          </div>
        </Link>
      </section>

      <AdSlot id="home-top" size="leaderboard" />

      <section className="mt-6">
        <SectionHeading title="Popular games" href="/games" />
        <CardGrid items={popular} />
      </section>

      <section className="mt-12">
        <SectionHeading title="Trending quizzes" href="/quizzes" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {trending.map((i) => (
            <ItemCard key={i.slug} item={i} />
          ))}
        </div>
      </section>

      <AdSlot id="home-mid" size="rectangle" />

      <section className="mt-6">
        <SectionHeading title="Useful online tools" href="/tools" />
        <CardGrid items={tools} />
      </section>

      <section className="mt-12">
        <SectionHeading title="Recently added" />
        <CardGrid items={newest} />
      </section>

      <AdSlot id="home-bottom" size="leaderboard" />
      <JsonLd data={websiteSchemas()} />
    </PageContainer>
  );
}
