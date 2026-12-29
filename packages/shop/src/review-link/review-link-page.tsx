import type { Metadata } from "next";

import { LinkInvalid } from "./review-link-frame";
import { ReviewLinkGate } from "./review-link-gate";

export { LinkInvalid, reviewLinkGreeting } from "./review-link-frame";

/** `/r/<code>`, and `/review?token=…` for links sent before the short ones. */
export function ReviewLinkPage({ token }: { token: string | undefined }) {
  return token ? <ReviewLinkGate token={decodeURIComponent(token)} /> : <LinkInvalid />;
}

export const reviewLinkMetadata: Metadata = {
  title: "Review your order",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
