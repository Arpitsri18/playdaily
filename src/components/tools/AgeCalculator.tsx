"use client";

import { useState } from "react";
import { calculateAge, parseDateInput, type Age } from "@/lib/tools-logic";

// Clock read is isolated here and only used from the click handler.
const getToday = () => new Date();

export function AgeCalculator() {
  const [value, setValue] = useState("");
  const [age, setAge] = useState<Age | null>(null);
  const [error, setError] = useState("");

  function calculate(e: React.FormEvent) {
    e.preventDefault();
    const birth = parseDateInput(value);
    if (!birth) {
      setAge(null);
      return setError("Please enter a valid date of birth.");
    }
    const result = calculateAge(birth, getToday());
    if (!result) {
      setAge(null);
      return setError("That date is in the future. Please check your date of birth.");
    }
    setError("");
    setAge(result);
  }

  return (
    <div>
      <form onSubmit={calculate} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="dob" className="mb-1 block text-sm font-semibold">Date of birth</label>
          <input id="dob" type="date" value={value} onChange={(e) => setValue(e.target.value)} className="h-12 w-full rounded-xl border-2 border-border bg-surface px-4 focus:border-brand" />
        </div>
        <button type="submit" className="h-12 rounded-xl bg-brand px-6 font-bold text-brand-contrast hover:opacity-90">Calculate age</button>
      </form>
      <p role="alert" className="mt-2 min-h-5 text-sm text-danger">{error}</p>

      {age && (
        <div className="mt-4 rounded-2xl bg-surface-2 p-5" role="status">
          <p className="text-sm font-semibold text-muted">You are</p>
          <p className="font-display text-3xl font-extrabold sm:text-4xl">
            {age.years} <span className="text-lg font-semibold text-muted">years</span> {age.months} <span className="text-lg font-semibold text-muted">months</span> {age.days} <span className="text-lg font-semibold text-muted">days</span>
          </p>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-surface p-3"><dt className="text-muted">Total days lived</dt><dd className="text-lg font-bold">{age.totalDays.toLocaleString()}</dd></div>
            <div className="rounded-xl bg-surface p-3"><dt className="text-muted">Next birthday</dt><dd className="text-lg font-bold">{age.daysToBirthday === 0 ? "Today! 🎉" : `in ${age.daysToBirthday} days (${age.nextBirthdayWeekday})`}</dd></div>
          </dl>
        </div>
      )}
    </div>
  );
}
