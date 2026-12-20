/**
 * Canonical site origin. Priority: NEXT_PUBLIC_SITE_URL, then Vercel's production domain
 * (set automatically on Vercel), then localhost for local development. Getting this wrong would put
 * the wrong host into canonical tags, Open Graph URLs and the sitemap, so it has a safe fallback.
 */
function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = explicit || (vercel ? `https://${vercel}` : "http://localhost:3000");
  return url.replace(/\/+$/, "");
}

export const SITE = {
  name: "PlayDaily",
  tagline: "Daily games, fun quizzes and handy tools",
  description:
    "Play a fresh daily challenge, take trending quizzes and use free online tools. No sign-up needed.",
  url: siteUrl(),
  contactEmail: "playdaily.support@gmail.com",
} as const;
