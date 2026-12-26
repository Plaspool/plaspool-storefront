import { COMMERCE_API_BASE } from "./config";
import { canonicalPath } from "./currency-routing";
import type { PopupSettings, PublicBanner } from "./marketing";

// Written by the shop before showings were counted. Still read, so nobody gets an old popup again.
const DISMISSED_KEY = "plaspool:announcements-dismissed";

/**
 * `imageUrl`'s rule, spelled a second time.
 *
 * `data/api.ts` owns this rewrite and every server component calls it. This
 * module cannot: `api.ts` is the catalogue client, over a thousand lines that
 * belong in the server bundle, and pulling it into a client component for one
 * regular expression is the trade `checkout/add-ons.ts:276-295` already weighed
 * and declined for the same reason — `addOnImageSrc` there is this function's
 * third spelling, and it is character-for-character the same body.
 *
 * BE EXACTLY AS THOSE TWO ARE, INCLUDING THE FALLBACK. The unrecognised-path
 * branch prefixes `COMMERCE_API_BASE` rather than returning the path, because a
 * bare relative path would resolve against the STOREFRONT and 404 where the API
 * origin would at least have answered. Copying the shape but "improving" the
 * fallback is how the three drift.
 *
 * ═══ NOTHING TESTS THE PARITY, SO THE READING IS THE CHECK ═══
 * A fallback changed in only one of the three is invisible until a picture 404s
 * in production. Before editing the four lines below, read `api.ts#imageUrl` and
 * `addOnImageSrc`: they are supposed to stay identical.
 */
const IMAGE_PATH = /^\/api\/public\/images\/([A-Za-z0-9_-]+)$/;

export function popupImageSrc(path: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  const id = IMAGE_PATH.exec(path)?.[1];
  return id ? `/images/shop/${id}` : `${COMMERCE_API_BASE}${path}`;
}

/** `globalThis` rather than `window`, for the reason `intro-dismissed.ts:16-21`
 *  gives: it makes the SSR path and the test path the same path, so "no storage
 *  at all" is a real branch here rather than one that only happens in production. */
function storage(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    /* Accessing the property itself can throw where site data is blocked. */
    return undefined;
  }
}

const SEEN_KEY = "plaspool:popups-seen";
const VISIT_KEY = "plaspool:popups-this-visit";
const MAX_REMEMBERED = 50;
const HOUR = 3_600_000;

interface Seen {
  shown: number;
  at: number;
  clicked?: boolean;
}

const DEFAULTS: PopupSettings = {
  template: "picture_left",
  times: 1,
  gapHours: 24,
  countBy: "device",
  delaySeconds: 0,
  pages: "all",
};

export function popupOf(banner: PublicBanner): PopupSettings {
  return { ...DEFAULTS, ...banner.popup };
}

function readJson<T>(store: Storage | undefined, key: string, fallback: T): T {
  try {
    return (JSON.parse(store?.getItem(key) ?? "null") as T | null) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(store: Storage | undefined, key: string, value: unknown): void {
  try {
    store?.setItem(key, JSON.stringify(value));
  } catch {
    // Full or blocked storage: the popup may show once more, which is harmless.
  }
}

function visit(): Storage | undefined {
  try {
    return globalThis.sessionStorage ?? undefined;
  } catch {
    return undefined;
  }
}

function seenOf(id: string): Seen | undefined {
  const seen = readJson<Record<string, Seen>>(storage(), SEEN_KEY, {})[id];
  if (seen) return seen;
  // Popups closed before showings were counted.
  return readJson<string[]>(storage(), DISMISSED_KEY, []).includes(id) ? { shown: 1, at: 0 } : undefined;
}

function remember(id: string, next: Seen): void {
  const all = { ...readJson<Record<string, Seen>>(storage(), SEEN_KEY, {}), [id]: next };
  const kept = Object.entries(all)
    .sort(([, a], [, z]) => z.at - a.at)
    .slice(0, MAX_REMEMBERED);
  writeJson(storage(), SEEN_KEY, Object.fromEntries(kept));
}

export function countShowing(id: string): void {
  remember(id, { shown: (seenOf(id)?.shown ?? 0) + 1, at: Date.now() });
  writeJson(visit(), VISIT_KEY, [...readJson<string[]>(visit(), VISIT_KEY, []), id]);
}

export function countClick(id: string): void {
  remember(id, { shown: seenOf(id)?.shown ?? 1, at: Date.now(), clicked: true });
}

function mayShow(banner: PublicBanner): boolean {
  const rule = popupOf(banner);
  if (readJson<string[]>(visit(), VISIT_KEY, []).includes(banner.id)) return false;
  const seen = seenOf(banner.id);
  if (!seen) return true;
  if (seen.clicked) return false;
  if (rule.times !== null && seen.shown >= rule.times) return false;
  return Date.now() - seen.at >= rule.gapHours * HOUR;
}

function onPage(banner: PublicBanner, pathname: string): boolean {
  const { pages } = popupOf(banner);
  const path = canonicalPath(pathname);
  if (pages === "home") return path === "/" || path === "/store";
  if (pages === "products") return path.startsWith("/store/products/");
  return true;
}

/** The first popup, highest order first, that this page and this person may still get. */
export function pickBanner(banners: readonly PublicBanner[], pathname: string): PublicBanner | null {
  return banners.find((banner) => onPage(banner, pathname) && mayShow(banner)) ?? null;
}

/** Checkout, and anything under it. `/checkout` and `/checkout/complete` are the
 *  only two routes that exist today — there is deliberately no currency-prefixed
 *  mirror (`currency-routing.ts:122-129`: a cart's currency is read off the cart,
 *  never off the URL), so this is NOT a locale concern.
 *
 *  The test is a SEGMENT check rather than a prefix because the payment form owns
 *  every path under it: `pathname.split("/").includes("checkout")` still holds the
 *  day a `/checkout/receipt` or `/checkout/failed` is added, and a modal opening
 *  over a card form is the one place this feature can cost a sale.
 *
 *  It also means `/store/checkout-notes` is NOT suppressed — a slug that merely
 *  starts with the word is a page, not the payment form. The rule is named here
 *  so nobody "fixes" this into `startsWith` later. */
export function suppressesPopup(pathname: string): boolean {
  return pathname.split("/").includes("checkout");
}
