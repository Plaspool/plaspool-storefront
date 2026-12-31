import { COMMERCE_API_BASE } from "./config";
import { readDevice } from "./device";
import { shopFetch } from "./http";

export interface AffiliateProgramme {
  open: boolean;
  pointsPerOrder: number;
  pointValueMinor: number;
  minOrderMinor?: number;
  /** Absent on an API that only pays by the order. */
  earnBy?: "order" | "spend";
  stepMinor?: number;
  pointsPerStep?: number;
  maxPoints?: number | null;
  friendPercentBps?: number;
  friendMinOrderMinor?: number;
  friendMaxOffMinor?: number | null;
  minItems: number;
  tiers: { fromMinor: number; percentBps: number }[];
}

export interface AffiliateEntry {
  id: string;
  kind: "sale" | "voucher" | "payout" | "payout_return" | "manual";
  points: number;
  state: "ready" | "waiting" | "cancelled";
  note: string | null;
  voucherCode: string | null;
  voucherUsed: boolean;
  createdAt: number;
}

export interface AffiliateAccount {
  settings: AffiliateProgramme & { minPayoutPoints: number; minOrderMinor: number };
  affiliate: { balance: number; waiting: number; earned: number; orders: number };
  link: string;
  entries: AffiliateEntry[];
  payouts: { id: string; amountMinor: number; status: "requested" | "paid" | "declined" }[];
}

const BASE = `${COMMERCE_API_BASE}/api/marketing/me/affiliate`;

/** So an affiliate's own phone is never counted as somebody they invited. */
export function rememberMyDevice(): void {
  void shopFetch(`${BASE}/device`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(readDevice()),
  }).catch(() => undefined);
}

/** `null` for anyone who is not an affiliate, a signed-out visitor included. */
export async function readAffiliate(): Promise<AffiliateAccount | null> {
  try {
    const res = await shopFetch(BASE, { credentials: "include" });
    return res.ok ? ((await res.json()) as AffiliateAccount) : null;
  } catch {
    return null;
  }
}

type Result<T> = { ok: true; value: T } | { ok: false; message: string };

const REFUSED: Record<string, string> = {
  not_enough_points: "You don’t have that many points ready.",
  payout_waiting: "You already asked for a payout. We’ll pay that one first.",
  try_again: "Something else changed your points. Please try again.",
};

async function send<T>(path: string, body: unknown, read: (body: never) => T): Promise<Result<T>> {
  try {
    const res = await shopFetch(`${BASE}${path}`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const answer = (await res.json().catch(() => ({}))) as { operation?: string; error?: string };
    if (res.ok) return { ok: true, value: read(answer as never) };
    if (res.status === 401) return { ok: false, message: "Please sign in again." };
    const known = REFUSED[answer.operation ?? ""] ?? REFUSED[answer.error ?? ""];
    if (known) return { ok: false, message: known };
    if (res.status === 400) return { ok: false, message: "Please check what you typed and try again." };
  } catch {
    return { ok: false, message: "We lost the connection. Check your history before trying again." };
  }
  return { ok: false, message: "That didn’t go through. Please try again." };
}

export const swapForFilament = (points: number) =>
  send("/voucher", { points }, (b: { voucher: { code: string; amountMinor: number } }) => b.voucher);

export const askForPayout = (body: { points: number; bankName: string; accountNumber: string; accountName: string }) =>
  send("/payout", body, () => null);
