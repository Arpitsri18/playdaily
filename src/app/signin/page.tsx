import type { Metadata } from "next";
import { PageContainer } from "@/components/Section";
import { SignInPanel } from "@/components/auth/SignInPanel";

// An account page, not content: keep it out of search results (like /search) and out of the sitemap.
export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in with Google to join the PlayDaily referral programme. Signing in is optional.",
  robots: { index: false, follow: false },
};

export default function SignIn() {
  return (
    <PageContainer narrow>
      <h1 className="font-display text-3xl font-extrabold">Sign in</h1>
      <p className="mt-3 text-muted">
        Signing in is optional. Every game and tool works without an account. Sign in with Google to take part in the referral programme and appear on the
        leaderboard under a generated player name. Your name and email are never shown to other players.
      </p>
      <div className="mt-6">
        <SignInPanel />
      </div>
    </PageContainer>
  );
}
