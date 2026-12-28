import { shopFetch } from "./http";
import { COMMERCE_API_BASE } from "./config";
import type { BannerPlacement, PublicBanner } from "./marketing";

/**
 * The signed-in shopper's own banners — `GET /api/marketing/me/banners`.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * `/api/marketing`, not `/api/public/marketing`, and not `/api/shop`. The
 * targeted read varies by cookie, so it cannot live on the cookieless route the
 * edge caches (the public banner read answers `public, s-maxage=60`); and the
 * router belongs to marketing, which the composition root hands a customer
 * resolver rather than importing one. `points-api.ts` argues the same prefix
 * choice at length — read its header first, this file is that file's shape.
 *
 * THIS IS THE CLIENT HALF. `marketing.ts` fetches with
 * `next: { revalidate }`, which is a server option, and this module is bundled
 * into the browser. The types travel between them — hence `import type`, which
 * leaves nothing to pull across the boundary at all; the fetches do not.
 *
 * NEVER THROWS, and `[]` is the answer to everything: 401 (a guest, which is
 * most traffic), 500, a timeout, a body that is not JSON. A marketing service
 * having a bad day must not take a shop page down, and the degraded state of a
 * popup is no popup. There is no error UI, because there is nothing a shopper
 * could do about a promotion they were not shown.
 * ═══════════════════════════════════════════════════════════════════════════
 */
export async function listMyBanners(
  placement: BannerPlacement,
): Promise<PublicBanner[]> {
  try {
    const res = await shopFetch(
      `${COMMERCE_API_BASE}/api/marketing/me/banners?placement=${placement}`,
      { credentials: "include" },
    );
    if (!res.ok) return [];
    const body = (await res.json()) as { banners?: PublicBanner[] };
    /* THE RE-SORT IS DELIBERATE DUPLICATION of `listBanners`'s own sort, and it
       should stay rather than trusting the wire order: the popup must not show a
       different `banners[0]` from the one the admin's status chip calls Live, and
       a client that trusts a server's `ORDER BY` is a client that changes its mind
       the day that `ORDER BY` gains a `created_at` tie-break. Sorting an
       already-sorted list is free; a modal disagreeing with the screen that
       configured it is not. */
    return [...(body.banners ?? [])].sort((a, b) => b.priority - a.priority);
  } catch {
    return [];
  }
}

/** Counts a showing or a click for a signed-in customer, across all their devices. */
export function reportBannerSeen(id: string, clicked: boolean): void {
  void fetch(`${COMMERCE_API_BASE}/api/marketing/me/banners/${encodeURIComponent(id)}/seen`, {
    method: "POST",
    credentials: "include",
    keepalive: true,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ clicked }),
  }).catch(() => undefined);
}
