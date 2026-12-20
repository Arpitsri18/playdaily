import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { AdSlot } from "@/components/ads/AdSlot";
import { ItemCard } from "@/components/cards/ItemCard";
import { DailyQuiz } from "@/components/games/DailyQuiz";
import { GuessMovie } from "@/components/games/GuessMovie";
import { MemoryMatch } from "@/components/games/MemoryMatch";
import { PageContainer } from "@/components/Section";
import { JsonLd } from "@/components/seo/JsonLd";
import { ITEMS, gameBySlug } from "@/content/registry";
import { GAME_CONTENT } from "@/content/game-pages";
import { breadcrumbSchema, faqSchema, pageMetadata, webAppSchema } from "@/lib/seo";

const GAMES: Record<string, { Component: ComponentType; howTo: string[] }> = {
  "daily-brain-quiz": {
    Component: DailyQuiz,
    howTo: [
      "You get five general-knowledge questions, the same for everyone today.",
      "Tap an answer to lock it in. You'll see straight away if you were right.",
      "Finish all five, then share your coloured score grid with friends.",
    ],
  },
  "memory-match": {
    Component: MemoryMatch,
    howTo: [
      "Pick a difficulty: easy, medium or hard.",
      "Tap two cards to flip them. If the symbols match, they stay face up.",
      "Clear the board in as few moves as possible to beat your personal best.",
    ],
  },
  "guess-the-movie": {
    Component: GuessMovie,
    howTo: [
      "Study the emoji clue and type the title of the movie it describes.",
      "You have six guesses. Hints unlock as you miss.",
      "A new puzzle appears every day. Share your result without spoilers.",
    ],
  },
};

// Unknown slugs return a real HTTP 404 (good for SEO).
export const dynamicParams = false;

export function generateStaticParams() {
  return ITEMS.filter((i) => i.kind === "game").map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/games/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const game = gameBySlug(slug);
  if (!game) return {};
  const content = GAME_CONTENT[slug];
  return pageMetadata({ title: content?.seoTitle ?? game.title, description: content?.seoDescription ?? game.description, path: `/games/${slug}`, ownImage: true });
}

export default async function GamePage({ params }: PageProps<"/games/[slug]">) {
  const { slug } = await params;
  const game = gameBySlug(slug);
  const config = GAMES[slug];
  if (!game || !config) notFound();
  const { Component, howTo } = config;
  const content = GAME_CONTENT[slug];
  const path = `/games/${slug}`;
  const more = ITEMS.filter((i) => i.kind === "game" && i.slug !== slug);
  const schemas = [
    breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Daily Games", path: "/games" }, { name: game.title, path }]),
    webAppSchema({ name: game.title, description: content?.seoDescription ?? game.description, path, category: "GameApplication" }),
    ...(content ? [faqSchema(content.faq)] : []),
  ];

  return (
    <PageContainer>
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <Link href="/" className="hover:text-foreground">Home</Link> / <Link href="/games" className="hover:text-foreground">Daily Games</Link> / <span className="text-foreground">{game.title}</span>
      </nav>
      <h1 className="font-display text-3xl font-extrabold tracking-tight">
        {game.emoji} {game.title}
      </h1>
      <p className="mt-2 max-w-2xl text-muted">{game.description}</p>

      <AdSlot id={`game-${slug}-top`} size="leaderboard" className="!my-4" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 break-words">
          <section aria-label="Game" className="rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-8">
            <Component />
          </section>
          {content && (
            <section className="mt-8">
              <h2 className="font-display text-xl font-bold">About this game</h2>
              <div className="mt-2 space-y-3 text-muted">{content.about.map((p) => <p key={p}>{p}</p>)}</div>
            </section>
          )}
          <section className="mt-8">
            <h2 className="font-display text-xl font-bold">How to play</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted">
              {howTo.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ol>
          </section>
          {content && (
            <>
              <section className="mt-8">
                <h2 className="font-display text-xl font-bold">Tips</h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-muted">{content.tips.map((t) => <li key={t}>{t}</li>)}</ul>
              </section>
              <section className="mt-8">
                <h2 className="font-display text-xl font-bold">Frequently asked questions</h2>
                <div className="mt-3 divide-y divide-border rounded-2xl border border-border bg-surface">
                  {content.faq.map((f) => (
                    <details key={f.q} className="group px-5 py-4">
                      <summary className="cursor-pointer list-none font-semibold marker:content-none">
                        <span className="mr-2 text-brand group-open:hidden" aria-hidden="true">＋</span>
                        <span className="mr-2 hidden text-brand group-open:inline" aria-hidden="true">－</span>
                        {f.q}
                      </summary>
                      <p className="mt-2 text-muted">{f.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
        <aside className="hidden lg:block">
          <AdSlot id={`game-${slug}-sidebar`} size="rectangle" className="!my-0" />
        </aside>
      </div>

      <section className="mt-12">
        <h2 className="mb-4 font-display text-xl font-bold">More games</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {more.map((g) => (
            <ItemCard key={g.slug} item={g} />
          ))}
        </div>
      </section>
      <AdSlot id={`game-${slug}-bottom`} size="leaderboard" />
      <JsonLd data={schemas} />
    </PageContainer>
  );
}
