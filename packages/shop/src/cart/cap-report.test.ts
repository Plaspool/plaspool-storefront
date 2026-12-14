import { describe, expect, it } from "vitest";

import { capNotice, capOf } from "./cap-report";
import type { CartChange } from "../data/cart-api";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * THE SHOPPER ASKED FOR THIRTY. THE BASKET GOT TWELVE. SOMETHING HAS TO SAY SO.
 *
 * The commerce API caps a line write at what is on the shelf and reports the
 * clamp in the cart view's `changes` array — `server/shop/cart/routes/cart.ts`
 * returns the same `{ variantId, kind, requested, applied, available }` record
 * for an add and for an edit, because the shopper experienced one event: the
 * basket did not do what they asked.
 *
 * The view carries that record and nothing on screen read it, so a clamped row
 * simply showed a smaller number than the one they typed. Two tests here are
 * about that silence, and one is about a shape this storefront used to declare
 * (`{ lineId, reason }`), which no version of the server ever sent.
 * ═══════════════════════════════════════════════════════════════════════════
 */

const capped = (over: Partial<CartChange> = {}): CartChange => ({
  variantId: "var_black_1kg",
  kind: "capped",
  requested: 30,
  applied: 12,
  available: 12,
  ...over,
});

describe("capOf", () => {
  it("finds the report that names this variant", () => {
    expect(capOf([capped()], "var_black_1kg")).toEqual({
      requested: 30,
      applied: 12,
      available: 12,
    });
  });

  it("says nothing about a variant the server did not touch", () => {
    expect(capOf([capped()], "var_natural_1kg")).toBeNull();
  });

  it("says nothing for a line the merge dropped rather than clamped", () => {
    expect(capOf([capped({ kind: "unavailable", applied: 0 })], "var_black_1kg")).toBeNull();
  });

  /* A cart view from a server that predates the cap reports an object with
     none of these numbers in it. Reading `available` off that would render
     "Only undefined in stock" on a shopper's row, which is worse than the
     silence this file started from. */
  it("ignores a report that is not the shape it claims", () => {
    const stale = [{ lineId: "line_1", reason: "clamped" }] as unknown as CartChange[];
    expect(capOf(stale, "var_black_1kg")).toBeNull();
    expect(capOf([], "var_black_1kg")).toBeNull();
    /* An admin that predates the field sends no array at all, which means
       nothing was clamped rather than the drawer having nothing to draw. */
    expect(capOf(undefined, "var_black_1kg")).toBeNull();
    expect(capOf(null, "var_black_1kg")).toBeNull();
  });

  /* The kind alone is not enough to print a sentence: half a report would
     render "Only undefined in stock", which is a worse row caption than the
     silence this file replaced. */
  it("ignores a capped report with no numbers in it", () => {
    const half = [{ variantId: "var_black_1kg", kind: "capped" }] as unknown as CartChange[];
    expect(capOf(half, "var_black_1kg")).toBeNull();
  });
});

describe("capNotice", () => {
  it("names the shelf and what the basket got", () => {
    expect(capNotice(capOf([capped()], "var_black_1kg"))).toBe(
      "Only 12 in stock — we’ve put 12 in your basket.",
    );
  });

  it("says none left when the shelf went while the basket held the line", () => {
    expect(
      capNotice(capOf([capped({ requested: 5, applied: 1, available: 0 })], "var_black_1kg")),
    ).toBe("None left in stock — we’ve kept 1 in your basket.");
  });

  it("says nothing when nothing was capped", () => {
    expect(capNotice(null)).toBeNull();
  });
});
