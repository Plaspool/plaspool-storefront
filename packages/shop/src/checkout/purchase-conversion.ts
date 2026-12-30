import type { PaymentIntent } from "../data/checkout-api";

export const GOOGLE_ADS_ID = "AW-18664987245";
export const ADS_READY_EVENT = "plaspool:ads-ready";
const PURCHASE = `${GOOGLE_ADS_ID}/ym8VCM-MiNgdEO20lMRF`;

type AdsWindow = Window & { gtag?: (...args: unknown[]) => void; plaspoolAdsReady?: boolean };

/**
 * Tell Google Ads about a sale, now or once the shopper accepts advertising
 * cookies. Google counts each `transaction_id` once, so a reload is harmless.
 */
export function reportPurchase(intent: PaymentIntent): () => void {
  const w = window as AdsWindow;
  const send = () =>
    w.gtag?.("event", "conversion", {
      send_to: PURCHASE,
      value: intent.amount / 100,
      currency: intent.currency,
      transaction_id: intent.id,
    });
  if (w.plaspoolAdsReady) {
    send();
    return () => {};
  }
  w.addEventListener(ADS_READY_EVENT, send, { once: true });
  return () => w.removeEventListener(ADS_READY_EVENT, send);
}
