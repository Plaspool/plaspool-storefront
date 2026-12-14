import { Link } from "./link";
import { Badge, cn } from "@plaspool/ui";

import type { Product } from "../data/types";
import { cheapestSize, firstInStockColour, isProductSoldOut, priceFrom, sellableColours, typicalFrom } from "../data/money";
import { bulkAffordance } from "../data/bulk";
import { primaryBadge } from "../data/badges";
import { CardAddButton } from "./card-add-button";
import { ProductPhoto } from "./product-photo";
import { Price } from "./price";
import { ColourSwatches } from "./colour-swatches";
import { isMysteryBox } from "../data/mystery-box";
import { RatingStars } from "./rating-stars";

/**
 * The card that appears in every grid on the store.
 *
 * Two structural rules the markup exists to satisfy:
 *
 * 1. The whole card is one link, but the add button is a **sibling** of that
 *    link rather than a descendant. A `<button>` inside an `<a>` is invalid
 *    HTML and browsers recover from it by breaking keyboard activation. So the
 *    card is a positioned container, the link is stretched across it with an
 *    `::after` overlay, and the button sits above that overlay.
 * 2. `ColourSwatches` in its static mode emits every colour name as `sr-only`
 *    text. That text sits inside the link's hit area, so the link carries an
 *    explicit `aria-label` — otherwise its accessible name would be the
 *    product name followed by a recital of ten colours.
 *
 * No `"use client"`: the only part that needs the boundary is `CardAddButton`,
 * which reads `useCart()` and lives in its own client module. Everything else
 * here — the spool SVG especially — renders on the server.
 */

export interface ProductCardProps {
  product: Product;
  /** Whether this card's grid shows ratings. `ProductGrid` answers it, because
   *  the rule is about the grid rather than the card. */
  showRating?: boolean;
  className?: string;
}

export function ProductCard({ product, showRating = true, className }: ProductCardProps) {
  const colour = firstInStockColour(product);
  const size = cheapestSize(product);
  const rating = product.rating;
  const isBox = isMysteryBox(product);
  /* Sold out wins the one corner slot: a "New" or "Sale" badge over a product
     nobody can buy is how the grid used to look like a working shop. */
  const soldOut = !isBox && isProductSoldOut(product);
  const badge = soldOut ? "Out of stock" : primaryBadge(product.badges);
  /* Only colours somebody can order, and no fallback: an "Out of stock" card
     shows no swatch row at all rather than a row of slashed discs. See
     `sellableColours`. */
  const colours = sellableColours(product);
  /* The same rule as the add button below: a bulk tag under an "Out of stock"
     badge is an offer with nothing to apply it to. */
  const bulk = soldOut ? null : bulkAffordance(product.bulkTiers);

  return (
    <div className={cn("group relative flex flex-col", className)}>
      {/* The image well. The add button is positioned against this box, and
          is a sibling of the link rather than a child of it. */}
      <div className="relative overflow-hidden rounded-lg border border-brand-line bg-background">
        <div className="aspect-square p-3">
          <ProductPhoto
            src={colour.imageUrl ?? product.coverImageUrl}
            /* THE NAME FOLLOWS THE PICTURE. Only a photograph of this colour —
               or the drawing, which is tinted to it — may be called by it; the
               product cover standing in is a picture of the product. */
            alt={
              !isBox && (colour.imageUrl || !product.coverImageUrl)
                ? `${product.name} spool in ${colour.name}`
                : product.name
            }
            colourHex={colour.hex}
            weightGrams={size.weightGrams}
            className="h-full w-full"
          />
        </div>

        {badge && (
          <Badge
            variant={badge === "Low stock" || badge === "Out of stock" ? "outline" : "default"}
            className={cn(
              "pointer-events-none absolute left-2 top-2 z-10",
              (badge === "Low stock" || badge === "Out of stock") && "border-brand-line bg-background",
            )}
          >
            {badge}
          </Badge>
        )}

        {/* A disabled "Out of stock" button under an "Out of stock" badge says
            the same thing twice, and the badge is the one that is always
            visible. A box keeps its button: its badge never says sold out, so
            the disabled control is the only signal there is. */}
        {!soldOut && <CardAddButton product={product} />}
      </div>

      <Link
        href={`/store/products/${product.slug}`}
        aria-label={product.name}
        className={cn(
          "mt-3 rounded-sm text-sm font-semibold leading-snug text-foreground",
          "transition-colors hover:text-brand motion-reduce:transition-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          /* Stretches the link's hit area over the whole card. The image well
             is `relative`, so this overlay is clipped to the card, and the add
             button's `z-10` keeps it clickable above the overlay. */
          "after:absolute after:inset-0 after:content-['']",
        )}
      >
        {product.name}
      </Link>

      {/* Nothing at all when there are no reviews — "0.0 (0)" is worse than
          silence on a card, and an empty star row would still claim a rating
          exists. These are real customer ratings now, aggregated by the API in
          one request for the whole grid; the flag that used to suppress
          invented ones is gone with the fixtures that needed it. */}
      {showRating && rating.count > 0 && (
        <RatingStars
          rating={rating.average}
          count={rating.count}
          className="mt-1.5"
        />
      )}

      {/* What the shelf costs first, and what it is reduced from second. The
          figure takes the commerce orange; the reference stays grey and struck
          so the two never read as two prices a shopper has to choose between.
          `typicalFrom` answers null when the quoted size has no reference, and
          `Price` hides a reference that does not beat the figure, so a card
          with nothing to compare shows one line. */}
      <Price
        from
        stacked
        amount={priceFrom(product)}
        compareAt={typicalFrom(product)}
        /* `priceFrom` is the CHEAPEST size's figure, so the currency that
           denominates it is that same size's — read together, never assumed.
           See `priceFrom`'s own comment. */
        currency={cheapestSize(product).currency}
        size="sm"
        amountClassName="text-sale"
        className="mt-1.5"
      />

      {/* THE LADDER'S BEST OFFER, or nothing. The tag is the shape a shopper
          scans; the sentence beside it is the part they can act on, because a
          bare "Bulk Sale" names neither a saving nor a quantity. */}
      {bulk && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <Badge
            variant="outline"
            className="rounded border-transparent bg-bulk-soft px-2 font-semibold text-bulk"
          >
            Bulk Sale
          </Badge>
          <p className="text-xs text-muted-foreground">{bulk}</p>
        </div>
      )}

      {/* A BOX HAS NO COLOURS TO SHOW. Its one "colour" is a nameless grey
          placeholder, so the swatch row would be a single grey dot claiming a
          colour. The row's slot says what the product is instead. It also sits
          outside the link, so its `sr-only` colour names never join the link's
          accessible name. */}
      {isBox ? (
        <p className="mt-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Mystery box
        </p>
      ) : (
        colours.length > 0 && (
          <ColourSwatches
            colours={colours}
            max={10}
            className="mt-2.5"
            label={`Colours available for ${product.name}`}
          />
        )
      )}
    </div>
  );
}
