"use client";

import { useState } from "react";
import { BMI_LIMITS, bmi, bmiCategory, feetInchesToCm, formatNumber, healthyWeightRange, kgToLb, lbToKg } from "@/lib/tools-extra-logic";
import { Field, Segmented, inputCls } from "./ui";

type System = "metric" | "imperial";
const TONE: Record<string, string> = { Underweight: "text-sky-500", "Normal weight": "text-success", Overweight: "text-amber-500", Obesity: "text-danger" };

export function BmiCalculator() {
  const [sys, setSys] = useState<System>("metric");
  const [cm, setCm] = useState("");
  const [kg, setKg] = useState("");
  const [ft, setFt] = useState("");
  const [inch, setInch] = useState("");
  const [lb, setLb] = useState("");

  const num = (s: string) => (s.trim() === "" ? NaN : Number(s));
  const heightCm = sys === "metric" ? num(cm) : feetInchesToCm(num(ft), inch.trim() === "" ? 0 : num(inch));
  const weightKg = sys === "metric" ? num(kg) : lbToKg(num(lb));

  const entered = sys === "metric" ? cm.trim() !== "" && kg.trim() !== "" : ft.trim() !== "" && lb.trim() !== "";
  const [hMin, hMax] = BMI_LIMITS.heightCm;
  const [wMin, wMax] = BMI_LIMITS.weightKg;
  let error = "";
  if (entered) {
    if (!(heightCm >= hMin && heightCm <= hMax)) error = `Please enter a realistic height (${sys === "metric" ? `${hMin}–${hMax} cm` : "about 1 ft 8 in – 8 ft 11 in"}).`;
    else if (!(weightKg >= wMin && weightKg <= wMax)) error = `Please enter a realistic weight (${sys === "metric" ? `${wMin}–${wMax} kg` : "about 5–1,430 lb"}).`;
  }

  const value = entered && !error ? bmi(weightKg, heightCm) : null;
  const cat = value !== null ? bmiCategory(value) : null;
  const range = value !== null ? healthyWeightRange(heightCm) : null;
  const marker = value !== null ? Math.min(100, Math.max(0, ((value - 12) / (40 - 12)) * 100)) : 0; // scale 12–40

  return (
    <div>
      <Segmented label="Units" value={sys} onChange={setSys} options={[{ value: "metric", label: "Metric (cm, kg)" }, { value: "imperial", label: "Imperial (ft, in, lb)" }]} />

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {sys === "metric" ? (
          <>
            <Field id="bmi-cm" label="Height (cm)">
              <input id="bmi-cm" type="number" inputMode="decimal" step="any" min="0" value={cm} onChange={(e) => setCm(e.target.value)} placeholder="e.g. 175" className={inputCls} />
            </Field>
            <Field id="bmi-kg" label="Weight (kg)">
              <input id="bmi-kg" type="number" inputMode="decimal" step="any" min="0" value={kg} onChange={(e) => setKg(e.target.value)} placeholder="e.g. 70" className={inputCls} />
            </Field>
          </>
        ) : (
          <>
            <div className="flex gap-3">
              <Field id="bmi-ft" label="Height (ft)">
                <input id="bmi-ft" type="number" inputMode="numeric" min="0" value={ft} onChange={(e) => setFt(e.target.value)} placeholder="5" className={inputCls} />
              </Field>
              <Field id="bmi-in" label="(in)">
                <input id="bmi-in" type="number" inputMode="decimal" step="any" min="0" value={inch} onChange={(e) => setInch(e.target.value)} placeholder="9" className={inputCls} />
              </Field>
            </div>
            <Field id="bmi-lb" label="Weight (lb)">
              <input id="bmi-lb" type="number" inputMode="decimal" step="any" min="0" value={lb} onChange={(e) => setLb(e.target.value)} placeholder="e.g. 154" className={inputCls} />
            </Field>
          </>
        )}
      </div>

      <p role="alert" className="mt-3 min-h-5 text-sm text-danger">{error}</p>

      {value !== null && cat && (
        <div className="mt-2 rounded-2xl bg-surface-2 p-5" role="status" aria-live="polite">
          <p className="text-sm font-semibold text-muted">Your BMI</p>
          <p className="font-display text-5xl font-extrabold" data-testid="bmi-value">{value.toFixed(1)}</p>
          <p className={`mt-1 text-lg font-bold ${TONE[cat.label]}`} data-testid="bmi-category">{cat.label} <span className="text-sm font-medium text-muted">({cat.detail})</span></p>

          <div className="relative mt-5 h-3 overflow-hidden rounded-full" aria-hidden="true" style={{ background: "linear-gradient(to right,#38bdf8 0%,#38bdf8 23%,#22c55e 23%,#22c55e 46%,#f59e0b 46%,#f59e0b 64%,#ef4444 64%)" }}>
            <div className="absolute top-0 h-full w-1.5 -translate-x-1/2 rounded bg-foreground" style={{ left: `${marker}%` }} />
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-muted" aria-hidden="true">
            <span>Under</span><span>Normal</span><span>Over</span><span>Obese</span>
          </div>

          {range && (
            <p className="mt-4 text-sm">
              A healthy BMI (18.5–24.9) at your height is about{" "}
              <strong>
                {sys === "metric" ? `${formatNumber(Number(range.min.toFixed(1)))}–${formatNumber(Number(range.max.toFixed(1)))} kg` : `${Math.round(kgToLb(range.min))}–${Math.round(kgToLb(range.max))} lb`}
              </strong>
              .
            </p>
          )}
        </div>
      )}
      <p className="mt-4 text-xs text-muted">BMI is a general screening measure for adults (18+), not a diagnosis. It doesn&apos;t account for muscle, age or body shape. Talk to a health professional about your health.</p>
    </div>
  );
}
