// Plain GET form: works without JavaScript and is crawlable. Results are on /search.
export function SearchBar({ className = "" }: { className?: string }) {
  return (
    <form action="/search" method="get" role="search" className={className}>
      <label htmlFor="site-search" className="sr-only">
        Search games, quizzes and tools
      </label>
      <div className="relative">
        <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          id="site-search"
          name="q"
          type="search"
          placeholder="Search games, quizzes, tools…"
          autoComplete="off"
          className="h-10 w-full rounded-full border border-border bg-surface pl-9 pr-4 text-sm placeholder:text-muted focus:border-brand"
        />
      </div>
    </form>
  );
}
