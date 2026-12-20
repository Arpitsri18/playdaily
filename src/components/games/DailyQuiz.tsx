"use client";

import { useMemo, useState } from "react";
import { QUESTIONS } from "@/content/questions";
import { pickDaily, useToday } from "@/lib/daily";
import { parseJSON, useStored, writeStored } from "@/lib/storage";
import { ShareButtons } from "@/components/ShareButtons";
import { reportGameComplete } from "@/lib/game-tracking";

const COUNT = 5;
type Saved = { results: boolean[] };

function verdict(score: number) {
  if (score === COUNT) return "Perfect! 🏆";
  if (score >= 4) return "Brilliant! 🔥";
  if (score >= 3) return "Nice work! 👏";
  if (score >= 1) return "Not bad, come back tomorrow! 💪";
  return "Tough day. Tomorrow's a fresh start! 🌱";
}

export function DailyQuiz() {
  const today = useToday();
  if (!today) return <p className="flex min-h-[20rem] items-start justify-center pt-10 text-muted">Loading today&apos;s quiz…</p>;
  return <Quiz key={today} today={today} />;
}

function Quiz({ today }: { today: string }) {
  const questions = useMemo(() => pickDaily(QUESTIONS, today, "quiz", COUNT), [today]);
  const storageKey = `pd:quiz:${today}`;
  const saved = parseJSON<Saved>(useStored(storageKey));

  const [playing, setPlaying] = useState(false);
  const [replay, setReplay] = useState(false);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [lastResults, setLastResults] = useState<boolean[] | null>(null);

  const start = (isReplay: boolean) => {
    setReplay(isReplay);
    setIdx(0);
    setPicked(null);
    setResults([]);
    setLastResults(null);
    setPlaying(true);
  };

  const choose = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
  };

  const next = () => {
    const q = questions[idx];
    const all = [...results, picked === q.answer];
    if (idx + 1 < questions.length) {
      setResults(all);
      setIdx(idx + 1);
      setPicked(null);
    } else {
      if (!replay) writeStored(storageKey, JSON.stringify({ results: all } satisfies Saved));
      setLastResults(all);
      setPlaying(false);
      reportGameComplete("daily-brain-quiz"); // fire-and-forget; no effect when signed out
    }
  };

  // ---- Playing ----
  if (playing) {
    const q = questions[idx];
    const answered = picked !== null;
    return (
      <div>
        <div className="mb-4 flex items-center justify-between text-sm font-semibold text-muted">
          <span>
            Question {idx + 1} of {questions.length}
          </span>
          <span>Score: {results.filter(Boolean).length}</span>
        </div>
        <div className="mb-6 h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
          <div className="h-full rounded-full bg-gradient-to-r from-brand to-brand-2 transition-all" style={{ width: `${(idx / questions.length) * 100}%` }} />
        </div>
        <h2 className="font-display text-xl font-bold sm:text-2xl">{q.text}</h2>
        <div className="mt-5 grid gap-3" role="group" aria-label="Answer options">
          {q.options.map((opt, i) => {
            const isRight = i === q.answer;
            const isPicked = i === picked;
            let style = "border-border bg-surface hover:border-brand hover:bg-surface-2";
            if (answered && isRight) style = "border-success bg-success/15";
            else if (answered && isPicked) style = "border-danger bg-danger/15";
            else if (answered) style = "border-border bg-surface opacity-60";
            return (
              <button
                key={opt}
                type="button"
                disabled={answered}
                onClick={() => choose(i)}
                className={`flex min-h-12 items-center justify-between rounded-xl border-2 px-4 py-3 text-left font-medium transition ${style}`}
              >
                <span>{opt}</span>
                {answered && isRight && <span aria-label="Correct">✅</span>}
                {answered && isPicked && !isRight && <span aria-label="Wrong">❌</span>}
              </button>
            );
          })}
        </div>
        <div className="mt-5 min-h-12" aria-live="polite">
          {answered && (
            <button type="button" onClick={next} className="rounded-full bg-brand px-6 py-3 font-bold text-brand-contrast transition hover:opacity-90">
              {idx + 1 < questions.length ? "Next question →" : "See my results"}
            </button>
          )}
        </div>
      </div>
    );
  }

  // ---- Result (just finished, or already played today) ----
  const finalResults = lastResults ?? saved?.results ?? null;
  if (finalResults) {
    const score = finalResults.filter(Boolean).length;
    const grid = finalResults.map((r) => (r ? "🟩" : "🟥")).join("");
    const text = `I scored ${score}/${COUNT} on today's Daily Brain Quiz 🧠 ${grid} Can you beat me?`;
    return (
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-muted">{replay && lastResults ? "Practice round" : "Today's score"}</p>
        <p className="mt-2 font-display text-6xl font-extrabold">
          {score}
          <span className="text-3xl text-muted">/{COUNT}</span>
        </p>
        <p className="mt-2 text-lg font-semibold">{verdict(score)}</p>
        <p className="mt-3 text-3xl tracking-widest" aria-label={`${score} correct out of ${COUNT}`}>
          {grid}
        </p>
        <div className="flex justify-center">
          <ShareButtons text={text} title="Daily Brain Quiz" />
        </div>
        <button type="button" onClick={() => start(true)} className="mt-4 rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold hover:bg-surface-2">
          Play again for practice
        </button>
        <p className="mt-3 text-sm text-muted">A brand-new quiz unlocks tomorrow.</p>
      </div>
    );
  }

  // ---- Intro ----
  return (
    <div className="text-center">
      <p className="text-5xl" aria-hidden="true">🧠</p>
      <h2 className="mt-3 font-display text-2xl font-bold">Ready for today&apos;s quiz?</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">
        {COUNT} general-knowledge questions. Everyone gets the same quiz today, so compare your score with friends!
      </p>
      <button type="button" onClick={() => start(false)} className="mt-6 rounded-full bg-brand px-8 py-3 text-lg font-bold text-brand-contrast transition hover:opacity-90">
        Start quiz
      </button>
    </div>
  );
}
