"use client";

import { useState } from "react";
import { MOVIES } from "@/content/movies";
import { pickDaily, useToday } from "@/lib/daily";
import { MAX_ATTEMPTS, isCorrectGuess, normalizeTitle, titlePattern } from "@/lib/movie-logic";
import { parseJSON, readStored, useStored, writeStored } from "@/lib/storage";
import { ShareButtons } from "@/components/ShareButtons";
import { reportGameComplete } from "@/lib/game-tracking";

type Saved = { guesses: string[] };

export function GuessMovie() {
  const today = useToday();
  if (!today) return <p className="flex min-h-[44rem] items-start justify-center pt-10 text-muted sm:min-h-[40rem]">Loading today&apos;s puzzle…</p>;
  return <Puzzle key={today} today={today} />;
}

function Puzzle({ today }: { today: string }) {
  const puzzle = pickDaily(MOVIES, today, "movie", 1)[0];
  const storageKey = `pd:movie:${today}`;
  // Progress lives in storage, so a refresh never loses today's guesses.
  const guesses = parseJSON<Saved>(useStored(storageKey))?.guesses ?? [];
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");

  const solved = guesses.some((g) => isCorrectGuess(g, puzzle));
  const over = solved || guesses.length >= MAX_ATTEMPTS;
  const wrong = guesses.filter((g) => !isCorrectGuess(g, puzzle)).length;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const g = input.trim();
    if (!g) return setMessage("Type a movie title first.");
    if (guesses.some((x) => normalizeTitle(x) === normalizeTitle(g))) return setMessage("You already tried that one.");
    // Re-read storage so rapid double submits can't drop a guess.
    const current = parseJSON<Saved>(readStored(storageKey))?.guesses ?? [];
    writeStored(storageKey, JSON.stringify({ guesses: [...current, g] } satisfies Saved));
    if (isCorrectGuess(g, puzzle) || current.length + 1 >= MAX_ATTEMPTS) reportGameComplete("guess-the-movie"); // won or out of tries
    setInput("");
    setMessage("");
  }

  const squares = guesses.map((g) => (isCorrectGuess(g, puzzle) ? "🟩" : "🟥")).join("");
  const shareText = `Guess the Movie ${today} 🎬 ${solved ? guesses.length : "X"}/${MAX_ATTEMPTS} ${squares}`;

  return (
    <div>
      <div className="rounded-2xl bg-surface-2 p-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">Which movie is this?</p>
        <p className="mt-3 text-5xl leading-tight sm:text-6xl" role="img" aria-label="Emoji clue">
          {puzzle.emoji}
        </p>
      </div>

      <ul className="mt-4 space-y-1 text-sm text-muted" aria-label="Hints">
        <li>{wrong >= 2 || over ? `Genre: ${puzzle.genre}` : "🔒 Genre hint unlocks after 2 wrong guesses"}</li>
        <li>{wrong >= 3 || over ? `Released: ${puzzle.year}` : "🔒 Year hint unlocks after 3 wrong guesses"}</li>
        {wrong >= 4 || over ? (
          <li className="break-words font-mono text-base tracking-widest">{titlePattern(puzzle.title)}</li>
        ) : (
          <li>🔒 Letter pattern unlocks after 4 wrong guesses</li>
        )}
      </ul>

      <ol className="mt-5 space-y-2" aria-label="Your guesses">
        {Array.from({ length: MAX_ATTEMPTS }, (_, i) => {
          const g = guesses[i];
          const ok = g !== undefined && isCorrectGuess(g, puzzle);
          return (
            <li
              key={i}
              className={`flex min-h-11 items-center justify-between rounded-xl border-2 px-4 py-2 text-sm font-medium ${
                g === undefined ? "border-dashed border-border text-muted" : ok ? "border-success bg-success/15" : "border-danger bg-danger/10"
              }`}
            >
              <span>{g ?? `Guess ${i + 1}`}</span>
              {g !== undefined && <span aria-label={ok ? "Correct" : "Wrong"}>{ok ? "✅" : "❌"}</span>}
            </li>
          );
        })}
      </ol>

      {!over ? (
        <form onSubmit={submit} className="mt-5">
          <label htmlFor="movie-guess" className="sr-only">
            Your guess
          </label>
          <div className="flex gap-2">
            <input
              id="movie-guess"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type the movie title…"
              autoComplete="off"
              maxLength={80}
              className="h-12 min-w-0 flex-1 rounded-xl border-2 border-border bg-surface px-4 focus:border-brand"
            />
            <button type="submit" className="h-12 rounded-xl bg-brand px-6 font-bold text-brand-contrast hover:opacity-90">
              Guess
            </button>
          </div>
          <p role="status" aria-live="polite" className="mt-2 h-5 text-sm text-danger">
            {message}
          </p>
        </form>
      ) : (
        <div className="mt-6 rounded-2xl border border-border bg-surface-2 p-5 text-center" role="status">
          <p className="font-display text-2xl font-bold">{solved ? `🎉 Correct in ${guesses.length}!` : "😅 Out of guesses"}</p>
          <p className="mt-1 text-muted">
            The answer was <strong className="text-foreground">{puzzle.title}</strong> ({puzzle.year})
          </p>
          <div className="flex justify-center">
            <ShareButtons text={shareText} title="Guess the Movie" />
          </div>
          <p className="mt-3 text-sm text-muted">Come back tomorrow for a new puzzle.</p>
        </div>
      )}
    </div>
  );
}
