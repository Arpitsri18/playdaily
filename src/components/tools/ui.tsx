// Small shared form primitives for the tool components (keeps styling consistent and the components short).
export const inputCls = "h-12 w-full rounded-xl border-2 border-border bg-surface px-4 focus:border-brand";
export const btnPrimary = "rounded-xl bg-brand px-6 py-3 font-bold text-brand-contrast hover:opacity-90 disabled:opacity-50";
export const btnGhost = "rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold hover:bg-surface-2 disabled:opacity-50";

export function Field({ id, label, children, hint }: { id: string; label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Segmented control (single choice) – buttons with aria-pressed, keyboard accessible. */
export function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition ${
            o.value === value ? "border-brand bg-brand text-brand-contrast" : "border-border bg-surface hover:bg-surface-2"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ResultRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-2 ${strong ? "text-lg font-extrabold" : ""}`}>
      <dt className={strong ? "" : "text-muted"}>{label}</dt>
      <dd className="tabular-nums font-bold">{value}</dd>
    </div>
  );
}
