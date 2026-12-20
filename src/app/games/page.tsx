import type { Metadata } from "next";
import { AdSlot } from "@/components/ads/AdSlot";
import { CardGrid } from "@/components/cards/ItemCard";
import { PageContainer } from "@/components/Section";
import { bySection } from "@/content/registry";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Daily Games: Quizzes, Puzzles & Memory Games",
  description: "Play free daily quizzes, emoji movie puzzles and memory games. A new challenge every day, no sign-up needed, works on phones and desktops.",
  path: "/games",
});

export default function GamesPage() {
  return (
    <PageContainer>
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Daily Games</h1>
      <p className="mt-2 max-w-2xl text-muted">Fresh challenges every day. No account needed: just play.</p>
      <h2 className="sr-only">All daily games</h2>
      <div className="mt-6">
        <CardGrid items={bySection("daily")} />
      </div>
      <AdSlot id="games-list" size="leaderboard" />
      <p className="text-sm text-muted">More games are on the way, so check back daily.</p>
    </PageContainer>
  );
}
