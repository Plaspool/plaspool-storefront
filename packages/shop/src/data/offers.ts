import { shopFetch } from "./http";
import { COMMERCE_API_BASE } from "./config";
import type { ProductOffer } from "./marketing";

/** What this shopper can have on this product. Null when it cannot be read. */
export async function readMyOffers(slug: string): Promise<ProductOffer[] | null> {
  try {
    const res = await shopFetch(
      `${COMMERCE_API_BASE}/api/marketing/me/offers?product=${encodeURIComponent(slug)}`,
      { credentials: "include" },
    );
    return res.ok ? (((await res.json()) as { offers?: ProductOffer[] }).offers ?? []) : null;
  } catch {
    return null;
  }
}

export type ClaimResult = "claimed" | "sign_in" | "failed";

export async function claimOffer(key: string): Promise<ClaimResult> {
  try {
    const res = await shopFetch(
      `${COMMERCE_API_BASE}/api/marketing/me/promotions/${encodeURIComponent(key)}/apply`,
      {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: "{}",
      },
    );
    if (res.status === 401) return "sign_in";
    const body = (await res.json().catch(() => ({}))) as {
      grant?: { status: string };
      error?: string;
      status?: string;
    };
    const status = res.ok ? body.grant?.status : body.error === "already_granted" ? body.status : null;
    return status === "approved" ? "claimed" : "failed";
  } catch {
    return "failed";
  }
}

export interface MyGift {
  id: string;
  kind: "discount" | "product" | "points";
  label: string;
  expiresAt: number | null;
}

export async function readMyGifts(): Promise<MyGift[]> {
  try {
    const res = await shopFetch(`${COMMERCE_API_BASE}/api/shop/me/gifts`, { credentials: "include" });
    return res.ok ? (((await res.json()) as { gifts?: MyGift[] }).gifts ?? []) : [];
  } catch {
    return [];
  }
}
