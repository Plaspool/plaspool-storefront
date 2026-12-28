import { cache } from "react";
import type { Metadata } from "next";
import { COMMERCE_API_BASE, MARKETING_REVALIDATE, MARKETING_TAG } from "../data/config";
import type { PrintSettings } from "./prints-api";

type Launch = Pick<PrintSettings, "launched" | "enabled">;

const HIDDEN: Launch = { launched: false, enabled: false };
const LAST_KEY = "plaspool:print-launch";

interface Store {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

/* Where OpenNext keeps the Worker's bindings. Absent in `next dev` and during a build. */
const store = () =>
  (globalThis as unknown as Record<symbol, { env?: { NEXT_INC_CACHE_KV?: Store } } | undefined>)[
    Symbol.for("__cloudflare-context__")
  ]?.env?.NEXT_INC_CACHE_KV;

let saved: string | null = null;

/** Written only when it changes, because the free plan allows 1,000 writes a day. */
async function remember(launch: Launch): Promise<void> {
  const next = JSON.stringify(launch);
  const kv = store();
  if (!kv || saved === next) return;
  try {
    if ((await kv.get(LAST_KEY)) !== next) await kv.put(LAST_KEY, next);
    saved = next;
  } catch {
    // The next read tries again.
  }
}

async function lastKnown(): Promise<Launch> {
  try {
    const held = await store()?.get(LAST_KEY);
    return held ? (JSON.parse(held) as Launch) : HIDDEN;
  } catch {
    return HIDDEN;
  }
}

/** The one place that decides whether the shop shows 3D printing. If we can't tell, the last answer stands. */
export const readLaunch = cache(async (): Promise<Launch> => {
  try {
    const res = await fetch(`${COMMERCE_API_BASE}/api/public/shop/print-settings`, {
      next: { revalidate: MARKETING_REVALIDATE, tags: [MARKETING_TAG] },
    });
    if (!res.ok) throw new Error(`print settings ${res.status}`);
    const { settings } = (await res.json()) as { settings: PrintSettings };
    const launch = { launched: settings.launched === true, enabled: settings.enabled === true };
    await remember(launch);
    return launch;
  } catch {
    return lastKnown();
  }
});

export async function printsVisible(): Promise<boolean> {
  return (await readLaunch()).launched;
}

/** So a hidden page's 404 does not carry the page's own title. */
export const metadataWhenVisible = (metadata: Metadata) => async (): Promise<Metadata> =>
  (await printsVisible()) ? metadata : { title: "Page not found", robots: { index: false } };
