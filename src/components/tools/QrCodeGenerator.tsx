"use client";

import { useEffect, useRef, useState } from "react";
import { Field, Segmented, btnPrimary, btnGhost } from "./ui";

type Ecc = "L" | "M" | "Q" | "H";
type Status = "empty" | "ok" | "error";
const MAX_CHARS = 1000;

export function QrCodeGenerator() {
  const [text, setText] = useState("");
  const [size, setSize] = useState(512);
  const [ecc, setEcc] = useState<Ecc>("M");
  const [status, setStatus] = useState<Status>("empty");
  const [note, setNote] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Draw the QR code whenever the inputs change. `qrcode` is loaded on demand to keep the page light.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      const value = text.trim();
      if (!value) {
        if (!cancelled) setStatus("empty");
        return;
      }
      try {
        const QR = (await import("qrcode")).default;
        if (cancelled || !canvasRef.current) return;
        await QR.toCanvas(canvasRef.current, value, { width: size, margin: 2, errorCorrectionLevel: ecc, color: { dark: "#000000", light: "#ffffff" } });
        // qrcode sets a fixed inline pixel size on the canvas; let CSS scale it to its container instead.
        // (The canvas's real resolution, used for download/copy, is unchanged.)
        canvasRef.current.style.width = "100%";
        canvasRef.current.style.height = "auto";
        if (!cancelled) setStatus("ok");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [text, size, ecc]);

  const say = (m: string) => {
    setNote(m);
    window.setTimeout(() => setNote(""), 2500);
  };

  const toBlob = () =>
    new Promise<Blob | null>((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) return resolve(null);
      canvas.toBlob(resolve, "image/png"); // resolves asynchronously with the PNG
    });

  async function download() {
    const blob = await toBlob();
    if (!blob) return say("Couldn't create the image.");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "qr-code.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    say("Downloaded qr-code.png");
  }

  async function copyImage() {
    try {
      if (!navigator.clipboard || typeof ClipboardItem === "undefined") throw new Error("unsupported");
      const blob = await toBlob();
      if (!blob) throw new Error("no blob");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      say("QR code copied to clipboard!");
    } catch {
      say("Your browser can't copy images. Use Download PNG instead.");
    }
  }

  const ok = status === "ok";

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <Field id="qr-text" label="Text or URL" hint={`${text.length}/${MAX_CHARS} characters`}>
          <textarea
            id="qr-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_CHARS}
            rows={5}
            placeholder="https://example.com or any text, Wi-Fi details, phone number…"
            className="w-full resize-y rounded-xl border-2 border-border bg-surface p-4 focus:border-brand"
          />
        </Field>

        <div className="mt-4">
          <p className="mb-1 text-sm font-semibold">Image size</p>
          <Segmented
            label="Image size"
            value={size}
            onChange={setSize}
            options={[
              { value: 256, label: "256 px" },
              { value: 512, label: "512 px" },
              { value: 1024, label: "1024 px" },
            ]}
          />
        </div>
        <div className="mt-4">
          <p className="mb-1 text-sm font-semibold">Error correction</p>
          <Segmented
            label="Error correction level"
            value={ecc}
            onChange={setEcc}
            options={[
              { value: "L", label: "Low 7%" },
              { value: "M", label: "Medium 15%" },
              { value: "Q", label: "Quartile 25%" },
              { value: "H", label: "High 30%" },
            ]}
          />
          <p className="mt-1 text-xs text-muted">Higher levels still scan if the code is smudged or partly covered, but look denser.</p>
        </div>
      </div>

      <div className="flex flex-col items-center">
        <div className="flex aspect-square w-full max-w-[320px] items-center justify-center rounded-2xl border-2 border-dashed border-border bg-white p-2">
          <canvas ref={canvasRef} aria-label="Generated QR code" className={`h-auto w-full ${ok ? "" : "hidden"}`} />
          {!ok && (
            <p className="px-4 text-center text-sm text-neutral-500" role="status">
              {status === "error" ? "That's too much data for a QR code at this error-correction level. Shorten the text or lower the level." : "Your QR code will appear here"}
            </p>
          )}
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" className={btnPrimary} disabled={!ok} onClick={download}>
            ⬇️ Download PNG
          </button>
          <button type="button" className={btnGhost} disabled={!ok} onClick={copyImage}>
            📋 Copy image
          </button>
        </div>
        <p role="status" aria-live="polite" className="mt-2 min-h-5 text-center text-sm font-semibold text-success">
          {note}
        </p>
      </div>
    </div>
  );
}
