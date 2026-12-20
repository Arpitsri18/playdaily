"use client";

import { useState } from "react";
import { convertCase, type CaseMode } from "@/lib/tools-extra-logic";
import { CopyButton } from "./CopyButton";
import { Segmented, btnGhost } from "./ui";

const MODES: { value: CaseMode; label: string }[] = [
  { value: "upper", label: "UPPERCASE" },
  { value: "lower", label: "lowercase" },
  { value: "title", label: "Title Case" },
  { value: "sentence", label: "Sentence case" },
];

export function CaseConverter() {
  const [text, setText] = useState("");
  const [mode, setMode] = useState<CaseMode>("title");
  const output = convertCase(text, mode);

  return (
    <div>
      <label htmlFor="cc-input" className="mb-1 block text-sm font-semibold">Your text</label>
      <textarea id="cc-input" value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder="Type or paste text here…" className="w-full resize-y rounded-xl border-2 border-border bg-surface p-4 focus:border-brand" />

      <div className="mt-4">
        <p className="mb-1 text-sm font-semibold">Convert to</p>
        <Segmented label="Case" value={mode} options={MODES} onChange={setMode} />
      </div>

      <label htmlFor="cc-output" className="mb-1 mt-5 block text-sm font-semibold">Result</label>
      <textarea id="cc-output" readOnly value={output} rows={6} placeholder="Your converted text appears here" className="w-full resize-y rounded-xl border-2 border-border bg-surface-2 p-4" />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <CopyButton text={output} label="Copy result" disabled={!output} />
        <button type="button" className={btnGhost} disabled={!text} onClick={() => setText("")}>Clear</button>
        <span className="ml-auto text-xs text-muted">{text.length.toLocaleString()} characters</span>
      </div>
    </div>
  );
}
