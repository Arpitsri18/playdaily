"use client";

import { useEffect, useState } from "react";
import { PASSWORD_MAX, PASSWORD_MIN, generatePassword, passwordStrength, type PasswordOptions } from "@/lib/tools-extra-logic";
import { CopyButton } from "./CopyButton";
import { btnPrimary, inputCls } from "./ui";

const clampLen = (n: number) => Math.min(PASSWORD_MAX, Math.max(PASSWORD_MIN, Math.floor(n)));
const METER = ["", "bg-danger", "bg-amber-500", "bg-success", "bg-success"];

const SETS: { key: "upper" | "lower" | "numbers" | "symbols"; label: string; example: string }[] = [
  { key: "upper", label: "Uppercase", example: "A–Z" },
  { key: "lower", label: "Lowercase", example: "a–z" },
  { key: "numbers", label: "Numbers", example: "0–9" },
  { key: "symbols", label: "Symbols", example: "!@#$%" },
];

export function PasswordGenerator() {
  const [opts, setOpts] = useState<PasswordOptions>({ length: 16, upper: true, lower: true, numbers: true, symbols: true, excludeAmbiguous: false });
  const [lenText, setLenText] = useState("16");
  const [password, setPassword] = useState("");

  // Generated after mount (never during server render) so the server HTML and the client never disagree.
  useEffect(() => {
    const id = requestAnimationFrame(() => setPassword(generatePassword(opts) ?? ""));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the first password is generated here
  }, []);

  function update(patch: Partial<PasswordOptions>) {
    const next = { ...opts, ...patch };
    setOpts(next);
    setPassword(generatePassword(next) ?? "");
  }

  const selected = SETS.filter((s) => opts[s.key]).length;
  const strength = passwordStrength(opts);

  return (
    <div>
      <div className="rounded-2xl bg-surface-2 p-4 sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">Your password</p>
        <p data-testid="password-output" className="mt-2 min-h-8 break-all font-mono text-xl font-bold sm:text-2xl" aria-live="polite">
          {password || "…"}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" className={btnPrimary} onClick={() => update({})}>
            🔄 Generate new
          </button>
          <CopyButton text={password} label="Copy password" disabled={!password} />
        </div>
      </div>

      <div className="mt-4" aria-label="Password strength">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">Strength: {strength.label}</span>
          <span className="text-muted">≈ {strength.bits} bits</span>
        </div>
        <div className="mt-1 flex h-2 gap-1" aria-hidden="true">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`h-full flex-1 rounded-full ${i <= strength.score ? METER[strength.score] : "bg-surface-2"}`} />
          ))}
        </div>
      </div>

      <div className="mt-6">
        <label htmlFor="pw-length" className="mb-1 block text-sm font-semibold">
          Length: {clampLen(Number(lenText) || PASSWORD_MIN)} characters
        </label>
        <div className="flex items-center gap-4">
          <input
            id="pw-length"
            type="range"
            min={PASSWORD_MIN}
            max={PASSWORD_MAX}
            value={opts.length}
            onChange={(e) => {
              setLenText(e.target.value);
              update({ length: Number(e.target.value) });
            }}
            className="h-10 flex-1 accent-[var(--brand)]"
          />
          <input
            aria-label="Password length (number)"
            type="number"
            inputMode="numeric"
            min={PASSWORD_MIN}
            max={PASSWORD_MAX}
            value={lenText}
            onChange={(e) => {
              setLenText(e.target.value);
              const n = Number(e.target.value);
              if (e.target.value !== "" && Number.isFinite(n)) update({ length: clampLen(n) });
            }}
            onBlur={() => setLenText(String(opts.length))}
            className={`${inputCls} !w-24 text-center`}
          />
        </div>
        <p className="mt-1 text-xs text-muted">Choose {PASSWORD_MIN}–{PASSWORD_MAX}. 16 or more is recommended.</p>
      </div>

      <fieldset className="mt-6">
        <legend className="mb-2 text-sm font-semibold">Include</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {SETS.map((s) => {
            const only = opts[s.key] && selected === 1; // never allow unchecking the last set
            return (
              <label key={s.key} className={`flex min-h-12 items-center gap-3 rounded-xl border-2 border-border bg-surface px-4 ${only ? "opacity-70" : "cursor-pointer hover:bg-surface-2"}`}>
                <input type="checkbox" checked={opts[s.key]} disabled={only} onChange={(e) => update({ [s.key]: e.target.checked })} className="h-5 w-5 accent-[var(--brand)]" />
                <span className="font-medium">{s.label}</span>
                <span className="ml-auto font-mono text-xs text-muted">{s.example}</span>
              </label>
            );
          })}
        </div>
        <label className="mt-3 flex cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" checked={opts.excludeAmbiguous} onChange={(e) => update({ excludeAmbiguous: e.target.checked })} className="h-5 w-5 accent-[var(--brand)]" />
          Avoid look-alike characters (O, 0, o, I, l, 1, |)
        </label>
      </fieldset>
      <p className="mt-4 text-xs text-muted">🔒 Generated in your browser with your device&apos;s secure random number generator. Nothing is sent or stored.</p>
    </div>
  );
}
