import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";

import { CartProvider } from "../cart/cart-context";
import type { Colour, Product, SizeOption } from "../data/types";
import { emptyAggregate } from "../data/reviews";
import { BuyBox } from "./buy-box";

/**
 * The sold-out buy box, as a shopper actually saw it.
 *
 * Live catalogue (Nov 2026): every colour of every product was gone. The page
 * still said "Buy Now", still said "Pick another colour", and still said
 * "Only 1 left" — three lies stacked on a pair of buttons that did nothing.
 * These assertions are the sentence the page now has to tell instead.
 */

const COLOUR: Colour = { id: "clear", name: "Clear", hex: "#eeeeee", inStock: false, imageUrl: null };
const OTHER: Colour = { id: "grey", name: "Light Grey", hex: "#bbbbbb", inStock: false, imageUrl: null };
const SIZE: SizeOption = {
  id: "1kg",
  label: "1kg",
  weightGrams: 1000,
  priceMinor: 2650000,
  compareAtMinor: null,
  currency: "NGN",
};

const product = (over: Partial<Product> = {}): Product =>
  ({
    slug: "pla-basic",
    name: "PLA Basic",
    categorySlug: "filament",
    overview: "Reliable PLA.",
    material: "PLA",
    diameterMm: 1.75,
    featured: false,
    badges: [],
    bulkTiers: [],
    coverImageUrl: null,
    imageUrls: [],
    features: [],
    overviewClaims: [],
    description: [],
    parameters: null,
    seoTitle: null,
    seoDescription: null,
    rating: { average: 0, count: 0, distribution: [0, 0, 0, 0, 0] },
    colours: [COLOUR, OTHER],
    sizes: [SIZE],
    variantIds: {},
    variantStock: { "clear:1kg": { available: 0, backorderable: false } },
    ...over,
  }) as Product;

const noop = () => {};

const render = (
  p: Product,
  colour: Colour = COLOUR,
  maxQty = 1,
  remaining: number | null = null,
  allInCart = false,
  addOnControl?: ReactNode,
) =>
  renderToStaticMarkup(
    <CartProvider catalog={[]}>
      <BuyBox
        product={p}
        colour={colour}
        size={SIZE}
        quantity={1}
        reviewAggregate={emptyAggregate(p.slug)}
        onColourChange={noop}
        onSizeChange={noop}
        onQuantityChange={noop}
        maxQty={maxQty}
        remaining={remaining}
        allInCart={allInCart}
        addOnControl={addOnControl}
      />
    </CartProvider>,
  );

describe("BuyBox sold-out state", () => {
  it("says the product is out of stock, not that the buttons are shy", () => {
    const html = render(product());
    expect(html).toContain("This product is out of stock.");
    expect(html).toContain("Out of stock");
    expect(html).toContain("Clear — out of stock");
    expect(html).not.toContain("Pick another colour");
    expect(html).not.toContain("Buy Now");
    expect(html).not.toContain("Add to cart");
    expect(html).not.toContain("Only 1 left");
  });

  it("invites another colour only when one can actually be bought", () => {
    const red: Colour = { id: "red", name: "Red", hex: "#ff0000", inStock: true, imageUrl: null };
    const html = render(product({ colours: [COLOUR, red] }), COLOUR);
    expect(html).toContain("Clear is out of stock. Pick another colour.");
    expect(html).toContain("Out of stock");
    expect(html).not.toContain("Buy Now");
  });

  it("keeps Buy Now when the chosen colour can be bought", () => {
    const red: Colour = { id: "red", name: "Red", hex: "#ff0000", inStock: true, imageUrl: null };
    const html = render(product({ colours: [red] }), red, 8);
    expect(html).toContain("Buy Now");
    expect(html).toContain("Add to cart");
    expect(html).not.toContain("This product is out of stock.");
  });
});

/* The owner asked for the shelf to show on the buy box the way it shows in the
   cart: a low count reads as a deadline, a comfortable one says nothing. */
describe("BuyBox stock caption", () => {
  const red: Colour = { id: "red", name: "Red", hex: "#ff0000", inStock: true, imageUrl: null };

  it("names how few are left while the shelf is low", () => {
    const html = render(product({ colours: [red] }), red, 9, 9);
    expect(html).toContain("Only 9 left");
  });

  it("sharpens at one", () => {
    const html = render(product({ colours: [red] }), red, 1, 1);
    expect(html).toContain("Last one");
    expect(html).toContain("text-destructive-strong");
  });

  /* THE NUMBER ON SCREEN IS THE SHELF, NOT THE STEPPER'S CEILING. A variant
     nothing counts has `maxQty` of 99 — the storefront's own sanity bound — and
     printing that as stock would be the shop inventing a warehouse fact. */
  it("says nothing about a shelf that is comfortable", () => {
    expect(render(product({ colours: [red] }), red, 99, 4_000)).not.toMatch(/Only [\d,]+ left/);
  });

  it("says nothing when nothing tracks the variant", () => {
    expect(render(product({ colours: [red] }), red, 99, null)).not.toMatch(/Only [\d,]+ left/);
  });
});

describe("BuyBox packaging opt-out placement", () => {
  const BUYABLE: Colour = { id: "clear", name: "Clear", hex: "#eeeeee", inStock: true, imageUrl: null };
  const control = <span>opt-out-sentinel</span>;

  it("asks above the buttons, so the saving is read before the tap", () => {
    const html = render(product({ colours: [BUYABLE] }), BUYABLE, 12, 12, false, control);
    const at = html.indexOf("opt-out-sentinel");
    const buy = html.indexOf("Add to cart");
    expect(at).toBeGreaterThan(-1);
    expect(buy).toBeGreaterThan(-1);
    expect(at).toBeLessThan(buy);
  });

  it("still withdraws the offer when there is nothing to opt out of", () => {
    expect(render(product(), COLOUR, 1, 0, false, control)).not.toContain("opt-out-sentinel");
  });
});

describe("BuyBox when the cart already holds the shelf", () => {
  const red: Colour = { id: "red", name: "Red", hex: "#ff0000", inStock: true, imageUrl: null };

  it("replaces both add buttons with one disabled button that says why", () => {
    const html = render(product({ colours: [red] }), red, 1, 4, true);
    expect(html).toContain("All available stock is in your cart");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>All available stock is in your cart/);
    expect(html).not.toContain("Add to cart");
    expect(html).not.toContain("Buy Now");
    expect(html).not.toContain("Quantity");
  });

  it("keeps both buttons while the shelf still has room", () => {
    const html = render(product({ colours: [red] }), red, 1, 4, false);
    expect(html).toContain("Add to cart");
    expect(html).toContain("Buy Now");
  });
});
