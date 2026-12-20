"use client";

import { useState, useSyncExternalStore } from "react";

const noop = () => () => {};
// false on the server/hydration pass, real value afterwards (no hydration mismatch)
const useCanNativeShare = () =>
  useSyncExternalStore(noop, () => typeof navigator !== "undefined" && typeof navigator.share === "function", () => false);

type Props = { text: string; title?: string };

/**
 * Social sharing with no third-party scripts (fast, private):
 *  - native share sheet where supported (most phones)
 *  - WhatsApp, X and Facebook share links
 *  - copy to clipboard
 * The page URL is read at click time so it is always the current page.
 */
export function ShareButtons({ text, title = "PlayDaily" }: Props) {
  const [status, setStatus] = useState<string>("");
  const canShare = useCanNativeShare();

  const url = () => window.location.origin + window.location.pathname;
  const flash = (msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus(""), 2500);
  };
  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer,width=600,height=500");

  async function nativeShare() {
    try {
      await navigator.share({ title, text, url: url() });
    } catch {
      /* user cancelled */
    }
  }

  async function copy() {
    const payload = `${text}\n${url()}`;
    try {
      await navigator.clipboard.writeText(payload);
      flash("Copied to clipboard!");
    } catch {
      // Fallback for browsers/contexts without the async clipboard API
      const ta = document.createElement("textarea");
      ta.value = payload;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      flash(ok ? "Copied to clipboard!" : "Couldn't copy. Select the text manually.");
    }
  }

  const btn =
    "inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold transition hover:bg-surface-2";

  return (
    <div className="mt-4">
      <p className="mb-2 text-sm font-semibold">Share your result</p>
      <div className="flex flex-wrap gap-2">
        {canShare && (
          <button type="button" className={btn} onClick={nativeShare}>
            📤 Share
          </button>
        )}
        <button type="button" className={btn} onClick={() => open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url()}`)}`)}>
          💬 WhatsApp
        </button>
        <button type="button" className={btn} onClick={() => open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url())}`)}>
          𝕏 Post
        </button>
        <button type="button" className={btn} onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`)}>
          👍 Facebook
        </button>
        <button type="button" className={btn} onClick={copy}>
          🔗 Copy
        </button>
      </div>
      <p role="status" aria-live="polite" className="mt-2 h-5 text-sm text-success">
        {status}
      </p>
    </div>
  );
}
