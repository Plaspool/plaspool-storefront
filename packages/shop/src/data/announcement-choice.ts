import { COMMERCE_API_BASE } from "./config";
import type { PublicBanner } from "./marketing";

/**
 * Which banner may show, and whether it still may.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * THREE RULES, ALL PURE, ALL HERE RATHER THAN IN THE COMPONENT, because a
 * component that decides while rendering is a decision a suite cannot reach
 * without a DOM — and this repo has no jsdom on purpose.
 *
 * ONE BANNER PER PAGE LOAD (spec D9): the first row that survives dismissal.
 * Rows arrive ordered, so this picks, it does not choose. Two competing modals
 * is a worse experience than a missed second message, and the top bar already
 * does exactly this (`announcement-bar.tsx:95` takes `const [banner] = banners`).
 *
 * DISMISSAL IS LOCAL AND PER BANNER ID (spec D6). No server write, so the
 * no-store route stays a pure read. The accepted cost is a shopper who closes it
 * on a phone and meets it again on a laptop.
 *
 * ONE KEY, NOT ONE PER BANNER. `intro-dismissed.ts` uses one key because it has
 * one thing to remember; a campaign-shaped feature has an unbounded number, and
 * keys that outlive their banners are the accumulation this design has to avoid.
 * The value is a JSON array, trimmed to the most recent MAX_DISMISSED.
 * ═══════════════════════════════════════════════════════════════════════════
 */
const DISMISSED_KEY = "plaspool:announcements-dismissed";
const MAX_DISMISSED = 20;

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

/** Reads as "nothing dismissed" on any failure, including a key holding
 *  garbage. `intro-dismissed.ts`'s doctrine: a storage exception is not
 *  evidence, and the popup coming back is the harmless error. */
export function dismissedBannerIds(): string[] {
  try {
    const raw = storage()?.getItem(DISMISSED_KEY);
    if (raw == null) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is string => typeof value === "string");
  } catch {
    return [];
  }
}

export function isDismissed(id: string): boolean {
  return dismissedBannerIds().includes(id);
}

/** Appends and trims to the newest MAX_DISMISSED. Writes rather than removing
 *  on an empty result, because an empty array and a missing key mean the same
 *  thing and one of them is fewer bytes.
 *
 *  Filter-then-append, not push: dismissing the same banner twice would
 *  otherwise store it twice, and re-dismissing an old one should make it the
 *  newest rather than leave it next to the eviction line.
 *
 *  The write — not the read — is what is wrapped, because Safari in private
 *  mode keeps the property and throws on `setItem`. A popup that throws on
 *  close takes the page down with it. */
export function dismissBanner(id: string): void {
  const store = storage();
  if (!store) return;
  const next = [...dismissedBannerIds().filter((value) => value !== id), id].slice(
    -MAX_DISMISSED,
  );
  try {
    store.setItem(DISMISSED_KEY, JSON.stringify(next));
  } catch {
    /* No answer is the safe answer: they see it again next visit. */
  }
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

/** The banner to show, or null. Rows arrive ordered; this picks, it does not
 *  sort. A banner with a null CTA is still a message, so the button is not a
 *  condition here.
 *
 *  `dismissed` defaults to a live read so the component can call this with one
 *  argument, and a caller that already knows the list — or a test, with no
 *  storage installed at all — can pass it in. */
export function pickBanner(
  banners: readonly PublicBanner[],
  dismissed: readonly string[] = dismissedBannerIds(),
): PublicBanner | null {
  return banners.find((banner) => !dismissed.includes(banner.id)) ?? null;
}
