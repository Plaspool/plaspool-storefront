import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { StockNotice } from "./stock-notice";
import type { CartCap } from "./cap-report";

/**
 * ONE CAPTION, THREE SURFACES.
 *
 * The drawer, `/cart`, and the product page's buy box each used to spell the
 * same sentence from the same two numbers, and they had already drifted: the
 * drawer printed the number the provider handed it while `/cart` printed the
 * stepper's ceiling, which is a different figure for a variant with nothing
 * left. A shared component is the only way the three cannot disagree again.
 *
 * Rendered through `react-dom/server`, no jsdom — the suite is
 * `environment: "node"` on purpose, and this takes props and no context.
 */

const cap = (over: Partial<CartCap> = {}): CartCap => ({
  requested: 30,
  applied: 12,
  available: 12,
  ...over,
});

const notice = (props: { capped?: CartCap | null; remaining: number | null; qty: number }) =>
  renderToStaticMarkup(<StockNotice capped={null} {...props} />);

describe("StockNotice", () => {
  it("renders nothing when there is nothing to say", () => {
    expect(notice({ remaining: null, qty: 1 })).toBe("");
    expect(notice({ remaining: 40, qty: 1 })).toBe("");
  });

  it("says how many are left while the shelf is low", () => {
    expect(notice({ remaining: 9, qty: 1 })).toContain("Only 9 left");
  });

  it("raises its voice at one", () => {
    const html = notice({ remaining: 1, qty: 1 });
    expect(html).toContain("Last one");
    expect(html).toContain("text-destructive-strong");
  });

  it("keeps a comfortable shelf quiet", () => {
    expect(notice({ remaining: 40, qty: 1 })).not.toContain("text-destructive-strong");
  });

  /* The clamp wins the slot because it is the newer fact and the rarer one: a
     shopper whose thirty became twelve needs to be told the basket moved, and
     "Only 12 left" underneath would read as a second number to reconcile. */
  it("prefers the server's clamp over the plain shelf caption", () => {
    const html = notice({ capped: cap(), remaining: 12, qty: 12 });
    expect(html).toContain("Only 12 in stock — we’ve put 12 in your basket.");
    expect(html).not.toContain("Only 12 left");
  });

  /* A clamp is not a failure — the shop kept its word about what it had — so it
     says nothing in the error colour. A clamp against an empty shelf is close
     to one: that basket will not check out. */
  it("does not colour an ordinary clamp as a warning", () => {
    expect(notice({ capped: cap(), remaining: 12, qty: 30 })).not.toContain(
      "text-destructive-strong",
    );
  });

  it("warns when the clamp is against nothing at all", () => {
    const html = notice({ capped: cap({ available: 0, applied: 1 }), remaining: 0, qty: 5 });
    expect(html).toContain("None left in stock — we’ve kept 1 in your basket.");
    expect(html).toContain("text-destructive-strong");
  });

  /* The clamp is the consequence of the button the shopper just pressed, so it
     is announced the way the stepper announces its own pending state. The shelf
     caption is a fact about the shop, not a response, and stays out of the way
     of a screen reader reading the row. */
  it("announces the clamp and leaves the shelf caption alone", () => {
    expect(notice({ capped: cap(), remaining: 12, qty: 1 })).toContain('role="status"');
    expect(notice({ capped: null, remaining: 2, qty: 1 })).not.toContain('role="status"');
  });
});
