/**
 * Reports finished games to the database so they count towards the referral reward.
 *
 * Fire-and-forget: a game never waits for this, never shows an error because of it, and keeps working
 * exactly as before when the visitor isn't signed in, storage is blocked, or the network is down.
 * The browser only says "this game was finished"; public.record_play() decides what that is worth
 * (it is idempotent per user and game, and all rewards are computed in the database).
 *
 *  - Signed-out visitors: nothing happens (no SDK download, no request). We look for a saved session
 *    in localStorage first, which is free.
 *  - Temporary failures retry with a short back-off, then the play stays in a small saved queue and is
 *    retried the next time a game finishes or the dashboard opens.
 *  - Final answers (not signed in, unknown game) drop the play instead of retrying forever.
 */
import { getSupabase, isAuthConfigured } from "./supabase";

export const GAME_SLUGS = ["daily-brain-quiz", "guess-the-movie", "memory-match"] as const;
export type GameSlug = (typeof GAME_SLUGS)[number];

export const RETRY_DELAYS_MS = [0, 3000, 10000] as const;
const PENDING_KEY = "pd-plays-pending";
const SENT_KEY = "pd-plays-sent";

export type PlayClient = {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: unknown }>;
};

export type PlayStore = {
  readPending(uid: string): GameSlug[];
  writePending(uid: string, games: GameSlug[]): void;
  readSent(uid: string): GameSlug[];
  addSent(uid: string, game: GameSlug): void;
};

export const isGameSlug = (v: unknown): v is GameSlug => typeof v === "string" && (GAME_SLUGS as readonly string[]).includes(v);

/** "drop": the server said this can never work (stop retrying). "retry": anything else. */
export function classifyPlayError(error: unknown): "drop" | "retry" {
  const code = error && typeof error === "object" ? (error as { code?: unknown }).code : undefined;
  return code === "28000" || code === "22023" ? "drop" : "retry";
}

function uniq(games: GameSlug[]): GameSlug[] {
  return GAME_SLUGS.filter((g) => games.includes(g));
}

/**
 * Sends each pending game, retrying temporary failures. Returns the games still pending afterwards.
 * Pure apart from the injected client / store / sleep, so it can be tested without a browser.
 */
export async function processPlays(opts: {
  client: PlayClient;
  uid: string;
  store: PlayStore;
  sleep: (ms: number) => Promise<void>;
  delays?: readonly number[];
}): Promise<GameSlug[]> {
  const { client, uid, store, sleep } = opts;
  const delays = opts.delays ?? RETRY_DELAYS_MS;
  for (const game of store.readPending(uid)) {
    for (let attempt = 0; attempt < delays.length; attempt++) {
      if (delays[attempt] > 0) await sleep(delays[attempt]);
      let outcome: "ok" | "drop" | "retry";
      try {
        const { error } = await client.rpc("record_play", { p_game: game });
        outcome = error ? classifyPlayError(error) : "ok";
      } catch {
        outcome = "retry";
      }
      if (outcome === "retry") continue;
      if (outcome === "ok") store.addSent(uid, game);
      store.writePending(uid, store.readPending(uid).filter((g) => g !== game)); // ok or drop: no longer pending
      break;
    }
  }
  return store.readPending(uid);
}

// ---------------------------------------------------------------------------------------------
// Browser wiring
// ---------------------------------------------------------------------------------------------

function readList(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

const browserStore: PlayStore = {
  readPending: (uid) => {
    const v = readList(PENDING_KEY) as { uid?: unknown; games?: unknown } | null;
    return v && v.uid === uid && Array.isArray(v.games) ? uniq(v.games.filter(isGameSlug)) : [];
  },
  writePending: (uid, games) => {
    try {
      localStorage.setItem(PENDING_KEY, JSON.stringify({ uid, games: uniq(games) })); // belongs to one user
    } catch {
      /* storage blocked: the retries in this visit still run */
    }
  },
  readSent: (uid) => {
    const v = readList(SENT_KEY) as { uid?: unknown; games?: unknown } | null;
    return v && v.uid === uid && Array.isArray(v.games) ? uniq(v.games.filter(isGameSlug)) : [];
  },
  addSent: (uid, game) => {
    try {
      const games = uniq([...browserStore.readSent(uid), game]);
      localStorage.setItem(SENT_KEY, JSON.stringify({ uid, games })); // one user at a time: a new user starts a fresh list
    } catch {
      /* ignore */
    }
  },
};

/** Cheap check, no SDK: does this browser hold a saved Supabase session? */
function hasSavedSession(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && /^sb-.+-auth-token$/.test(k)) return true;
    }
  } catch {
    /* blocked */
  }
  return false;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
let chain: Promise<unknown> = Promise.resolve(); // runs one at a time so two finishes can't send the same play twice

async function run(retry: boolean): Promise<void> {
  if (!isAuthConfigured() || typeof window === "undefined" || !hasSavedSession()) return;
  const sb = await getSupabase();
  const { data } = await sb.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) return;
  await processPlays({ client: sb, uid, store: browserStore, sleep, delays: retry ? RETRY_DELAYS_MS : [0] });
}

/** Call when the player finishes a game. Returns immediately; never throws; never blocks the game. */
export function reportGameComplete(game: GameSlug): void {
  try {
    if (!isAuthConfigured() || typeof window === "undefined" || !hasSavedSession()) return; // signed out: free
    // Needs the user id to skip already-confirmed plays, so look it up inside the queued job.
    chain = chain
      .then(async () => {
        if (!hasSavedSession()) return;
        const sb = await getSupabase();
        const { data } = await sb.auth.getSession();
        const uid = data.session?.user.id;
        if (!uid) return;
        if (!browserStore.readSent(uid).includes(game)) browserStore.writePending(uid, [...browserStore.readPending(uid), game]);
        await processPlays({ client: sb, uid, store: browserStore, sleep });
      })
      .catch(() => {
        /* e.g. the SDK failed to download: the play (if queued) stays queued */
      });
  } catch {
    /* never affect the game */
  }
}

/** Tries saved unsent plays once (no waiting between attempts). Used by the dashboard before loading numbers. */
export function flushPendingPlays(): Promise<void> {
  if (!readList(PENDING_KEY)) return Promise.resolve(); // nothing saved
  chain = chain.then(() => run(false)).catch(() => {});
  return chain as Promise<void>;
}
