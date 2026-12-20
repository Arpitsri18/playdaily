import type { Metadata } from "next";
import { PageContainer } from "@/components/Section";
import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Terms of Use", description: "The terms for using PlayDaily: acceptable use, content accuracy, intellectual property, advertising and links to third-party sites.", path: "/terms" });

export default function Terms() {
  return (
    <PageContainer narrow>
      <h1 className="font-display text-3xl font-extrabold">Terms of Use</h1>
      <div className="mt-4 space-y-4 text-muted [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-foreground">
        <p>By using {SITE.name} you agree to these terms. This is a starter draft: review it with a qualified professional before relying on it.</p>
        <h2>Use of the site</h2>
        <p>The site is provided for personal, non-commercial entertainment and general utility. Please do not attempt to disrupt the site or scrape it at a rate that harms other visitors.</p>
        <h2>Content</h2>
        <p>Games, questions and tools are provided as-is. We work to keep them accurate but make no guarantee, so please double-check important calculations before relying on them.</p>
        <h2>Intellectual property</h2>
        <p>The site design, questions and code are owned by {SITE.name} unless stated otherwise. Movie, brand and other names mentioned belong to their respective owners and are used only to identify them.</p>
        <h2>Advertising and links</h2>
        <p>The site contains advertising and may link to third-party sites. We are not responsible for the content of third-party sites.</p>
        <h2>Accounts and points</h2>
        <p>Signing in with Google is optional, and every game and tool works without an account. If you create an account, please keep it to one per person and do not share or sell it. Referral points are only a fun score: they have no cash value and cannot be exchanged for money or prizes. We may remove points that were obtained by misuse, such as fake accounts, automated activity or claiming games you did not play, and we may close accounts that abuse the referral programme. We may change or end the referral programme and its rules at any time. See our Privacy Policy for how account data is handled and how to ask for deletion.</p>
        <h2>Changes</h2>
        <p>We may update these terms from time to time. Continued use means you accept the updated terms.</p>
      </div>
    </PageContainer>
  );
}
