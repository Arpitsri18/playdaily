"use client";

import { useEffect, useRef, useState } from "react";
import { PASSAGES } from "@/content/typing";
import { typingRank, typingStats, type TypingStats } from "@/lib/tools-extra-logic";
import { parseJSON, useStored, writeStored } from "@/lib/storage";
import { ShareButtons } from "@/components/ShareButtons";
import { Segmented, btnGhost, btnPrimary } from "./ui";

// Clock reads live outside the component: only called from event handlers and timers.
const nowMs = () => Date.now();
const DURATIONS = [30, 60, 120];
type Phase = "ready" | "running" | "done";

export function TypingSpeedTest() {
  const [duration, setDuration] = useState(60);
  const [passageIdx, setPassageIdx] = useState(0); // fixed first passage keeps server & client HTML identical
  const [typed, setTyped] = useState("");
  const [phase, setPhase] = useState<Phase>("ready");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<TypingStats | null>(null);
  const [newBest, setNewBest] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const target = PASSAGES[passageIdx];
  const best = parseJSON<{ wpm: number }>(useStored("pd:typing:best"));

  function finish(finalTyped: string, seconds: number) {
    const stats = typingStats(target, finalTyped, seconds);
    setResult(stats);
    setPhase("done");
    if (stats.wpm > (best?.wpm ?? 0)) {
      writeStored("pd:typing:best", JSON.stringify({ wpm: stats.wpm }));
      setNewBest(true);
    }
  }

  // Countdown: ticks while running; ends the test when time is up.
  useEffect(() => {
    if (phase !== "running" || startedAt === null) return;
    const id = window.setInterval(() => {
      const secs = (nowMs() - startedAt) / 1000;
      if (secs >= duration) {
        window.clearInterval(id);
        setElapsed(duration);
        finish(areaRef.current?.value ?? "", duration);
      } else {
        setElapsed(secs);
      }
    }, 100);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- finish only reads values current at tick time via the ref
  }, [phase, startedAt, duration]);

  function onChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    if (phase === "done") return;
    const value = e.target.value.slice(0, target.length);
    let start = startedAt;
    if (phase === "ready") {
      start = nowMs();
      setStartedAt(start);
      setPhase("running");
    }
    setTyped(value);
    if (value.length >= target.length && start !== null) {
      // Finished the whole passage before time ran out
      const secs = Math.min(duration, (nowMs() - start) / 1000);
      setElapsed(secs);
      finish(value, secs);
    }
  }

  function reset(newPassage: boolean, nextDuration = duration) {
    setDuration(nextDuration);
    if (newPassage) setPassageIdx((i) => (PASSAGES.length > 1 ? (i + 1 + Math.floor(Math.random() * (PASSAGES.length - 1))) % PASSAGES.length : 0));
    setTyped("");
    setPhase("ready");
    setStartedAt(null);
    setElapsed(0);
    setResult(null);
    setNewBest(false);
    window.setTimeout(() => areaRef.current?.focus(), 0);
  }

  const live = phase === "running" ? typingStats(target, typed, Math.max(elapsed, 1)) : null;
  const left = Math.max(0, Math.ceil(duration - elapsed));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Test duration" value={duration} onChange={(d) => reset(false, d)} options={DURATIONS.map((d) => ({ value: d, label: `${d}s` }))} />
        <p className="text-sm text-muted">{best ? `Personal best: ${best.wpm} WPM` : "No score yet"}</p>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center" aria-live="off">
        <div className="rounded-xl bg-surface-2 p-3"><p className="text-xs font-semibold uppercase text-muted">Time</p><p data-testid="tt-time" className="font-display text-2xl font-bold tabular-nums">{phase === "done" ? 0 : left}s</p></div>
        <div className="rounded-xl bg-surface-2 p-3"><p className="text-xs font-semibold uppercase text-muted">WPM</p><p className="font-display text-2xl font-bold tabular-nums">{result?.wpm ?? live?.wpm ?? 0}</p></div>
        <div className="rounded-xl bg-surface-2 p-3"><p className="text-xs font-semibold uppercase text-muted">Accuracy</p><p className="font-display text-2xl font-bold tabular-nums">{result ? result.accuracy : live ? live.accuracy : 100}%</p></div>
      </div>

      <p className="mt-4 select-none rounded-2xl border border-border bg-surface p-4 font-mono text-base leading-8 sm:text-lg" aria-label="Text to type" data-testid="tt-passage">
        {target.split("").map((ch, i) => {
          const t = typed[i];
          const cls = t === undefined ? (i === typed.length && phase !== "done" ? "border-b-2 border-brand text-foreground" : "text-muted") : t === ch ? "text-success" : "rounded bg-danger/20 text-danger";
          return <span key={i} className={cls}>{ch}</span>;
        })}
      </p>

      <label htmlFor="tt-input" className="sr-only">Type the text above here</label>
      <textarea
        id="tt-input"
        ref={areaRef}
        value={typed}
        onChange={onChange}
        onPaste={(e) => e.preventDefault()}
        onDrop={(e) => e.preventDefault()}
        readOnly={phase === "done"}
        rows={3}
        placeholder={phase === "ready" ? "Start typing here. The timer begins with your first key…" : ""}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        className="mt-3 w-full resize-none rounded-xl border-2 border-border bg-surface p-4 font-mono focus:border-brand"
      />

      {phase !== "done" && (
        <div className="mt-3">
          <button type="button" className={btnGhost} onClick={() => reset(false)}>↺ Restart</button>
          <button type="button" className={`${btnGhost} ml-2`} onClick={() => reset(true)}>🔀 Different text</button>
        </div>
      )}

      {result && (
        <div className="mt-5 rounded-2xl border border-border bg-surface-2 p-5 text-center" role="status">
          <p className="text-sm font-semibold uppercase tracking-wider text-muted">Your result</p>
          <p className="mt-1 font-display text-5xl font-extrabold" data-testid="tt-wpm">{result.wpm} <span className="text-2xl text-muted">WPM</span></p>
          <p className="mt-1 text-lg font-semibold">{typingRank(result.wpm)}{newBest ? " · 🏅 New personal best!" : ""}</p>
          <dl className="mx-auto mt-4 grid max-w-md grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div><dt className="text-muted">Accuracy</dt><dd className="font-bold" data-testid="tt-accuracy">{result.accuracy}%</dd></div>
            <div><dt className="text-muted">Correct</dt><dd className="font-bold">{result.correctChars}</dd></div>
            <div><dt className="text-muted">Errors</dt><dd className="font-bold">{result.errors}</dd></div>
            <div><dt className="text-muted">Gross WPM</dt><dd className="font-bold">{result.grossWpm}</dd></div>
          </dl>
          <div className="mt-4 flex justify-center gap-2">
            <button type="button" className={btnPrimary} onClick={() => reset(true)}>Try again</button>
          </div>
          <div className="flex justify-center">
            <ShareButtons text={`I typed ${result.wpm} WPM with ${result.accuracy}% accuracy on PlayDaily's typing test ⌨️ Can you beat me?`} title="Typing Speed Test" />
          </div>
        </div>
      )}
    </div>
  );
}
