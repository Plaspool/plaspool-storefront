import type { CartChange } from "../data/cart-api";

/**
 * The clamp the server applied to one line, and the sentence that explains it.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * A CART THAT EDITS ITSELF HAS TO SAY SO, OR IT LOOKS LIKE A BROKEN BUTTON.
 *
 * A shopper who typed 30 beside a shelf of twelve and got a row reading 12 saw
 * the number change with no explanation. The commerce API does report the clamp
 * — `changes` on every cart view, `{ variantId, kind, requested, applied,
 * available }` from `capWrite` in the admin's `server/shop/cart/routes/cart.ts`
 * — and the provider carried it into the context, where nothing read it. The
 * report was plumbed and never rendered, which is the same silence as no report.
 *
 * A PLAIN MODULE, for the reason `sellable.ts` is one: this suite is
 * `environment: "node"` (see `vitest.config.mts`), so the copy has to be
 * assertable in the bytes rather than through a provider that only runs in a
 * browser. `stock-notice.tsx` is the rendering half.
 * ═══════════════════════════════════════════════════════════════════════════
 */

/** The three numbers that make the sentence: asked for, given, and why. */
export interface CartCap {
  requested: number;
  applied: number;
  available: number;
}

/**
 * What the server said it capped THIS variant to, or null.
 *
 * KEYED ON THE VARIANT, because that is what a cart report names and what the
 * provider already resolves a row through. An ordinary read answers null: the
 * report belongs to the write that produced it, and a basket nobody edited has
 * nothing to apologise for.
 *
 * `kind` is checked rather than assumed. A line the login merge dropped is an
 * `unavailable` report, and there is no row left to attach a caption to —
 * surfacing it here would print a clamp beside a line that is gone.
 *
 * NULL-ABLE INPUT: a cart view from an admin that predates the field has no
 * array to join at all, and "nothing was clamped" is the right reading of that.
 */
export function capOf(
  changes: readonly CartChange[] | null | undefined,
  variantId: string,
): CartCap | null {
  if (!changes) return null;
  for (const change of changes) {
    if (change?.kind !== "capped" || change.variantId !== variantId) continue;
    /* A REPORT WITH ITS NUMBERS MISSING IS NO REPORT. `typeof` rather than
       `?? 0`, because "Only 0 in stock" is a claim about the warehouse and an
       absent field is not one. */
    if (
      typeof change.requested !== "number" ||
      typeof change.applied !== "number" ||
      typeof change.available !== "number"
    ) {
      continue;
    }
    return { requested: change.requested, applied: change.applied, available: change.available };
  }
  return null;
}

/**
 * The clamp in the shopper's words, or null when there is nothing to say.
 *
 * BOTH NUMBERS, IN THE ORDER THE SHOPPER EXPECTS: what is left, then what the
 * basket got. `requested` is deliberately unsaid — they know what they asked
 * for, and repeating it back is the shape of an error message rather than a
 * cart row.
 */
export function capNotice(cap: CartCap | null): string | null {
  if (!cap) return null;
  /* The write floors at one rather than emptying the row, so an item that sold
     out mid-edit stays in the basket at 1 and gets refused at the freeze. Say
     that plainly — "Only 0 in stock" is a sentence no shop should print. */
  if (cap.available <= 0) return `None left in stock — we’ve kept ${cap.applied} in your basket.`;
  return `Only ${cap.available} in stock — we’ve put ${cap.applied} in your basket.`;
}
