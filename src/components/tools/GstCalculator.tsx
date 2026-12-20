"use client";

import { useState } from "react";
import { formatMoney, gst } from "@/lib/tools-extra-logic";
import { Field, ResultRow, Segmented, inputCls } from "./ui";

const RATES = [3, 5, 18, 40];
type Mode = "exclusive" | "inclusive";

export function GstCalculator() {
  const [amount, setAmount] = useState("");
  const [rate, setRate] = useState("18");
  const [mode, setMode] = useState<Mode>("exclusive");

  const a = amount.trim() === "" ? NaN : Number(amount);
  const r = rate.trim() === "" ? NaN : Number(rate);
  const touched = amount.trim() !== "" && rate.trim() !== "";
  const res = touched ? gst(a, r, mode) : null;
  const error = touched && !res ? (a < 0 ? "The amount can't be negative." : "GST rate must be between 0% and 100%.") : "";
  const money = (n: number) => formatMoney(n, "₹");

  return (
    <div>
      <Segmented
        label="Calculation type"
        value={mode}
        onChange={setMode}
        options={[
          { value: "exclusive", label: "Add GST (price excludes GST)" },
          { value: "inclusive", label: "Remove GST (price includes GST)" },
        ]}
      />

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Field id="gst-amount" label={mode === "exclusive" ? "Amount before GST (₹)" : "Amount including GST (₹)"}>
          <input id="gst-amount" type="number" inputMode="decimal" step="any" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 10000" className={inputCls} />
        </Field>
        <Field id="gst-rate" label="GST rate (%)">
          <input id="gst-rate" type="number" inputMode="decimal" step="any" min="0" max="100" value={rate} onChange={(e) => setRate(e.target.value)} className={inputCls} />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Common GST rates">
        {RATES.map((n) => (
          <button key={n} type="button" aria-pressed={r === n} onClick={() => setRate(String(n))} className={`min-h-10 rounded-full border-2 px-4 py-2 text-sm font-semibold ${r === n ? "border-brand bg-brand text-brand-contrast" : "border-border bg-surface hover:bg-surface-2"}`}>
            {n}%
          </button>
        ))}
      </div>

      <p role="alert" className="mt-3 min-h-5 text-sm text-danger">{error}</p>

      {res && (
        <dl className="mt-2 divide-y divide-border rounded-2xl bg-surface-2 px-5 py-3" role="status" aria-live="polite">
          <ResultRow label="Net amount (excl. GST)" value={money(res.base)} />
          <ResultRow label={`CGST (${r / 2}%)`} value={money(res.cgst)} />
          <ResultRow label={`SGST / UTGST (${r / 2}%)`} value={money(res.sgst)} />
          <ResultRow label={`Total GST (${r}%)`} value={money(res.gst)} />
          <div data-testid="gst-total">
            <ResultRow label="Total (incl. GST)" value={money(res.total)} strong />
          </div>
        </dl>
      )}
      <p className="mt-4 text-xs text-muted">For inter-state supplies the whole GST amount is charged as IGST instead of CGST + SGST. GST rates depend on the goods or service and can change: confirm the rate that applies to you. This tool is for estimates, not tax advice.</p>
    </div>
  );
}
