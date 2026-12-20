import type { Metadata } from "next";
import { PageContainer } from "@/components/Section";
import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Privacy Policy", description: "How PlayDaily handles your data: optional Google sign-in, referral points, local storage, ads, affiliate links and how to ask us to delete your account.", path: "/privacy" });

export default function Privacy() {
  return (
    <PageContainer narrow>
      <h1 className="font-display text-3xl font-extrabold">Privacy Policy</h1>
      <div className="mt-4 space-y-4 text-muted [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-foreground">
        <p>This policy explains what {SITE.name} collects and why. Last updated: 18 December 2026. It is a starter draft: review it with a qualified professional before relying on it.</p>
        <h2>You do not need an account</h2>
        <p>Every game and tool works without signing in. Text you enter into our tools (for example the word counter) is processed in your browser and is not sent to our servers. If you never sign in, we only handle what is described under &quot;Data stored on your device&quot;, plus advertising, affiliate links, analytics and sharing below.</p>
        <h2>Optional sign-in with Google</h2>
        <p>You can sign in with your Google account to take part in the referral programme. Sign-in is handled by Google and by our authentication and database provider, Supabase. Google shares your email address and basic profile details with us, and we use them only to create and secure your account. We never post anything to your Google account, and we do not sell your data or use it for advertising.</p>
        <p>Your Google account record may also hold other basic details Google provides, such as your name and profile picture. We do not display or use them. Other players never see your name or email address.</p>
        <h2>Account data we store</h2>
        <p>When you sign in we store, in our database:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>your email address and the sign-in record kept by our authentication provider (such as your account ID and sign-in times);</li>
          <li>your referral code and a player name we generate for you (for example &quot;Player-AB12&quot;), which is the only name shown to others;</li>
          <li>if you joined through someone&apos;s link, which account referred you (this is not shown to other players);</li>
          <li>which of our games you have finished (not your scores or answers);</li>
          <li>a record of the referral points you earned, with dates.</li>
        </ul>
        <h2>Referral codes and points</h2>
        <p>Every account gets a personal referral code. If someone joins through your link and finishes the required games, you and they can both receive points, within the limits we set. Points are only a fun score: they have no cash value and cannot be exchanged for money. Points are calculated on our servers, not in your browser, and we may adjust or remove points that were obtained by misuse.</p>
        <p>The public leaderboard shows only generated player names and the number of successful referrals.</p>
        <h2>Data stored on your device</h2>
        <p>We use your browser&apos;s local storage to remember your theme (light or dark), your best scores and your daily game progress. You can clear this at any time in your browser settings.</p>
        <p>If you use the referral features, local storage also holds your sign-in session, a referral code from a link you opened (kept for up to 30 days, or until it is used), and a short list of finished games that have not yet been sent to our servers. Signing out ends the session on that browser, and clearing your browser data removes everything stored there.</p>
        <p>This storage is needed for the features you ask for, so we do not use a cookie banner for it. Advertising partners are covered separately below.</p>
        <h2>Advertising and cookies</h2>
        <p>We plan to show ads provided by third-party networks. These partners may use cookies or similar technologies to show relevant ads and measure performance. Where required, we will ask for your consent before personalised ads are shown.</p>
        <h2>Affiliate links</h2>
        <p>Some links may be affiliate links. If you buy through them we may earn a commission at no extra cost to you. Sponsored content will be clearly labelled.</p>
        <h2>Analytics</h2>
        <p>We may use privacy-respecting analytics to understand which pages are popular. No analytics are active unless stated here.</p>
        <h2>Sharing</h2>
        <p>Share buttons open the social network or messaging app you choose. Those services have their own privacy policies.</p>
        <h2>Who processes your account data</h2>
        <p>Account data is processed by Google (sign-in) and Supabase (authentication and database hosting) on our behalf. They have their own privacy policies. We keep your account data for as long as your account exists.</p>
        <h2>Deleting your account</h2>
        <p>You can ask us to delete your account at any time. Email {SITE.contactEmail} from the address you signed in with and ask for deletion. We aim to complete it within 30 days. Deleting your account removes your email and sign-in record, your referral code, player name, game history and your own points records. Your player name disappears from the leaderboard.</p>
        <p>Points that other players earned through you stay with them, but are no longer linked to your account. If you referred other players, they keep their own accounts and any bonus they already received.</p>
        <h2>Contact</h2>
        <p>Questions about privacy? Email {SITE.contactEmail}.</p>
      </div>
    </PageContainer>
  );
}
