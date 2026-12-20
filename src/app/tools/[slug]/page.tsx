import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { AdSlot } from "@/components/ads/AdSlot";
import { ItemCard } from "@/components/cards/ItemCard";
import { AgeCalculator } from "@/components/tools/AgeCalculator";
import { BmiCalculator } from "@/components/tools/BmiCalculator";
import { CaseConverter } from "@/components/tools/CaseConverter";
import { DiscountCalculator } from "@/components/tools/DiscountCalculator";
import { GstCalculator } from "@/components/tools/GstCalculator";
import { PasswordGenerator } from "@/components/tools/PasswordGenerator";
import { PercentageCalculator } from "@/components/tools/PercentageCalculator";
import { QrCodeGenerator } from "@/components/tools/QrCodeGenerator";
import { TypingSpeedTest } from "@/components/tools/TypingSpeedTest";
import { UnitConverter } from "@/components/tools/UnitConverter";
import { WordCounter } from "@/components/tools/WordCounter";
import { PageContainer } from "@/components/Section";
import { ITEMS, toolBySlug } from "@/content/registry";
import { RELATED, TOOL_CONTENT } from "@/content/tool-pages";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbSchema, faqSchema, pageMetadata, webAppSchema } from "@/lib/seo";

const TOOLS: Record<string, { Component: ComponentType; about: string }> = {
  "age-calculator": { Component: AgeCalculator, about: "Enter your date of birth to see your exact age in years, months and days, how many days you have been alive and how long until your next birthday. Calculations use your device's current date and nothing is uploaded." },
  "percentage-calculator": { Component: PercentageCalculator, about: "Three calculators in one: find a percentage of a number, work out what percent one number is of another, or measure the percentage change between two values, handy for discounts, grades and price changes." },
  "word-counter": { Component: WordCounter, about: "Paste or type text to count words, characters, sentences and paragraphs instantly. Reading time assumes about 238 words per minute. Your text stays in your browser." },
  // Tools below get their copy (about / how-to / examples / FAQ) from src/content/tool-pages.ts
  "qr-code-generator": { Component: QrCodeGenerator, about: "" },
  "password-generator": { Component: PasswordGenerator, about: "" },
  "unit-converter": { Component: UnitConverter, about: "" },
  "bmi-calculator": { Component: BmiCalculator, about: "" },
  "discount-calculator": { Component: DiscountCalculator, about: "" },
  "gst-calculator": { Component: GstCalculator, about: "" },
  "typing-speed-test": { Component: TypingSpeedTest, about: "" },
  "case-converter": { Component: CaseConverter, about: "" },
};

// Unknown slugs return a real HTTP 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return ITEMS.filter((i) => i.kind === "tool").map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tools/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tool = toolBySlug(slug);
  if (!tool) return {};
  const content = TOOL_CONTENT[slug];
  return pageMetadata({ title: content?.seoTitle ?? tool.title, description: content?.seoDescription ?? tool.description, path: `/tools/${slug}`, ownImage: true });
}

export default async function ToolPage({ params }: PageProps<"/tools/[slug]">) {
  const { slug } = await params;
  const tool = toolBySlug(slug);
  const config = TOOLS[slug];
  if (!tool || !config) notFound();
  const { Component } = config;
  const content = TOOL_CONTENT[slug];
  const about = content?.about ?? [config.about];

  // Related tools: same category first, then the rest, max 6 (keeps the page focused as the catalogue grows)
  const more = ITEMS.filter((i) => i.kind === "tool" && i.slug !== slug)
    .sort((a, b) => Number(b.category === tool.category) - Number(a.category === tool.category))
    .slice(0, 6);

  const path = `/tools/${slug}`;
  const related = (RELATED[slug] ?? []).flatMap((r) => { const t = toolBySlug(r.slug); return t ? [{ ...r, title: t.title }] : []; });
  const category = slug === "bmi-calculator" ? "HealthApplication" : slug === "gst-calculator" || slug === "discount-calculator" ? "FinanceApplication" : "UtilitiesApplication";
  const schemas = [
    breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Online Tools", path: "/tools" }, { name: tool.title, path }]),
    webAppSchema({ name: tool.title, description: content?.seoDescription ?? tool.description, path, category }),
    ...(content ? [faqSchema(content.faq)] : []),
  ];

  return (
    <PageContainer>
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <Link href="/" className="hover:text-foreground">Home</Link> / <Link href="/tools" className="hover:text-foreground">Online Tools</Link> / <span className="text-foreground">{tool.title}</span>
      </nav>
      <h1 className="font-display text-3xl font-extrabold tracking-tight">{tool.emoji} {tool.title}</h1>
      <p className="mt-2 max-w-2xl text-muted">{tool.description}</p>
      <AdSlot id={`tool-${slug}-top`} size="leaderboard" className="!my-4" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 break-words">
          <section aria-label="Tool" className="rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-8">
            <h2 className="sr-only">Use the {tool.title}</h2>
            <Component />
          </section>

          <section className="mt-8">
            <h2 className="font-display text-xl font-bold">About this tool</h2>
            <div className="mt-2 space-y-3 text-muted">{about.map((p) => <p key={p}>{p}</p>)}</div>
          </section>

          {content && (
            <>
              <section className="mt-8">
                <h2 className="font-display text-xl font-bold">How to use it</h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted">{content.howTo.map((h) => <li key={h}>{h}</li>)}</ol>
              </section>
              <section className="mt-8">
                <h2 className="font-display text-xl font-bold">Examples</h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-muted">{content.examples.map((e) => <li key={e}>{e}</li>)}</ul>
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
          {related.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-xl font-bold">Related tools</h2>
              <ul className="mt-3 space-y-3">
                {related.map((r) => (
                  <li key={r.slug} className="text-muted">
                    <Link href={`/tools/${r.slug}`} className="font-semibold text-brand hover:underline">{r.title}</Link>: {r.why}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="hidden lg:block"><AdSlot id={`tool-${slug}-sidebar`} size="rectangle" className="!my-0" /></aside>
      </div>
      <AdSlot id={`tool-${slug}-mid`} size="leaderboard" />
      <JsonLd data={schemas} />
      <section className="mt-8">
        <h2 className="mb-4 font-display text-xl font-bold">More tools</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{more.map((t) => <ItemCard key={t.slug} item={t} />)}</div>
        <p className="mt-4 text-sm"><Link href="/tools" className="font-semibold text-brand hover:underline">Browse all tools →</Link></p>
      </section>
    </PageContainer>
  );
}
