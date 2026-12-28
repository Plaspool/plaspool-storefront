import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import * as cartContext from "./cart-context";
import { AddToCartButton } from "./add-to-cart";
import { BuyNowButton } from "../product/buy-box";
import { CardAddButton } from "../components/card-add-button";
import type { CartApi, CartLineKey } from "./types";
import type { Product } from "../data/types";

const line: CartLineKey = { productSlug: "spool", colourId: "black", sizeId: "1kg" };
const product: Product = {
  slug: "spool", name: "Spool", categorySlug: "filament", overview: "",
  material: "PLA", diameterMm: 1.75, featured: false, badges: [], bulkTiers: [],
  coverImageUrl: null, imageUrls: [], features: [], overviewClaims: [],
  description: [], parameters: null, seoTitle: null, seoDescription: null,
  rating: { average: 0, count: 0, distribution: [0, 0, 0, 0, 0] },
  colours: [{ id: "black", name: "Black", hex: "#000000", inStock: true, imageUrl: null }],
  sizes: [{ id: "1kg", label: "1 kg", weightGrams: 1000, priceMinor: 1850000, compareAtMinor: null, currency: "NGN" }],
  variantIds: {}, variantStock: {},
};

function cart(overrides: Partial<CartApi> = {}): CartApi {
  return {
    lines: [], resolved: [], unsellable: [], itemCount: 0, subtotal: 0, savings: 0,
    hydrated: true, pending: false, pendingKey: null, problem: null, addOns: [],
    add: async () => null,
    addVariants: async () => ({ added: 0, failed: 0, skippedVariantIds: [] }),
    setQty: () => {}, remove: () => {}, issues: [], fixIssues: async () => true, recheck: async () => {}, clear: () => {},
    refresh: async () => {}, isOpen: false, open: () => {}, close: () => {},
    ...overrides,
  };
}

const controls = [
  { name: "Add to cart", render: (disabled = false) => <AddToCartButton line={line} qty={1} disabled={disabled} /> },
  { name: "mobile Add", render: (disabled = false) => <AddToCartButton line={line} qty={1} label="Add" srLabel="Add to cart" disabled={disabled} /> },
  { name: "Buy Now", render: (disabled = false) => <BuyNowButton line={line} qty={1} disabled={disabled} /> },
  { name: "product-card Add", render: (disabled = false) => <CardAddButton product={{ ...product, colours: [{ ...product.colours[0], inStock: !disabled }] }} /> },
];

afterEach(() => vi.restoreAllMocks());

for (const control of controls) {
  describe(`${control.name} request feedback`, () => {
    it("shows a spinner and disables repeat taps while its cart request is pending", () => {
      vi.spyOn(cartContext, "useCart").mockReturnValue(cart({ pending: true, pendingKey: "spool::black::1kg" }));
      const html = renderToStaticMarkup(control.render());
      expect(html).toContain('aria-busy="true"');
      expect(html).toContain("animate-spin");
      expect(html).toContain("motion-reduce:animate-none");
      expect(html).toContain('disabled=""');
      expect(html).toContain("Adding to cart");
    });

    it("locks during another cart write without claiming this product is loading", () => {
      vi.spyOn(cartContext, "useCart").mockReturnValue(cart({ pending: true, pendingKey: "other::black::1kg" }));
      const html = renderToStaticMarkup(control.render());
      expect(html).toContain('disabled=""');
      expect(html).not.toContain('aria-busy="true"');
      expect(html).not.toContain("animate-spin");
    });

    it("stops loading and allows retry after a failed request", () => {
      vi.spyOn(cartContext, "useCart").mockReturnValue(cart({ problem: "Check your connection and try again." }));
      const html = renderToStaticMarkup(control.render());
      expect(html).not.toContain('aria-busy="true"');
      expect(html).not.toContain("animate-spin");
      expect(html).not.toContain('disabled=""');
    });

    it("keeps the sold-out state instead of showing a spinner", () => {
      vi.spyOn(cartContext, "useCart").mockReturnValue(cart({ pending: true, pendingKey: "spool::black::1kg" }));
      const html = renderToStaticMarkup(control.render(true));
      expect(html).toContain('disabled=""');
      expect(html).toMatch(/out of stock/i);
      expect(html).not.toContain('aria-busy="true"');
      expect(html).not.toContain("animate-spin");
    });
  });
}
