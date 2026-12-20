"use client";

import { useState } from "react";
import { convert, formatNumber, unitsFor, type Category } from "@/lib/tools-extra-logic";
import { Field, Segmented, inputCls, btnGhost } from "./ui";

const CATS: { value: Category; label: string }[] = [
  { value: "length", label: "📏 Length" },
  { value: "weight", label: "⚖️ Weight" },
  { value: "temperature", label: "🌡️ Temperature" },
  { value: "speed", label: "🚗 Speed" },
  { value: "data", label: "💾 Data" },
];

const DEFAULT_PAIRS: Record<Category, [string, string]> = {
  length: ["km", "mi"],
  weight: ["kg", "lb"],
  temperature: ["C", "F"],
  speed: ["kmh", "mph"],
  data: ["GB", "MB"],
};
const defaults = (c: Category): [string, string] => DEFAULT_PAIRS[c];

export function UnitConverter() {
  const [cat, setCat] = useState<Category>("length");
  const [value, setValue] = useState("1");
  const [[from, to], setPair] = useState<[string, string]>(defaults("length"));

  const units = unitsFor(cat);
  const n = value.trim() === "" ? NaN : Number(value);
  const result = convert(cat, from, to, n);
  const label = (id: string) => units.find((u) => u.id === id)?.label ?? id;

  function changeCat(c: Category) {
    setCat(c);
    setPair(defaults(c));
  }

  return (
    <div>
      <Segmented label="Category" value={cat} options={CATS} onChange={changeCat} />

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto_1fr] sm:items-end">
        <Field id="uc-value" label="Value">
          <input id="uc-value" type="number" inputMode="decimal" step="any" value={value} onChange={(e) => setValue(e.target.value)} className={inputCls} />
        </Field>
        <Field id="uc-from" label="From">
          <select id="uc-from" value={from} onChange={(e) => setPair([e.target.value, to])} className={inputCls}>
            {units.map((u) => (
              <option key={u.id} value={u.id}>{u.label}</option>
            ))}
          </select>
        </Field>
        <button type="button" onClick={() => setPair([to, from])} aria-label="Swap units" className={`${btnGhost} h-12 justify-self-start sm:justify-self-auto`}>
          ⇄ Swap
        </button>
        <Field id="uc-to" label="To">
          <select id="uc-to" value={to} onChange={(e) => setPair([from, e.target.value])} className={inputCls}>
            {units.map((u) => (
              <option key={u.id} value={u.id}>{u.label}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="mt-5 rounded-2xl bg-surface-2 p-5" role="status" aria-live="polite">
        {result === null ? (
          <p className="text-muted">{Number.isFinite(n) ? "That temperature is below absolute zero." : "Enter a number to convert."}</p>
        ) : (
          <>
            <p className="text-sm text-muted">
              {formatNumber(n)} {label(from)} =
            </p>
            <p data-testid="uc-result" className="mt-1 break-words font-display text-2xl font-extrabold sm:text-3xl">
              {formatNumber(result)} <span className="text-base font-semibold text-muted">{label(to)}</span>
            </p>
          </>
        )}
      </div>

      {result !== null && (
        <details className="mt-4 rounded-xl border border-border bg-surface p-4">
          <summary className="cursor-pointer text-sm font-semibold">See {formatNumber(n)} {label(from)} in every {cat} unit</summary>
          <dl className="mt-3 grid gap-x-6 sm:grid-cols-2">
            {units.filter((u) => u.id !== from).map((u) => (
              <div key={u.id} className="flex justify-between gap-3 border-b border-border py-2 text-sm">
                <dt className="text-muted">{u.label}</dt>
                <dd className="font-bold tabular-nums">{formatNumber(convert(cat, from, u.id, n) ?? NaN)}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}
