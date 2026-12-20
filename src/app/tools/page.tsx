import type { Metadata } from "next";
import { AdSlot } from "@/components/ads/AdSlot";
import { CardGrid } from "@/components/cards/ItemCard";
import { PageContainer } from "@/components/Section";
import { bySection } from "@/content/registry";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Free Online Tools & Calculators",
  description: "Free online tools: QR code generator, password generator, unit converter, BMI, GST, discount and percentage calculators, typing test and more. No sign-up.",
  path: "/tools",
});

export default function ToolsPage() {
  return (
    <PageContainer>
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Online Tools</h1>
      <p className="mt-2 max-w-2xl text-muted">Handy calculators and utilities. Everything runs in your browser, so nothing you enter is uploaded.</p>
      <h2 className="sr-only">All online tools</h2>
      <div className="mt-6">
        <CardGrid items={bySection("tools")} />
      </div>
      <AdSlot id="tools-list" size="leaderboard" />
      <p className="text-sm text-muted">Missing a tool you need? Tell us on the contact page and we may build it next.</p>
    </PageContainer>
  );
}
