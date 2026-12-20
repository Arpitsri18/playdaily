/**
 * Single source of truth for everything listed on the site.
 * Cards, search, listing pages and the sitemap are all driven from this file.
 * Only items that actually work are listed here.
 */
export type Section = "daily" | "entertainment" | "tools";

export type Item = {
  slug: string;
  kind: "game" | "tool";
  title: string;
  description: string;
  category: string;
  emoji: string;
  /** Tailwind gradient classes for the card artwork (original, no copyrighted assets) */
  gradient: string;
  sections: Section[];
  added: string; // ISO date, used for "Recently added"
  updated?: string; // ISO date of the last meaningful content change (sitemap <lastmod>)
  popular?: boolean;
  trending?: boolean;
  keywords: string[];
};

export const ITEMS: Item[] = [
  {
    slug: "daily-brain-quiz",
    kind: "game",
    title: "Daily Brain Quiz",
    description: "Five fresh general-knowledge questions every day. How many can you get right?",
    category: "General Knowledge",
    emoji: "🧠",
    gradient: "from-violet-500 to-fuchsia-500",
    sections: ["daily"],
    added: "2026-12-04",
    updated: "2026-12-06",
    popular: true,
    trending: true,
    keywords: ["quiz", "trivia", "general knowledge", "daily", "questions"],
  },
  {
    slug: "memory-match",
    kind: "game",
    title: "Memory Match",
    description: "Flip cards, find the pairs and beat your best score. Three difficulty levels.",
    category: "Brain Puzzle",
    emoji: "🃏",
    gradient: "from-emerald-500 to-teal-500",
    sections: ["daily"],
    added: "2026-12-04",
    updated: "2026-12-06",
    popular: true,
    keywords: ["memory", "cards", "pairs", "puzzle", "brain"],
  },
  {
    slug: "guess-the-movie",
    kind: "game",
    title: "Guess the Movie",
    description: "Decode the emoji clues and name the film. A new puzzle every day.",
    category: "Movies",
    emoji: "🎬",
    gradient: "from-rose-500 to-orange-500",
    sections: ["daily", "entertainment"],
    added: "2026-12-04",
    updated: "2026-12-06",
    popular: true,
    trending: true,
    keywords: ["movie", "film", "emoji", "guess", "cinema", "daily"],
  },
  {
    slug: "age-calculator",
    kind: "tool",
    title: "Age Calculator",
    description: "Find your exact age in years, months and days, plus the days until your next birthday.",
    category: "Calculator",
    emoji: "🎂",
    gradient: "from-amber-500 to-orange-500",
    sections: ["tools"],
    added: "2026-12-04",
    updated: "2026-12-06",
    popular: true,
    keywords: ["age", "birthday", "date", "calculator", "years"],
  },
  {
    slug: "percentage-calculator",
    kind: "tool",
    title: "Percentage Calculator",
    description: "Work out percentages, percentage change and “what percent is X of Y” instantly.",
    category: "Calculator",
    emoji: "％",
    gradient: "from-sky-500 to-indigo-500",
    sections: ["tools"],
    added: "2026-12-04",
    updated: "2026-12-06",
    keywords: ["percent", "percentage", "discount", "increase", "decrease", "calculator"],
  },
  {
    slug: "word-counter",
    kind: "tool",
    title: "Word Counter",
    description: "Count words, characters, sentences and reading time as you type.",
    category: "Writing",
    emoji: "✍️",
    gradient: "from-cyan-500 to-blue-500",
    sections: ["tools"],
    added: "2026-12-04",
    updated: "2026-12-06",
    keywords: ["word", "count", "characters", "text", "reading time", "writing"],
  },
  {
    slug: "qr-code-generator",
    kind: "tool",
    title: "QR Code Generator",
    description: "Turn any link or text into a QR code. Download it as a PNG or copy the image.",
    category: "Generator",
    emoji: "🔳",
    gradient: "from-slate-700 to-slate-900",
    sections: ["tools"],
    added: "2026-12-06",
    popular: true,
    trending: true,
    keywords: ["qr", "qr code", "barcode", "link", "url", "scan", "generator", "png"],
  },
  {
    slug: "password-generator",
    kind: "tool",
    title: "Password Generator",
    description: "Create strong random passwords with custom length, symbols and numbers. Made privately in your browser.",
    category: "Security",
    emoji: "🔐",
    gradient: "from-emerald-600 to-green-500",
    sections: ["tools"],
    added: "2026-12-06",
    popular: true,
    keywords: ["password", "random", "secure", "strong", "generator", "security", "passphrase"],
  },
  {
    slug: "unit-converter",
    kind: "tool",
    title: "Unit Converter",
    description: "Convert length, weight, temperature, speed and data storage units in one place.",
    category: "Converter",
    emoji: "🔄",
    gradient: "from-indigo-500 to-purple-500",
    sections: ["tools"],
    added: "2026-12-06",
    keywords: ["unit", "convert", "converter", "length", "weight", "temperature", "speed", "data", "km", "miles", "kg", "lb", "celsius", "fahrenheit", "mb", "gb"],
  },
  {
    slug: "bmi-calculator",
    kind: "tool",
    title: "BMI Calculator",
    description: "Check your Body Mass Index with metric or imperial units and see your healthy weight range.",
    category: "Health",
    emoji: "⚖️",
    gradient: "from-teal-500 to-cyan-500",
    sections: ["tools"],
    added: "2026-12-06",
    keywords: ["bmi", "body mass index", "weight", "height", "health", "calculator", "obesity"],
  },
  {
    slug: "discount-calculator",
    kind: "tool",
    title: "Discount Calculator",
    description: "See the final price and how much you save after any percentage discount.",
    category: "Calculator",
    emoji: "🏷️",
    gradient: "from-rose-500 to-pink-500",
    sections: ["tools"],
    added: "2026-12-06",
    keywords: ["discount", "sale", "price", "percent off", "savings", "calculator", "offer"],
  },
  {
    slug: "gst-calculator",
    kind: "tool",
    title: "GST Calculator",
    description: "Add or remove GST with a CGST and SGST breakdown. Quick rate buttons for common slabs.",
    category: "Calculator",
    emoji: "🧾",
    gradient: "from-orange-500 to-red-500",
    sections: ["tools"],
    added: "2026-12-06",
    popular: true,
    keywords: ["gst", "tax", "india", "cgst", "sgst", "igst", "inclusive", "exclusive", "calculator", "invoice"],
  },
  {
    slug: "typing-speed-test",
    kind: "tool",
    title: "Typing Speed Test",
    description: "Measure your words per minute and accuracy in 30, 60 or 120 seconds.",
    category: "Test",
    emoji: "⌨️",
    gradient: "from-blue-500 to-violet-500",
    sections: ["tools"],
    added: "2026-12-06",
    popular: true,
    trending: true,
    keywords: ["typing", "wpm", "words per minute", "speed", "test", "keyboard", "accuracy"],
  },
  {
    slug: "case-converter",
    kind: "tool",
    title: "Case Converter",
    description: "Switch text between UPPERCASE, lowercase, Title Case and Sentence case in one click.",
    category: "Writing",
    emoji: "🔠",
    gradient: "from-fuchsia-500 to-purple-600",
    sections: ["tools"],
    added: "2026-12-06",
    keywords: ["case", "uppercase", "lowercase", "title case", "sentence case", "capitalize", "text", "converter"],
  },
];

export const gameBySlug = (slug: string) => ITEMS.find((i) => i.kind === "game" && i.slug === slug);
export const toolBySlug = (slug: string) => ITEMS.find((i) => i.kind === "tool" && i.slug === slug);
export const hrefFor = (i: Item) => (i.kind === "game" ? `/games/${i.slug}` : `/tools/${i.slug}`);

export function search(query: string): Item[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return ITEMS.filter((i) => {
    const hay = `${i.title} ${i.description} ${i.category} ${i.keywords.join(" ")}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  });
}

export const bySection = (s: Section) => ITEMS.filter((i) => i.sections.includes(s));
/** Newest first. Items added on the same day keep registry order, latest entry first. */
export const recent = (n = 6) =>
  ITEMS.map((item, index) => ({ item, index }))
    .sort((a, b) => b.item.added.localeCompare(a.item.added) || b.index - a.index)
    .slice(0, n)
    .map((x) => x.item);
