import type { Metadata } from "next";
import { PageContainer } from "@/components/Section";
import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Contact PlayDaily", description: "Email PlayDaily with feedback, bug reports, ideas for new games or tools, and advertising or sponsorship enquiries.", path: "/contact" });

export default function Contact() {
  return (
    <PageContainer narrow>
      <h1 className="font-display text-3xl font-extrabold">Contact</h1>
      <div className="mt-4 space-y-4 text-muted">
        <p>Questions, feedback, bug reports or sponsorship enquiries? Email us:</p>
        <p>
          <a className="font-semibold text-brand underline" href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>
        </p>
        <h2 className="pt-2 font-display text-lg font-bold text-foreground">What to include</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong className="text-foreground">Bug reports:</strong> the page address, your device and browser, and what you expected to happen.</li>
          <li><strong className="text-foreground">Ideas for games or tools:</strong> what you would like to do and, if you can, an example.</li>
          <li><strong className="text-foreground">Corrections:</strong> the question, answer or calculation you think is wrong and why.</li>
          <li><strong className="text-foreground">Advertising and sponsorship:</strong> your company name, website and what you have in mind. Sponsored content on the site is always labelled.</li>
        </ul>
      </div>
    </PageContainer>
  );
}
