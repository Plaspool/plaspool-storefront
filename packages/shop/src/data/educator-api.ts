import { shopFetch } from "./http";
import { COMMERCE_API_BASE } from "./config";

export interface EducatorQuestion {
  key: string;
  label: string;
  kind: string;
  required: boolean;
}

export type EducatorStatus = "pending" | "approved" | "rejected" | "suspended";

export interface EducatorProgram {
  /** Null when the shop is not taking applications. */
  key: string | null;
  questions: EducatorQuestion[];
  status: EducatorStatus | null;
}

const BASE = `${COMMERCE_API_BASE}/api/marketing/me/promotions`;

interface Grant {
  purpose: string;
  status: EducatorStatus;
}

export type Programme = "educator" | "affiliate";

/** `null` when it could not be read, a signed-out visitor included. */
export async function readEducatorProgram(purpose: Programme = "educator"): Promise<EducatorProgram | null> {
  try {
    const res = await shopFetch(BASE, { credentials: "include" });
    if (!res.ok) return null;
    const body = (await res.json()) as {
      promotions: {
        key: string;
        purpose: string;
        joinMode: string;
        evidenceFields: EducatorQuestion[];
        grant: { status: EducatorStatus } | null;
      }[];
      grants: Grant[];
    };
    const open = body.promotions.find((p) => p.purpose === purpose && p.joinMode !== "staff");
    const held = open?.grant ?? body.grants.find((g) => g.purpose === purpose);
    return {
      key: open?.key ?? null,
      questions: open?.evidenceFields ?? [],
      status: held?.status ?? null,
    };
  } catch {
    return null;
  }
}

export type ApplyResult = { ok: true; status: EducatorStatus } | { ok: false; message: string };

const CLOSED: Record<string, string> = {
  cooldown: "It’s a bit too soon to apply again. Please try again later.",
  suspended: "This is paused for your account. Please contact us.",
};

export async function applyAsEducator(
  key: string,
  evidence: Record<string, string>,
): Promise<ApplyResult> {
  try {
    const res = await shopFetch(`${BASE}/${encodeURIComponent(key)}/apply`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ evidence }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      grant?: { status: EducatorStatus };
      error?: string;
      status?: EducatorStatus;
      reason?: string;
    };
    if (res.ok && body.grant) return { ok: true, status: body.grant.status };
    if (body.error === "already_granted" && body.status) return { ok: true, status: body.status };
    if (body.error === "application_closed") {
      return {
        ok: false,
        message: CLOSED[body.reason ?? ""] ?? "We’re not taking applications right now.",
      };
    }
    if (res.status === 401) return { ok: false, message: "Please sign in again, then apply." };
    if (res.status === 400) return { ok: false, message: "Please check your answers and try again." };
  } catch {
    /* handled below */
  }
  return { ok: false, message: "That didn’t send. Please try again." };
}
