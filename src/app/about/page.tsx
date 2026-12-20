import type { Metadata } from "next";
import { PageContainer } from "@/components/Section";
import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "About PlayDaily", description: "Learn about PlayDaily, an independent site with free daily games, entertainment quizzes and online tools, supported by advertising and sponsorships.", path: "/about" });

export default function About() {
  return (
    <PageContainer narrow>
      <h1 className="font-display text-3xl font-extrabold">About {SITE.name}</h1>
      <div className="mt-4 space-y-4 text-muted [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-foreground">
        <p>{SITE.name} is an independent website with daily games, entertainment quizzes and free online tools. Everything is free to use and you never need an account.</p>
        <h2>What you&apos;ll find here</h2>
        <p>Short daily challenges you can finish in a few minutes, such as a five-question quiz, a movie emoji puzzle and a memory game, plus practical tools like a QR code generator, password generator, unit converter and calculators for percentages, discounts, GST and BMI.</p>
        <h2>How the content is made</h2>
        <p>All questions, puzzles and artwork on the site are original or properly licensed. The tools run in your browser, so the text, dates and numbers you enter are not uploaded. Calculators are tested against known results, but they are for general information and are not medical, financial or tax advice.</p>
        <h2>How we are funded</h2>
        <p>We are supported by advertising, affiliate links and sponsorships, which keeps the site free for everyone. Sponsored content will always be clearly labelled.</p>
        <h2>Get in touch</h2>
        <p>Have an idea for a game or tool, or spotted a mistake? We would love to hear it on the <a href="/contact" className="font-semibold text-brand underline">contact page</a>.</p>
      </div>
    </PageContainer>
  );
}
