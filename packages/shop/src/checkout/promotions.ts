import type { FrozenTotals, PromotionOffer } from "../data/checkout-api";
import { savingAmountLabel } from "./add-ons";

/**
 * The checkout's reading of the automatic offers — which one the shop actually
 * applied, and what the switch says beside each choice.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * A PLAIN MODULE, FOR THE REASON `add-ons.ts` IS ONE. `checkout-flow.tsx` is a
 * client component full of hooks this suite cannot render (`environment:
 * "node"`, no jsdom), so the rule that decides what the shopper is told is
 * already on their order has to live where a test can reach it.
 *
 * ═══ THE API DECIDES WHICH OFFER APPLIES; THIS ONLY READS ITS ANSWER BACK ═══
 * `priceCart()` honours the stored choice and falls back to the largest saving
 * when there is none, and a choice that stops qualifying quietly reverts. The
 * storefront holds no opinion about any of that — it looks at the frozen total
 * and finds the offer that produced it. Same split as `PointsOffer`'s `granted`:
 * intent drives the control, outcome drives the words.
 *
 * ═══ MATCHED ON `code`, WHICH IS THE ONLY HANDLE THE FROZEN TOTAL CARRIES ═══
 * `FrozenTotals.discount` is `{ code, label, kind }` — no promotion id, because
 * a typed code produces the same shape and has none. Two live automatic
 * programmes sharing one code literal is possible in the schema and is not
 * worth a wire field: `find` returns the first, which is the one the list shows
 * first, so the control and the totals cannot disagree about what is highlighted.
 * ═══════════════════════════════════════════════════════════════════════════
 */

/**
 * Which automatic offer the frozen total used, or null when it used none.
 *
 * NULL HAS TWO MEANINGS AND THE CALLER MUST NOT TELL THEM APART FROM THIS:
 * the shopper declined every offer, or nothing qualifies any more. `offers`
 * answers the question — an offer list beside a null is a refusal the switch can
 * put back, an empty list is nothing to show.
 */
export function appliedPromotionOf(
  offers: PromotionOffer[],
  discount: FrozenTotals["discount"],
): PromotionOffer | null {
  if (!discount || offers.length === 0) return null;
  return offers.find((offer) => offer.code === discount.code) ?? null;
}

/**
 * "Save ₦25,000" — the magnitude a row would move the total by, in words that
 * already carry the direction.
 *
 * `savingAmountLabel` is reused rather than re-spelled: it is the same file's
 * answer for an add-on refund, and two formatters of one idea is how a label
 * eventually disagrees with the number above it. Zero prints "Save ₦0", which
 * reads as what it is — an offer scoped to lines this basket does not contain.
 */
export function promotionSavingLabel(savingMinor: number): string {
  return `Save ${savingAmountLabel(savingMinor)}`;
}
