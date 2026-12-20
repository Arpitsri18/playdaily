/**
 * Ad placement placeholder.
 *
 * Reserves a fixed amount of space (prevents layout shift, which hurts both
 * UX and ad viewability) and labels it. When you're approved by an ad network,
 * render its tag inside this component – nothing else on the site needs to change.
 *
 * Sizes follow common IAB units:
 *  - leaderboard: 728x90 desktop / 320x100 mobile
 *  - rectangle:   300x250
 *  - sidebar:     300x600
 */
type Size = "leaderboard" | "rectangle" | "sidebar";

const SIZES: Record<Size, { cls: string; label: string }> = {
  leaderboard: { cls: "min-h-[100px] md:min-h-[90px] w-full max-w-[728px]", label: "728×90 / 320×100" },
  rectangle: { cls: "min-h-[250px] w-full max-w-[300px]", label: "300×250" },
  sidebar: { cls: "min-h-[600px] w-full max-w-[300px]", label: "300×600" },
};

export function AdSlot({ size = "leaderboard", id, className = "" }: { size?: Size; id: string; className?: string }) {
  const s = SIZES[size];
  return (
    <aside aria-label="Advertisement" data-ad-slot={id} className={`mx-auto my-6 flex justify-center ${className}`}>
      <div className={`${s.cls} flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-2/60 text-xs text-muted`}>
        <span className="font-semibold uppercase tracking-wider">Advertisement</span>
        <span className="mt-1 opacity-70">{s.label}</span>
      </div>
    </aside>
  );
}
