import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { ProductReviewsSection } from "./product-reviews-section";
import { ProductTabs } from "./product-tabs";
import { emptyAggregate } from "../data/reviews";
import type { Product } from "../data/types";
import type { PublicReview, ReviewAggregate } from "../data/reviews";

const review = (id: string): PublicReview => ({
  id,
  productSlug: "pla-silk",
  rating: 5,
  title: null,
  body: `Body of ${id}`,
  authorName: "Ada",
  sentiment: "positive",
  createdAt: 1789000000000,
  helpfulCount: 0,
  replies: [],
});

const aggregate = (count: number): ReviewAggregate => ({
  ...emptyAggregate("pla-silk"),
  count,
  averageRating: 500,
});

const product = (): Product =>
  ({
    slug: "pla-silk",
    name: "PLA Silk",
    categorySlug: "filament",
    overview: "A silky surface.",
    overviewClaims: [],
    description: [],
    parameters: null,
    seoTitle: null,
    seoDescription: null,
    features: [],
    material: "PLA",
    diameterMm: 1.75,
    featured: false,
    badges: [],
    bulkTiers: [],
    coverImageUrl: null,
    imageUrls: [],
    rating: { average: 5, count: 1, distribution: [0, 0, 0, 0, 1] },
    colours: [{ id: "black", name: "Black", hex: "#000000", inStock: true, imageUrl: null }],
    sizes: [
      {
        id: "1kg",
        label: "1 kg",
        weightGrams: 1000,
        priceMinor: 1850000,
        compareAtMinor: null,
        currency: "NGN",
      },
    ],
    variantIds: {},
    variantStock: {},
  }) as unknown as Product;

describe("the reviews section", () => {
  it("renders the reviews under their own heading", () => {
    const html = renderToStaticMarkup(
      <ProductReviewsSection
        productSlug="pla-silk"
        productName="PLA Silk"
        hasParameters={false}
        aggregate={aggregate(1)}
        initialReviews={[review("a")]}
        initialCursor={null}
      />,
    );
    expect(html).toContain("<h2");
    expect(html).toContain("Reviews");
    expect(html).toContain("Body of a");
  });

  it("is not one of the tabs", () => {
    const html = renderToStaticMarkup(
      <ProductTabs product={product()} />,
    );
    expect(html).not.toContain("tab-reviews");
    expect(html).not.toContain("panel-reviews");
    expect(html).not.toContain("Body of a");
  });
});
