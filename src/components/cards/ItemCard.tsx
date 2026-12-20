import Link from "next/link";
import { hrefFor, type Item } from "@/content/registry";

/** Reusable card for both games and tools (artwork is CSS gradient + emoji: original, zero asset weight). */
export function ItemCard({ item }: { item: Item }) {
  return (
    <Link
      href={hrefFor(item)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div className={`flex h-28 items-center justify-center bg-gradient-to-br ${item.gradient}`}>
        <span className="text-5xl drop-shadow transition group-hover:scale-110" aria-hidden="true">
          {item.emoji}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-muted">
          <span className="rounded-full bg-surface-2 px-2 py-0.5">{item.category}</span>
          {item.trending && <span className="rounded-full bg-brand-2/15 px-2 py-0.5 text-[#b4134f] dark:text-brand-2">Trending</span>}
        </div>
        <h3 className="font-display text-base font-semibold leading-snug">{item.title}</h3>
        <p className="line-clamp-2 text-sm text-muted">{item.description}</p>
        <span className="mt-auto pt-2 text-sm font-semibold text-brand">
          {item.kind === "game" ? "Play now" : "Use tool"} →
        </span>
      </div>
    </Link>
  );
}

export function CardGrid({ items }: { items: Item[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((i) => (
        <ItemCard key={`${i.kind}-${i.slug}`} item={i} />
      ))}
    </div>
  );
}
