import type { MetadataRoute } from "next";
import { ITEMS, hrefFor } from "@/content/registry";
import { SITE } from "@/lib/site";

// Bump when a static page's content meaningfully changes (a fake "always today" lastmod makes crawlers ignore the field).
const STATIC_UPDATED = "2026-12-06";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/games", "/quizzes", "/tools", "/about", "/contact", "/privacy", "/terms"];
  return [
    ...pages.map((p) => ({ url: `${SITE.url}${p}`, lastModified: STATIC_UPDATED, changeFrequency: p === "" ? ("daily" as const) : ("monthly" as const), priority: p === "" ? 1 : p === "/games" || p === "/tools" ? 0.8 : 0.5 })),
    ...ITEMS.map((i) => ({ url: `${SITE.url}${hrefFor(i)}`, lastModified: i.updated ?? i.added, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
