import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { FilteredGrid } from "./filtered-grid";
import { acquireListingPending } from "./listing-pending";
import { CartProvider } from "../cart/cart-context";
import type { Product } from "../data/types";

/**
 * THE GRID ANSWERS ITS OWN URL WRITE.
 *
 * Every listing control — checkbox, swatch, sort, search — changes the URL
 * through `useListingUrl`, and the grid only re-filters when that navigation
 * commits. Prefetch is off shop-wide, so the commit is an RSC round trip: a
 * click can sit on a grid that has not moved yet. The breadcrumb-shaped answer
 * applies here too — the grid dims and says so while a write is in flight —
 * and NOT a `loading.tsx`, which would serve the `notFound()` categories as
 * 200s.
 */

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("material=PLA"),
  usePathname: () => "/store/filament",
}));

const product = (slug: string, material: string): Product =>
  ({
    slug,
    name: slug,
    categorySlug: "filament",
    overview: "",
    material,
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
    colours: [{ id: "black", name: "Black", hex: "#000000", inStock: true, imageUrl: null }],
    sizes: [{ id: "1kg", label: "1 kg", weightGrams: 1000, priceMinor: 1850000, compareAtMinor: null, currency: "NGN" }],
    variantIds: {},
    variantStock: {},
  }) as Product;

const base = [product("pla-spool", "PLA"), product("petg-spool", "PETG")];

function renderGrid() {
  return renderToStaticMarkup(
    <CartProvider catalog={[]}>
      <FilteredGrid base={base} clearHref="/store/filament" />
    </CartProvider>,
  );
}

describe("FilteredGrid transition feedback", () => {
  it("dims and announces while a listing URL write is in flight", () => {
    const release = acquireListingPending();
    try {
      const html = renderGrid();
      expect(html).toContain('aria-busy="true"');
      expect(html).toContain("Updating results");
      expect(html).toContain("transition-opacity");
      expect(html).toContain("opacity-60");
    } finally {
      release();
    }
  });

  it("renders the grid plain when no navigation is in flight", () => {
    const html = renderGrid();
    /* `"true"`, not bare `aria-busy`: the card's add button carries its own
       `aria-busy="false"` in every render. */
    expect(html).not.toContain('aria-busy="true"');
    expect(html).not.toContain("Updating results");
    /* The local filter still applies without waiting for anything. */
    expect(html).toContain("1 of 2");
  });
});
