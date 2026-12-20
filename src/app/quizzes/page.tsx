import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/ads/AdSlot";
import { CardGrid } from "@/components/cards/ItemCard";
import { PageContainer } from "@/components/Section";
import { bySection } from "@/content/registry";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Entertainment Quizzes & Pop-Culture Games",
  description: "Test your pop-culture knowledge with movie puzzles and entertainment challenges. Free to play, a new puzzle every day and no sign-up needed.",
  path: "/quizzes",
});

export default function QuizzesPage() {
  return (
    <PageContainer>
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Entertainment</h1>
      <p className="mt-2 max-w-2xl text-muted">Test your pop-culture knowledge with movie, anime and trending challenges.</p>
      <h2 className="sr-only">Entertainment challenges</h2>
      <div className="mt-6">
        <CardGrid items={bySection("entertainment")} />
      </div>
      <section className="mt-10 max-w-3xl">
        <h2 className="font-display text-xl font-bold">How entertainment challenges work</h2>
        <div className="mt-2 space-y-3 text-muted">
          <p>These challenges are built around films, anime, sport and internet culture. Each one is short enough to finish on a coffee break, works without an account, and gives you a result you can share with friends without spoiling the answers.</p>
          <p>Right now you can play our daily emoji movie puzzle, where you decode a string of emoji into a film title in six guesses. Every question and clue is written for this site rather than copied from elsewhere. Anime, sports and personality quizzes are planned next, and we add new challenges regularly.</p>
          <p>Prefer something that tests recall instead? Try the <Link href="/games" className="font-semibold text-brand hover:underline">daily games</Link>, or browse our <Link href="/tools" className="font-semibold text-brand hover:underline">free online tools</Link>.</p>
        </div>
      </section>
      <AdSlot id="quizzes-list" size="leaderboard" />
    </PageContainer>
  );
}
