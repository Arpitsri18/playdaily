"use client";

import { useState } from "react";
import { CURRENCIES, discount, formatMoney } from "@/lib/tools-extra-logic";
import { Field, ResultRow, Segmented, inputCls } from "./ui";

const PRESETS = [5, 10, 15, 20, 25, 30, 50, 70];

export function DiscountCalculator() {
  const [price, setPrice] = useState("");
  const [pct, setPct] = useState("");
  const [sym, setSym] = useState<string>("₹");

  const p = price.trim() === "" ? NaN : Number(price);
  const d = pct.trim() === "" ? NaN : Number(pct);
  const touched = price.trim() !== "" && pct.trim() !== "";
  const result = touched ? discount(p, d) : null;
  const error = touched && !result ? (p < 0 ? "The price can't be negative." : "The discount must be between 0% and 100%.") : "";

  return (
    <div>
      <div className="mb-4">
        <p className="mb-1 text-sm font-semibold">Currency</p>
        <Segmented label="Currency" value={sym} onChange={setSym} options={CURRENCIES.map((c) => ({ value: c.symbol, label: c.label }))} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="dc-price" label={`Original price (${sym})`}>
          <input id="dc-price" type="number" inputMode="decimal" step="any" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 2499" className={inputCls} />
        </Field>
        <Field id="dc-pct" label="Discount (%)">
          <input id="dc-pct" type="number" inputMode="decimal" step="any" min="0" max="100" value={pct} onChange={(e) => setPct(e.target.value)} placeholder="e.g. 20" className={inputCls} />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Quick discount percentages">
        {PRESETS.map((n) => (
          <button key={n} type="button" onClick={() => setPct(String(n))} className="min-h-10 rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold hover:bg-surface-2">
            {n}%
          </button>
        ))}
      </div>

      <p role="alert" className="mt-3 min-h-5 text-sm text-danger">{error}</p>

      {result && (
        <dl className="mt-2 divide-y divide-border rounded-2xl bg-surface-2 px-5 py-3" role="status" aria-live="polite">
          <ResultRow label="Original price" value={formatMoney(p, sym)} />
          <ResultRow label={`You save (${d}%)`} value={formatMoney(result.savings, sym)} />
          <div data-testid="dc-final">
            <ResultRow label="Final price" value={formatMoney(result.final, sym)} strong />
          </div>
        </dl>
      )}
    </div>
  );
}
