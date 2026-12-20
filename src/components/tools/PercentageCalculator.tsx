"use client";

import { useState } from "react";
import { fmt, percentChange, percentOf, whatPercent } from "@/lib/tools-logic";

const input = "h-12 w-full rounded-xl border-2 border-border bg-surface px-4 focus:border-brand";

function Num({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <input id={id} type="number" inputMode="decimal" step="any" value={value} onChange={(e) => onChange(e.target.value)} className={input} />
    </div>
  );
}

const num = (s: string) => (s.trim() === "" ? null : Number(s));

function Card({ title, children, result }: { title: string; children: React.ReactNode; result: string }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h3 className="font-display text-lg font-bold">{title}</h3>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row">{children}</div>
      <p role="status" className="mt-4 rounded-xl bg-surface-2 px-4 py-3 text-lg font-bold">{result}</p>
    </section>
  );
}

export function PercentageCalculator() {
  const [a1, setA1] = useState(""), [b1, setB1] = useState("");
  const [a2, setA2] = useState(""), [b2, setB2] = useState("");
  const [a3, setA3] = useState(""), [b3, setB3] = useState("");

  const n = (s: string) => num(s);
  const r1 = n(a1) !== null && n(b1) !== null ? `${fmt(percentOf(n(a1)!, n(b1)!))}` : "Enter both numbers";
  const w = n(a2) !== null && n(b2) !== null ? whatPercent(n(a2)!, n(b2)!) : undefined;
  const r2 = w === undefined ? "Enter both numbers" : w === null ? "Can't divide by zero" : `${fmt(w)}%`;
  const c = n(a3) !== null && n(b3) !== null ? percentChange(n(a3)!, n(b3)!) : undefined;
  const r3 = c === undefined ? "Enter both numbers" : c === null ? "Starting value can't be zero" : `${c >= 0 ? "↑ Increase" : "↓ Decrease"} of ${fmt(Math.abs(c))}%`;

  return (
    <div className="grid gap-4">
      <Card title="What is X% of Y?" result={r1}>
        <Num id="p1a" label="Percentage (%)" value={a1} onChange={setA1} />
        <Num id="p1b" label="Of number" value={b1} onChange={setB1} />
      </Card>
      <Card title="X is what percent of Y?" result={r2}>
        <Num id="p2a" label="Value (X)" value={a2} onChange={setA2} />
        <Num id="p2b" label="Total (Y)" value={b2} onChange={setB2} />
      </Card>
      <Card title="Percentage change from X to Y" result={r3}>
        <Num id="p3a" label="From (X)" value={a3} onChange={setA3} />
        <Num id="p3b" label="To (Y)" value={b3} onChange={setB3} />
      </Card>
    </div>
  );
}
