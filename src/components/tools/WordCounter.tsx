"use client";

import { useState } from "react";
import { formatMinutes, textStats } from "@/lib/tools-logic";

export function WordCounter() {
  const [text, setText] = useState("");
  const s = textStats(text);
  const stats: [string, string][] = [
    ["Words", s.words.toLocaleString()],
    ["Characters", s.characters.toLocaleString()],
    ["No spaces", s.charactersNoSpaces.toLocaleString()],
    ["Sentences", s.sentences.toLocaleString()],
    ["Paragraphs", s.paragraphs.toLocaleString()],
    ["Reading time", formatMinutes(s.readingMinutes)],
  ];
  return (
    <div>
      <label htmlFor="wc-text" className="sr-only">Your text</label>
      <textarea id="wc-text" value={text} onChange={(e) => setText(e.target.value)} rows={10} placeholder="Type or paste your text here…" className="w-full resize-y rounded-xl border-2 border-border bg-surface p-4 focus:border-brand" />
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3" aria-live="polite">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-xl bg-surface-2 p-3 text-center">
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{k}</dt>
            <dd className="mt-1 font-display text-xl font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <button type="button" disabled={!text} onClick={() => setText("")} className="mt-4 rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold hover:bg-surface-2 disabled:opacity-50">
        Clear text
      </button>
    </div>
  );
}
