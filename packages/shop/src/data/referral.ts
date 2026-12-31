const KEY = "plaspool:ref";
const USED = "plaspool:ref-used";
const LASTS_MS = 30 * 24 * 60 * 60 * 1000;
const CODE = /^[A-Z0-9]{3,20}$/;

export function saveReferral(raw: string | null): void {
  const code = raw?.trim().toUpperCase() ?? "";
  if (!CODE.test(code)) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    /* storage is off, so this visit is not remembered */
  }
}

export function readReferral(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const { code, at } = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as { code?: string; at?: number };
    return code && CODE.test(code) && at && Date.now() - at < LASTS_MS ? code : null;
  } catch {
    return null;
  }
}

/** After a paid order the cart stops promising the discount. The API still decides who gets it. */
export function markReferralUsed(): void {
  try {
    if (readReferral()) window.localStorage.setItem(USED, "1");
  } catch {
    /* storage is off */
  }
}

export function referralStillNew(): boolean {
  try {
    return readReferral() !== null && window.localStorage.getItem(USED) === null;
  } catch {
    return false;
  }
}
