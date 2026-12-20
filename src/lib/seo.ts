import type { Metadata } from "next";
import { SITE } from "./site";

type PageMeta = { title: string; description: string; path: string; type?: "website" | "article"; ownImage?: boolean };

/**
 * One place that produces complete, consistent metadata for a page:
 * title, description, self-referencing canonical, Open Graph and Twitter tags.
 * (Page-level `openGraph` replaces the root one wholesale, so every page must set its own, or social
 * previews all show the homepage title.) The preview image comes from the opengraph-image files.
 */
export function pageMetadata({ title, description, path, type = "website", ownImage = false }: PageMeta): Metadata {
  // A page that sets its own `openGraph` doesn't inherit the root opengraph-image, so point at the site-wide card
  // explicitly. Routes that have their own generated image (games, tools) pass ownImage so theirs is used.
  const og = ownImage ? {} : { images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE.name}: daily games, quizzes and free online tools` }] };
  const tw = ownImage ? {} : { images: ["/twitter-image"] };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type, siteName: SITE.name, locale: "en_US", ...og },
    twitter: { card: "summary_large_image", title, description, ...tw },
  };
}

export const absoluteUrl = (path: string) => `${SITE.url}${path}`;

export type Crumb = { name: string; path: string };

export const breadcrumbSchema = (crumbs: Crumb[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absoluteUrl(c.path) })),
});

export const faqSchema = (faq: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

/** A free, browser-based app (tool or game). No ratings or reviews: we have none, and never invent them. */
export const webAppSchema = (o: { name: string; description: string; path: string; category: "UtilitiesApplication" | "GameApplication" | "HealthApplication" | "FinanceApplication" }) => ({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: o.name,
  description: o.description,
  url: absoluteUrl(o.path),
  applicationCategory: o.category,
  operatingSystem: "Any (runs in a web browser)",
  browserRequirements: "Requires JavaScript",
  inLanguage: "en",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
});

export const websiteSchemas = () => [
  { "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: SITE.url, description: SITE.description, inLanguage: "en" },
  { "@context": "https://schema.org", "@type": "Organization", name: SITE.name, url: SITE.url, logo: absoluteUrl("/icon.svg"), email: SITE.contactEmail },
];
