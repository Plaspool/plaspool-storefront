import { COMMERCE_API_BASE, MARKETING_REVALIDATE, MARKETING_TAG } from "../data/config";
import type { PrintSettings } from "./prints-api";

/** What the 3D printing pages may show. If we can't tell, they stay hidden. */
export async function readLaunch(): Promise<Pick<PrintSettings, "launched" | "enabled">> {
  try {
    const res = await fetch(`${COMMERCE_API_BASE}/api/public/shop/print-settings`, {
      next: { revalidate: MARKETING_REVALIDATE, tags: [MARKETING_TAG] },
    });
    if (!res.ok) return { launched: false, enabled: false };
    const { settings } = (await res.json()) as { settings: PrintSettings };
    return { launched: settings.launched === true, enabled: settings.enabled };
  } catch {
    return { launched: false, enabled: false };
  }
}
