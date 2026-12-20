import type { Metadata } from "next";
import { PageContainer } from "@/components/Section";
import { ReferralDashboard } from "@/components/auth/ReferralDashboard";

// Personal account page: keep it out of search results and the sitemap.
export const metadata: Metadata = {
  title: "Your referrals",
  description: "Your referral link, points and progress.",
  robots: { index: false, follow: false },
};

export default function Referrals() {
  return (
    <PageContainer narrow>
      <h1 className="font-display text-3xl font-extrabold">Your referrals</h1>
      <p className="mt-3 text-muted">Invite friends, earn points. Points have no cash value.</p>
      <div className="mt-6">
        <ReferralDashboard />
      </div>
    </PageContainer>
  );
}
