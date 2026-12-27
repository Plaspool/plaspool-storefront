import { shopFetch } from "../data/http";
import type { ApiMoney } from "../data/cart-api";
import { classify, type Address, type CheckoutError, type FrozenTotals, type PromotionOffer, type ShippingOption } from "../data/checkout-api";
import { COMMERCE_API_BASE } from "../data/config";

export type PrintStage =
  | "awaiting_file"
  | "submitted"
  | "quoted"
  | "paid"
  | "printing"
  | "done"
  | "shipped"
  | "delivered"
  | "declined"
  | "cancelled";

export interface PrintSpec {
  name: string;
  material: string;
  colour: string;
  quantity: number;
  size: string;
  strength: string;
  quality: string;
  purpose?: string;
  neededBy?: string;
  notes?: string;
}

export interface Print {
  reference: string;
  status: PrintStage;
  spec: PrintSpec;
  fileName: string | null;
  quote: { amountMinor: number; text: string; readyInDays: number | null } | null;
  note: string | null;
  orderNumber: string | null;
  createdAt: number;
}

export interface PrintSettings {
  /** Whether the 3D printing pages are out, and whether they take requests. */
  launched: boolean;
  enabled: boolean;
  maxFileMb: number;
  materials: string[];
  notSure: boolean;
  colours: { name: string; hex: string }[];
  /** Colours each material does not come in. */
  without: Record<string, string[]>;
  otherColours: boolean;
  /** The biggest print in mm: length, width, height. */
  maxSize: [number, number, number] | null;
  turnaround: string;
  fileTypes: string[];
}

export interface PrintCheckout {
  deliverTo: string;
  options: ShippingOption[];
  refusal: unknown;
  chosenId: string | null;
  totals: (FrozenTotals & { shippingTotal: ApiMoney }) | null;
  promotions: PromotionOffer[];
}

export type CheckoutChange =
  | { optionId: string }
  | { code: string }
  | { promotionId: string | null }
  | { removeCode: true }
  | { address: Address };

export const STAGE_LABEL: Record<PrintStage, string> = {
  awaiting_file: "Needs your file",
  submitted: "Being priced",
  quoted: "Ready to pay",
  paid: "Paid",
  printing: "Printing",
  done: "Ready to ship",
  shipped: "On its way",
  delivered: "Delivered",
  declined: "Can't be printed",
  cancelled: "Cancelled",
};

export const linkUrl = (link: string) => `${COMMERCE_API_BASE}/api/prints/link/${encodeURIComponent(link)}`;

export async function readPrintSettings(): Promise<PrintSettings | null> {
  try {
    const res = await shopFetch(`${COMMERCE_API_BASE}/api/public/shop/print-settings`);
    return res.ok ? ((await res.json()) as { settings: PrintSettings }).settings : null;
  } catch {
    return null;
  }
}

export async function listPrints(): Promise<(Print & { link: string })[] | null> {
  try {
    const res = await shopFetch(`${COMMERCE_API_BASE}/api/shop/prints`, { credentials: "include" });
    return res.ok ? ((await res.json()) as { prints: (Print & { link: string })[] }).prints : null;
  } catch {
    return null;
  }
}

/** The link of the new request, or the reason to show the customer. */
export async function createPrint(spec: PrintSpec, address: Address): Promise<{ link: string } | { problem: string }> {
  try {
    const res = await shopFetch(`${COMMERCE_API_BASE}/api/shop/prints`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ spec, address }),
    });
    const body = (await res.json().catch(() => null)) as { link?: string; error?: string; detail?: string } | null;
    if (res.ok && body?.link) return { link: body.link };
    if (res.status === 401) return { problem: "Sign in again, then send it." };
    const worded = body?.error && ["prints_closed", "material", "colour", "too_many_open"].includes(body.error);
    return { problem: worded && body?.detail ? body.detail : "That didn't send. Check the form and try again." };
  } catch {
    return { problem: "We couldn't reach the shop. Check your connection and try again." };
  }
}

export async function printCheckout(
  link: string,
  change?: CheckoutChange,
): Promise<{ ok: true; data: PrintCheckout } | { ok: false; error: CheckoutError }> {
  try {
    const res = await shopFetch(`${linkUrl(link)}/checkout`, {
      method: change ? "PUT" : "GET",
      ...(change ? { headers: { "content-type": "application/json" }, body: JSON.stringify(change) } : {}),
    });
    const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    return res.ok ? { ok: true, data: body as unknown as PrintCheckout } : { ok: false, error: classify(res.status, body) };
  } catch {
    return { ok: false, error: { code: "network" } };
  }
}

/* XHR rather than fetch, because only XHR reports upload progress. */
export function uploadModel(link: string, file: File, onProgress: (percent: number) => void): Promise<Print> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", `${linkUrl(link)}/file?name=${encodeURIComponent(file.name)}`);
    xhr.setRequestHeader("content-type", "application/octet-stream");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new Error("network"));
    xhr.onload = () => {
      if (xhr.status !== 200) return reject(new Error("refused"));
      resolve((JSON.parse(xhr.responseText) as { print: Print }).print);
    };
    xhr.send(file);
  });
}

/** What is wrong with a chosen file, or null when it can be sent. */
export function fileProblem(file: File, settings: PrintSettings): string | null {
  const type = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!settings.fileTypes.includes(type)) return `Use one of these: ${settings.fileTypes.map((t) => t.toUpperCase()).join(", ")}.`;
  if (file.size === 0) return "That file is empty.";
  if (file.size > settings.maxFileMb * 1024 * 1024) return `The file has to be under ${settings.maxFileMb} MB.`;
  return null;
}
