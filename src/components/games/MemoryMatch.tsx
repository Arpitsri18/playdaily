"use client";

import { useEffect, useRef, useState } from "react";
import { LEVELS, createDeck, formatTime, isBetter, type Card, type Level } from "@/lib/memory-logic";
import { parseJSON, readStored, useStored, writeStored } from "@/lib/storage";
import { ShareButtons } from "@/components/ShareButtons";
import { reportGameComplete } from "@/lib/game-tracking";

type Best = { moves: number; seconds: number };

// Clock read lives outside components: only ever called from event handlers / timers.
const nowMs = () => Date.now();

export function MemoryMatch() {
  const [level, setLevel] = useState<Level | null>(null);
  const [round, setRound] = useState(0); // bumping the round remounts the board = fresh shuffle
  return level ? (
    <Board key={`${level}-${round}`} level={level} onExit={() => setLevel(null)} onRestart={() => setRound((r) => r + 1)} />
  ) : (
    <LevelPicker onPick={(l) => { setRound((r) => r + 1); setLevel(l); }} />
  );
}

function BestLine({ level }: { level: Level }) {
  const best = parseJSON<Best>(useStored(`pd:memory:best:${level}`));
  return <span className="text-xs text-muted">{best ? `Best: ${best.moves} moves · ${formatTime(best.seconds)}` : "No score yet"}</span>;
}

function LevelPicker({ onPick }: { onPick: (l: Level) => void }) {
  return (
    <div className="text-center">
      <p className="text-5xl" aria-hidden="true">🃏</p>
      <h2 className="mt-3 font-display text-2xl font-bold">Choose a difficulty</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">Flip two cards at a time. Match all the pairs in as few moves as you can.</p>
      <div className="mx-auto mt-6 grid max-w-md gap-3">
        {(Object.keys(LEVELS) as Level[]).map((l) => (
          <button key={l} type="button" onClick={() => onPick(l)} className="flex flex-col items-center gap-1 rounded-xl border-2 border-border bg-surface px-4 py-3 transition hover:border-brand hover:bg-surface-2">
            <span className="font-bold">
              {LEVELS[l].label} <span className="font-normal text-muted">· {LEVELS[l].pairs} pairs</span>
            </span>
            <BestLine level={l} />
          </button>
        ))}
      </div>
    </div>
  );
}

function Board({ level, onExit, onRestart }: { level: Level; onExit: () => void; onRestart: () => void }) {
  // Deck is built once when the board mounts (i.e. after a click), never during server render.
  const [cards] = useState<Card[]>(() => createDeck(LEVELS[level].pairs));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finalSeconds, setFinalSeconds] = useState<number | null>(null);
  const [newBest, setNewBest] = useState(false);
  const lockRef = useRef(false);
  const timeoutRef = useRef<number | null>(null);

  const won = finalSeconds !== null;
  const best = parseJSON<Best>(useStored(`pd:memory:best:${level}`));

  // Timer: ticks once per second from the first flip until the board is cleared.
  useEffect(() => {
    if (startedAt === null || won) return;
    const id = window.setInterval(() => setSeconds(Math.floor((nowMs() - startedAt) / 1000)), 500);
    return () => window.clearInterval(id);
  }, [startedAt, won]);

  useEffect(() => () => {
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
  }, []);

  function flip(id: number) {
    if (lockRef.current || won || flipped.includes(id) || matched.includes(id)) return;
    const start = startedAt ?? nowMs();
    if (startedAt === null) setStartedAt(start);

    const nowFlipped = [...flipped, id];
    setFlipped(nowFlipped);
    if (nowFlipped.length < 2) return;

    const newMoves = moves + 1;
    setMoves(newMoves);
    const [a, b] = nowFlipped.map((i) => cards[i]);

    if (a.symbol === b.symbol) {
      const nowMatched = [...matched, a.id, b.id];
      setMatched(nowMatched);
      setFlipped([]);
      if (nowMatched.length === cards.length) {
        const secs = Math.floor((nowMs() - start) / 1000);
        setSeconds(secs);
        setFinalSeconds(secs);
        reportGameComplete("memory-match"); // fire-and-forget; no effect when signed out
        const result = { moves: newMoves, seconds: secs };
        const prev = parseJSON<Best>(readStored(`pd:memory:best:${level}`));
        if (isBetter(result, prev)) {
          writeStored(`pd:memory:best:${level}`, JSON.stringify(result));
          setNewBest(true);
        }
      }
    } else {
      lockRef.current = true; // block input while the mismatched pair is visible
      timeoutRef.current = window.setTimeout(() => {
        setFlipped([]);
        lockRef.current = false;
      }, 800);
    }
  }

  const cols = level === "hard" ? "grid-cols-4 sm:grid-cols-6" : "grid-cols-4";

  return (
    <div>
      <div className="mb-4 flex items-center justify-between text-sm font-semibold">
        <span>
          Moves: <span className="tabular-nums">{moves}</span>
        </span>
        <span className="text-muted">{LEVELS[level].label}</span>
        <span>
          Time: <span className="tabular-nums">{formatTime(seconds)}</span>
        </span>
      </div>

      <div className={`mx-auto grid max-w-md gap-2 sm:gap-3 ${cols}`}>
        {cards.map((c) => {
          const isUp = flipped.includes(c.id) || matched.includes(c.id);
          const isMatched = matched.includes(c.id);
          return (
            <div key={c.id} className="flip-scene aspect-square">
              <button
                type="button"
                onClick={() => flip(c.id)}
                aria-label={isUp ? `Card ${c.id + 1}: ${c.symbol}${isMatched ? " (matched)" : ""}` : `Card ${c.id + 1}, face down`}
                className="flip-card relative h-full w-full"
                data-flipped={isUp}
              >
                <span className="flip-face absolute inset-0 flex items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-2 text-2xl font-bold text-white shadow">
                  ?
                </span>
                <span
                  className={`flip-face flip-back absolute inset-0 flex items-center justify-center rounded-xl border-2 text-3xl sm:text-4xl ${
                    isMatched ? "border-success bg-success/15" : "border-brand bg-surface"
                  }`}
                >
                  {c.symbol}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {won && (
        <div className="mt-6 rounded-2xl border border-border bg-surface-2 p-5 text-center" role="status">
          <p className="font-display text-2xl font-bold">🎉 Cleared in {moves} moves!</p>
          <p className="mt-1 text-muted">
            Time {formatTime(finalSeconds)}
            {newBest ? " · 🏅 New personal best!" : best ? ` · Best: ${best.moves} moves` : ""}
          </p>
          <div className="flex justify-center">
            <ShareButtons text={`I cleared Memory Match (${LEVELS[level].label}) in ${moves} moves and ${formatTime(finalSeconds)} 🃏 Can you beat it?`} title="Memory Match" />
          </div>
        </div>
      )}

      <div className="mt-6 flex justify-center gap-3">
        <button type="button" onClick={onExit} className="rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold hover:bg-surface-2">
          Change difficulty
        </button>
        <button type="button" onClick={onRestart} className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-contrast hover:opacity-90">
          Restart
        </button>
      </div>
    </div>
  );
}
