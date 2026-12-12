import * as React from "react";
import { cn } from "@plaspool/ui";

import { ReviewsTab } from "./reviews-tab";
import type { PublicReview, ReviewAggregate } from "../data/reviews";

export interface ProductReviewsSectionProps {
  productSlug: string;
  productName: string;
  hasParameters: boolean;
  aggregate: ReviewAggregate;
  initialReviews: PublicReview[];
  initialCursor: string | null;
  className?: string;
}

export function ProductReviewsSection({
  productSlug,
  productName,
  hasParameters,
  aggregate,
  initialReviews,
  initialCursor,
  className,
}: ProductReviewsSectionProps) {
  return (
    <section
      aria-labelledby="product-reviews"
      className={cn("mt-12 border-t border-brand-line pt-8", className)}
    >
      <h2
        id="product-reviews"
        className="text-lg font-semibold tracking-tight text-foreground sm:text-2xl"
      >
        Reviews
        <span className="ml-2 font-mono text-sm font-normal tabular-nums text-muted-foreground">
          ({aggregate.count})
        </span>
      </h2>
      <div className="mt-6">
        <ReviewsTab
          productSlug={productSlug}
          productName={productName}
          hasParameters={hasParameters}
          aggregate={aggregate}
          initialReviews={initialReviews}
          initialCursor={initialCursor}
        />
      </div>
    </section>
  );
}

export default ProductReviewsSection;
