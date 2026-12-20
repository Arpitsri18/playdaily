"use client";

import { useState } from "react";

/** Copies `text` to the clipboard (with a legacy fallback) and confirms to the user. */
export function CopyButton({ text, label = "Copy", disabled = false, className = "" }: { text: string; label?: string; disabled?: boolean; className?: string }) {
  const [msg, setMsg] = useState("");

  async function copy() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      document.body.removeChild(ta);
    }
    setMsg(ok ? "Copied!" : "Copy failed");
    window.setTimeout(() => setMsg(""), 2000);
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={copy}
        disabled={disabled}
        className={`rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold hover:bg-surface-2 disabled:opacity-50 ${className}`}
      >
        📋 {label}
      </button>
      <span role="status" aria-live="polite" className="min-w-14 text-sm font-semibold text-success">
        {msg}
      </span>
    </span>
  );
}
