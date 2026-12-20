import type { Metadata } from "next";
import { PageContainer } from "@/components/Section";
import { LeaderboardList } from "@/components/auth/LeaderboardList";

// Live data loaded in the browser; the page shell stays static. Not indexed (thin, constantly changing content).
export const metadata: Metadata = {
  title: "Referral leaderboard",
  description: "See the top 20 PlayDaily players ranked by successful referrals. Only generated player names are shown, never real names or emails.",
  robots: { index: false, follow: false },
};

export default function Leaderboard() {
  return (
    <PageContainer narrow>
      <h1 className="font-display text-3xl font-extrabold">Referral leaderboard</h1>
      <p className="mt-3 text-muted">The top 20 players by successful referrals. Only generated player names are shown, never real names or emails.</p>
      <div className="mt-6">
        <LeaderboardList />
      </div>
    </PageContainer>
  );
}
