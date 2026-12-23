import { describe, expect, it } from "vitest";

import { MAX_LINE_QTY, headroomFor, maxQtyFor, maxQtyForLine, stockOf, stockUrgency } from "./stock";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * THE DEFECT: a stepper that went to 99 beside a variant with four on the
 * shelf, and a refusal that arrived only at the checkout freeze.
 *
 * Every case below is one of the four states the API can actually be in about
 * a variant's shelf — a count, no count at all, a backorder, and an oversold
 * backorder whose count has gone NEGATIVE. The last two are the ones that make
 * a naive `Math.min(stock, 99)` wrong rather than merely conservative: they
 * would cap a variant the shop is deliberately selling past zero at zero, and a
 * stepper capped at zero has a `max` below its `min`.
 * ═══════════════════════════════════════════════════════════════════════════
 */

describe("maxQtyFor", () => {
  it("caps at the shelf when the count is tracked", () => {
    expect(maxQtyFor({ available: 4, backorderable: false })).toBe(4);
  });

  it("keeps the sanity ceiling when the shelf is deeper than it", () => {
    expect(maxQtyFor({ available: 4000, backorderable: false })).toBe(MAX_LINE_QTY);
  });

  /* `available: null` is "no inventory row", which `api.ts` is explicit is not
     the same claim as zero. Reading it as zero would cap every untracked
     product in the shop at one. */
  it("does not cap an untracked variant", () => {
    expect(maxQtyFor({ available: null, backorderable: false })).toBe(MAX_LINE_QTY);
  });

  it("does not cap a backorderable variant", () => {
    expect(maxQtyFor({ available: 0, backorderable: true })).toBe(MAX_LINE_QTY);
  });

  /* THE ONE THAT LOOKS LIKE CORRUPT DATA AND IS NOT. An oversold backorder
     records itself as a negative `available`; the admin's own inventory module
     says so. Clamping it to a stock ceiling would refuse an order the shop
     wants. */
  it("does not cap an oversold backorder, whose count is negative", () => {
    expect(maxQtyFor({ available: -3, backorderable: true })).toBe(MAX_LINE_QTY);
  });

  /* A `max` under the stepper's `min` inverts its clamp. Nothing with no stock
     should reach a stepper at all — it leaves the basket as `unsellable` — but
     the control must stay coherent if one ever does. */
  it("never returns a ceiling below one", () => {
    expect(maxQtyFor({ available: 0, backorderable: false })).toBe(1);
    expect(maxQtyFor({ available: -5, backorderable: false })).toBe(1);
  });

  it("does not cap when the catalogue says nothing about the variant", () => {
    expect(maxQtyFor(null)).toBe(MAX_LINE_QTY);
    expect(maxQtyFor(undefined)).toBe(MAX_LINE_QTY);
  });
});

describe("maxQtyForLine", () => {
  /* THE SPLIT THIS MODULE EXISTS FOR. The count is the LINE's, because a cart
     read is live; the flag is the CATALOGUE's, because a cart line does not
     carry one. A test that fed both from the same place would pass while the
     shipped code read the hour-old number. */
  it("prefers the line's live count over the catalogue's stale one", () => {
    expect(maxQtyForLine(2, { available: 40, backorderable: false })).toBe(2);
  });

  it("still honours the catalogue's backorder flag", () => {
    expect(maxQtyForLine(0, { available: 0, backorderable: true })).toBe(MAX_LINE_QTY);
  });

  it("does not cap a line the API tracks no stock for", () => {
    expect(maxQtyForLine(null, { available: 4, backorderable: false })).toBe(MAX_LINE_QTY);
  });

  /* A line whose variant the catalogue cannot explain has no flag to read. It
     must not become a backorder by default — that is the permissive direction,
     and it is how a cap silently stops applying. */
  it("treats an unknown variant as not backorderable", () => {
    expect(maxQtyForLine(3, null)).toBe(3);
  });
});

describe("stockOf", () => {
  const entry = {
    variantStock: {
      "black:1kg": { available: 4, backorderable: false },
    },
  };

  it("finds a variant by the colour and size that name it", () => {
    expect(stockOf(entry, "black", "1kg")).toEqual({ available: 4, backorderable: false });
  });

  it("answers null for a pair that is not for sale", () => {
    expect(stockOf(entry, "black", "5kg")).toBeNull();
  });
});

describe("headroomFor", () => {
  it("leaves what the basket has not already taken", () => {
    expect(headroomFor(4, 3)).toBe(1);
  });

  it("is zero once the basket holds the whole shelf", () => {
    expect(headroomFor(4, 4)).toBe(0);
  });

  it("never goes negative when the shelf shrank under the basket", () => {
    expect(headroomFor(2, 4)).toBe(0);
  });

  it("stays null for a variant nothing counts", () => {
    expect(headroomFor(null, 4)).toBeNull();
  });
});

/* THE OWNER'S RULE (2026-12-13): show the shelf when it is running out, so a
   shopper in the cart can see they are near the end of a batch. The old helper
   spoke only once the shopper had already hit the ceiling, which explains a
   stopped button but creates no urgency at nine. */
describe("stockUrgency", () => {
  /* `MAX_LINE_QTY` is this storefront's own invention, not a fact about the
     warehouse, and an untracked or backorderable variant has no shelf to
     report. `null` is how those arrive, and the answer is silence — naming
     their floored `maxQty` of 1 would print "Last one" over a spool the shop
     has never counted. */
  it("says nothing when there is no shelf count", () => {
    expect(stockUrgency(null, 1)).toBeNull();
  });

  it("says nothing while the shelf is comfortable", () => {
    expect(stockUrgency(11, 1)).toBeNull();
    expect(stockUrgency(4000, 2)).toBeNull();
  });

  it("names the number from ten down", () => {
    expect(stockUrgency(10, 1)).toEqual({ text: "Only 10 left", strong: false });
    expect(stockUrgency(9, 3)).toEqual({ text: "Only 9 left", strong: false });
  });

  /* The owner asked for "2 more left" to read differently from "9 more", so
     two is the last number the caption shouts about. */
  it("sharpens at two", () => {
    expect(stockUrgency(2, 1)).toEqual({ text: "Only 2 left", strong: true });
  });

  it("says last one at one", () => {
    expect(stockUrgency(1, 1)).toEqual({ text: "Last one", strong: true });
  });

  /* A cart row can sit at zero without leaving the basket: the variant is
     still listed, so `partitionLines` keeps it, and the shopper needs to know
     the shelf went before they could check out. */
  it("says none left at zero or below", () => {
    expect(stockUrgency(0, 3)).toEqual({ text: "None left", strong: true });
    expect(stockUrgency(-4, 1)).toEqual({ text: "None left", strong: true });
  });

  /* STILL THE OLD TRIGGER, kept on purpose: the caption is also the only
     explanation for a plus button that stopped working. `checkout-error-copy.ts`
     points at it too — "each row shows how many are left" — for shelves above
     ten that the urgency threshold leaves silent. */
  it("names the shelf once the basket has taken all of it", () => {
    expect(stockUrgency(12, 12)).toEqual({ text: "Only 12 left", strong: false });
    expect(stockUrgency(5, 12)).toEqual({ text: "Only 5 left", strong: false });
  });
});
