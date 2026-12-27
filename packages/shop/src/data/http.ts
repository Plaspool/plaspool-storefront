const READ_MS = 12_000;
const WRITE_MS = 45_000;
const SERVER_MS = 8_000;
const HICCUP: ReadonlySet<number> = new Set([502, 503, 504]);

let lastBad = 0;

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms + Math.random() * ms));

export function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/** True when what came back is a proxy's or a parked domain's page and not our API. */
function notOurs(res: Response): boolean {
  if (res.status === 429 || res.status === 204) return false;
  return (res.headers?.get?.("content-type") ?? "").includes("text/html");
}

/**
 * `fetch` for the browser, with an end to it. A read that hits a hiccup is asked once more. A
 * write is sent exactly once, because a lost answer does not mean a lost order.
 */
export async function shopFetch(url: string | URL, init: RequestInit = {}): Promise<Response> {
  const read = (init.method ?? "GET").toUpperCase() === "GET";
  for (let attempt = 1; ; attempt += 1) {
    const last = !read || attempt === 2;
    const ours = new AbortController();
    const outer = init.signal;
    const stop = () => ours.abort();
    if (outer?.aborted) stop();
    outer?.addEventListener("abort", stop, { once: true });
    const timer = setTimeout(stop, read ? READ_MS : WRITE_MS);
    try {
      const res = await fetch(url, { ...init, signal: ours.signal });
      if (last || !HICCUP.has(res.status)) {
        if (notOurs(res)) throw new TypeError("not our API");
        if (isDown(res.status)) lastBad = res.status;
        return res;
      }
    } catch (err) {
      if (!outer?.aborted) lastBad = 0;
      if (last || outer?.aborted || isOffline()) throw err;
    } finally {
      clearTimeout(timer);
    }
    await pause(400);
  }
}

/**
 * `fetch` for a server render: a deadline and one more try. The deadline is a race and not a
 * signal, since a signal switches off the framework's sharing of identical reads.
 */
export async function serverFetch(url: string | URL, init?: RequestInit): Promise<Response> {
  for (let attempt = 1; ; attempt += 1) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const res = await Promise.race([
        fetch(url, init),
        new Promise<never>((_, fail) => {
          timer = setTimeout(() => fail(new Error("timed out")), SERVER_MS);
        }),
      ]);
      if (attempt === 2 || !HICCUP.has(res.status)) return res;
    } catch (err) {
      if (attempt === 2) throw err;
    } finally {
      clearTimeout(timer);
    }
    await pause(200);
  }
}

/** The API answering for itself badly, or not answering. A 400 or a 403 is an answer. */
export function isDown(status: number): boolean {
  return status === 0 || status === 429 || status >= 500;
}

export type Trouble = "offline" | "unreachable" | "busy" | "broken";

export function troubleOf(status: number): Trouble {
  if (isOffline()) return "offline";
  if (status === 429 || status === 503) return "busy";
  return status >= 500 ? "broken" : "unreachable";
}

export const TROUBLE_WORDS: Record<Trouble, { title: string; body: string }> = {
  offline: { title: "You're offline", body: "Check your connection. Everything will still be here when you're back." },
  unreachable: { title: "We can't reach the shop", body: "It may just be a slow connection. Give it a moment and try again." },
  busy: { title: "The shop is very busy", body: "Lots of people are here right now. Give it a minute and try again." },
  broken: { title: "Something went wrong on our side", body: "It's not you. Give it a few minutes and try again." },
};

/** Words for the request that just failed, for screens that only know that it did. */
export function troubleNow(): { title: string; body: string } {
  return TROUBLE_WORDS[troubleOf(lastBad)];
}

export function troubleText(): string {
  const { title, body } = troubleNow();
  return `${title}. ${body}`;
}
