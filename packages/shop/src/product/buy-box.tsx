"use client";

import * as React from "react";
import { LoaderCircle, Truck } from "lucide-react";
import { Button, cn } from "@plaspool/ui";

import type { Colour, Product, SizeOption } from "../data/types";
import { tierFor } from "../data/bulk";
import { availableColours, outOfStockMessage, unitPriceFor } from "../data/money";
import { DELIVERY } from "../data/config";
import { starsFromAggregate } from "../data/reviews";
import type { ReviewAggregate } from "../data/reviews";
import { Price } from "../components/price";
import { ColourSwatches } from "../components/colour-swatches";
import { RatingStars } from "../components/rating-stars";
import { QuantityStepper } from "../components/quantity-stepper";
import { BulkTierCards } from "../components/bulk-tier-cards";
import { NextTierHint } from "./next-tier-hint";
import { BoxCues, BoxHowItWorks, BoxItemCountLine, BoxSizePicker, MysteryBoxLabel, placeBoxCues } from "./mystery-box";
import type { BoxSizeChoice } from "./mystery-box";
import { MixAddButton, MixPicker, MixToggle, type Mix } from "./mix-picker";
import { totalOf } from "./mix";
import { OfferNotice } from "./offer-notice";
import type { ProductOffer } from "../data/marketing";
import { FeatureList } from "./feature-list";
import { mysteryBoxOf } from "../data/mystery-box";
import type { BoxCue } from "../data/mystery-box";
import { AddToCartButton } from "../cart/add-to-cart";
import type { CartLineKey } from "../cart/types";
import { useCart } from "../cart/cart-context";
import { lineKey } from "../cart/line-key";
import { StockNotice } from "../cart/stock-notice";

/**
 * Everything you need to decide with, in the order the spec fixes: name,
 * rating, price, colour, size, quantity, tiers, features, delivery, actions.
 *
 * The headline price is the LIVE one; the bulk rung is stated beside it rather
 * than replacing it — see the note on `rung` below for what that fixes. That
 * is what makes the tier ladder underneath real rather than decorative.
 *
 * All state is owned by `ProductBuySection` above, because the sticky bar
 * shows the same figures and a second copy of this state is exactly how a bar
 * ends up quoting a price the buy box no longer shows.
 */

/**
 * "Buy Now" adds the line and opens the drawer, same as before — checkout
 * exists now, but the drawer's own "Checkout" button is the way in, and this
 * button's job stops at getting the item into the cart. Making "Buy Now"
 * itself jump straight to `/checkout` would skip the one place a customer
 * sees the drawer confirm what was actually added, and would special-case
 * this button against every other add-to-cart control in the store for a
 * step that is one click away either way.
 */
export function BuyNowButton({
  line,
  qty,
  disabled = false,
  className,
}: {
  line: CartLineKey;
  qty: number;
  disabled?: boolean;
  className?: string;
}) {
  const cart = useCart();
  const loading = !disabled && cart.pending && cart.pendingKey === lineKey(line);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={disabled || cart.pending}
        aria-busy={loading}
        aria-label={disabled ? "Out of stock" : undefined}
        /* ═══ SURFACE PIN — EXCUSED FROM THE FLAG, ON PURPOSE ═══════════════
           Owner decision: "for now leave the add to cart and buy now buttons
           they are okay". Delete this one prop and the button rejoins
           `DEFAULT_BUTTON_SURFACE`. Matched to `AddToCartButton`, which carries
           the same pin — the pair reads as one control and must stay that way. */
        surface="neo"
        onClick={() => {
          if (disabled || cart.pending) return;
          void cart.add(line, qty);
          cart.open();
        }}
        className={cn(
          // Matched to AddToCartButton so the pair reads as one control: same
          // height, same label size, same stroke and press. The fill stays
          // white — it is the secondary of the two, and #10 kept its colour.
          // `variant="outline"` resolves to the `default` tone, whose `neo` row
          // IS that white fill and 2px foreground stroke, so nothing is written
          // out here any more.
          "h-12 px-5 text-base",
          className,
        )}
      >
        {/* A disabled control that still says "Buy Now" looks broken — that
            was the live complaint. The label has to carry the reason. */}
        {loading ? (
          <LoaderCircle aria-hidden="true" className="mr-2 h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" />
        ) : null}
        {disabled ? "Out of stock" : "Buy Now"}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {loading ? "Adding to cart" : ""}
      </span>
    </>
  );
}

export interface BuyBoxProps {
  product: Product;
  colour: Colour;
  size: SizeOption;
  quantity: number;
  /** Approved-review summary from the API; draws the stars under the name. */
  reviewAggregate: ReviewAggregate;
  offers?: ProductOffer[];
  onOfferClaimed?: () => Promise<void>;
  onColourChange: (id: string) => void;
  onSizeChange: (id: string) => void;
  onQuantityChange: (n: number) => void;
  /**
   * The stepper's ceiling for the CHOSEN variant, decided by `ProductBuySection`.
   *
   * Passed in rather than derived here because the section owns the quantity
   * and already clamps it against this number — two readings of the rule is two
   * places for them to disagree, and the disagreement would be a stepper whose
   * `max` and whose value came from different variants.
   */
  maxQty: number;
  /**
   * Units on the shelf for the CHOSEN variant, or null when nothing counts it.
   *
   * NOT `maxQty`, which is the same number dressed for a control: it floors at 1
   * so the stepper stays coherent and stands 99 up for a variant nobody tracks,
   * either of which would print a stock claim the shop never made. The section
   * above reads it off `variantStock` and hands it down, so the caption and the
   * ceiling come from one decision about one variant.
   */
  remaining: number | null;
  allInCart?: boolean;
  /**
   * The "leave out the packaging" control, or null when nothing is offered.
   *
   * A SLOT RATHER THAN A FETCH. The offer depends on the quantity, the choice
   * has to survive until there is a cart to record it against, and the write
   * happens after `POST /cart/lines` lands — none of which is the buy box's
   * business. `ProductBuySection` owns all of it, exactly as it owns colour,
   * size and quantity, and hands the finished control down. Null renders
   * nothing at all: `offers: []` is the ordinary answer and deserves no empty
   * state.
   */
  addOnControl?: React.ReactNode;
  /** Fired when Add to cart is pressed, so the section can record an add-on
   *  intent against the cart that is about to exist. Dispatch, not
   *  completion — see `AddToCartButtonProps.onAdded`. */
  onAdded?: () => void;
  /**
   * PRESENT ONLY FOR THE MYSTERY BOX: whether it can be filled right now. Its
   * presence is what switches the box layout on; the section above decides
   * box-ness once, through `isMysteryBox`.
   */
  boxSellable?: boolean;
  /** The box's live cues for the SELECTED size; empty until the first read. */
  boxCues?: BoxCue[];
  /** The box's sizes, in the owner's order. Empty for a single unnamed size,
   *  which draws no picker at all. */
  boxChoices?: BoxSizeChoice[];
  /** Items in every box of the selected size. */
  boxItemCount?: number | null;
  /** Absent when there are no bulk prices or only one colour to choose. */
  mix?: Mix;
  className?: string;
}

export function BuyBox({
  product,
  colour,
  size,
  quantity,
  reviewAggregate,
  offers,
  onOfferClaimed,
  onColourChange,
  onSizeChange,
  onQuantityChange,
  maxQty,
  remaining,
  allInCart = false,
  addOnControl,
  onAdded,
  boxSellable,
  boxCues,
  boxChoices,
  boxItemCount,
  mix,
  className,
}: BuyBoxProps) {
  const mixing = mix !== undefined && mix.picks !== null;
  const count = mixing ? totalOf(mix.picks ?? {}) : quantity;
  const isBox = boxSellable !== undefined;
  const boxContent = isBox ? mysteryBoxOf(product) : null;
  const cues = placeBoxCues(boxCues ?? []);
  /* Real reviews only. This read the invented fixtures behind a feature flag
     until there was an API to ask; a product nobody has reviewed now shows no
     stars rather than a manufactured score. */
  const showRating = reviewAggregate.count > 0;

  /* ═══ THE HEADLINE PRICE IS THE LIVE ONE, AND NO LONGER MOVES WITH THE
     STEPPER — this reverses what this file's header used to say. ═══
     It read `unitPriceFor(..., quantity)` and was handed to `Price` as
     `amount`, with the list price as `compareAt`. That struck ₦24,000 against
     a five-up price of ₦18,000 and read as a 25% sale when the sale was 17%
     and the rest was earned by quantity — two discounts with different causes
     collapsed into one strike-through. The rung is stated separately now, with
     the quantity that earns it, so raising the stepper still changes what the
     block says; it changes the honest half. */
  const rung = tierFor(product.bulkTiers, count);
  const unit = unitPriceFor(size.priceMinor, product.bulkTiers, count);
  const line: CartLineKey = {
    productSlug: product.slug,
    colourId: colour.id,
    sizeId: size.id,
  };
  /* THE BOX IS SOLD OUT WHEN IT CANNOT BE FILLED, which the colour flag cannot
     know. See `boxSizeSellable`. */
  const boxSoldOut = boxSellable === false;
  const outOfStock = isBox ? boxSoldOut : !colour.inStock;
  const canAdd = mixing || (!outOfStock && !allInCart);

  /* A single-size product still renders the control, disabled: an absent
     control reads as an unanswered question about what you are buying. */
  const singleSize = product.sizes.length === 1;

  /* A PRODUCT WHOSE CATALOGUE RECORDS NO WEIGHT HAS NOTHING TO PUT HERE.
     `sizeLabelOf` leaves the label empty when neither the weight axis nor
     `weightGrams` says anything, and one blank button under a "Size" heading
     asks a question with no answer. The price above already states what is
     being bought, and the variant is still the one Add to cart adds. */
  const showSizes = product.sizes.some((option) => option.label !== "");

  const sizeLabelId = React.useId();

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-5", className)}>
      <div>
        {isBox && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <MysteryBoxLabel />
            <BoxCues cues={cues.badge} />
          </div>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {product.name}
        </h1>
      </div>

      {showRating && (
        <RatingStars
          rating={starsFromAggregate(reviewAggregate)}
          count={reviewAggregate.count}
          size="md"
        />
      )}

      <Price
        amount={size.priceMinor}
        currency={size.currency}
        compareAt={size.compareAtMinor}
        bulkAmount={unit}
        bulkQty={rung?.minQty ?? null}
        size="lg"
      />

      {offers && onOfferClaimed && (
        <OfferNotice offers={offers} unitMinor={unit} currency={size.currency} onClaimed={onOfferClaimed} />
      )}

      {mix && <MixToggle mix={mix} />}

      {mixing && (
        <div>
          <p className="mb-2 text-sm text-muted-foreground">Any mix of colours counts towards the bulk price.</p>
          <MixPicker mix={mix} />
          <p role="status" className="mt-3 text-sm font-semibold text-foreground">
            {count} chosen
          </p>
          <NextTierHint tiers={product.bulkTiers} quantity={count} anyColour className="mt-1" />
        </div>
      )}

      {!isBox && !mixing && (
      <div>
        <p className="text-sm font-semibold text-foreground">Colour</p>
        <ColourSwatches
          /* Only colours somebody can order — the card's row and this picker
             have to agree, or a colour vanishes between the grid and the buy
             box. See `availableColours`. */
          colours={availableColours(product)}
          selectedId={colour.id}
          onSelect={onColourChange}
          className="mt-2"
        />
        {/* A swatch grid with no name is unusable for anyone who cannot tell
            the hues apart. */}
        <p className="mt-1.5 text-sm text-muted-foreground">
          {colour.inStock ? colour.name : `${colour.name} — out of stock`}
        </p>
      </div>
      )}

      {/* THE COUNT IS THE PROMISE, and it follows the size, as the price,
          the photo and the cues do. The urgency lines sit under it, replaced
          by the sold-out words when this size is out. */}
      {isBox && <BoxItemCountLine size={{ itemCount: boxItemCount, boxItemCount: size.boxItemCount }} />}
      {isBox && !boxSoldOut && <BoxCues cues={cues.price} />}
      {isBox && boxChoices && boxChoices.length > 0 && (
        <BoxSizePicker choices={boxChoices} selectedId={size.id} onSelect={onSizeChange} />
      )}

      {!isBox && showSizes && (
        <div>
          <p id={sizeLabelId} className="text-sm font-semibold text-foreground">
            Size
          </p>
          <div role="group" aria-labelledby={sizeLabelId} className="mt-2 flex flex-wrap gap-2">
            {product.sizes.map((option) => {
              const active = option.id === size.id;
              /* THE GRAM FIGURE IS A SECOND READING, NOT A REPEAT.
                 `1kg` beside `1000 g` is worth showing: one is what the seller
                 typed, the other is what it weighs, and the pair answers
                 "how much is a kilo, exactly". `100 g` beside `100 g` is just
                 the same words twice — which is what happens whenever
                 `sizeLabelOf` DERIVED the label from `weightGrams` because no
                 weight axis was set. Whitespace and case are ignored so `100g`
                 counts as the same reading as `100 g`. */
              const grams = `${option.weightGrams} g`;
              const fold = (v: string) => v.replace(/\s+/g, "").toLowerCase();
              const showGrams = option.weightGrams > 0 && fold(option.label) !== fold(grams);
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  disabled={singleSize}
                  onClick={() => onSizeChange(option.id)}
                  className={cn(
                    "inline-flex items-baseline gap-2 rounded-lg border px-3 py-2 transition-colors motion-reduce:transition-none",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    "disabled:cursor-default",
                    active
                      ? "border-brand bg-brand-soft text-foreground"
                      : "border-brand-line text-muted-foreground hover:border-foreground hover:text-foreground",
                  )}
                >
                  <span className="text-sm">{option.label}</span>
                  {showGrams && (
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {grams}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {canAdd && !mixing && (
      <div>
        <p className="text-sm font-semibold text-foreground">Quantity</p>
        <QuantityStepper
          value={quantity}
          onChange={onQuantityChange}
          max={maxQty}
          label={product.name}
          className="mt-2"
        />
        {/* WHY THE PLUS BUTTON STOPPED, in the number that lets them decide
            what to do about it, and how few are left while the shelf is low.
            Silent above ten, and silent on the box: its "Only N left" is the
            admin's cue, not ours. */}
        {!isBox && (
          <StockNotice remaining={remaining} qty={quantity} className="mt-2" />
        )}
        {/* Computed from `bulkTiers` alone — no request per key press. Renders
            nothing without a ladder or on the top rung. */}
        <NextTierHint tiers={product.bulkTiers} quantity={quantity} anyColour={mix !== undefined} className="mt-2" />
      </div>
      )}

      {/* A rung the shelf cannot fill still sets the stepper to its ceiling,
          which is the honest reading: it is the best price this variant can
          actually be ordered at. But an EMPTY shelf offers no ladder at all —
          bulk pricing is a promise about buying more of a thing nobody can buy
          right now, so the cards go with the stock and come back with it. */}
      {canAdd && (
        <BulkTierCards
          tiers={product.bulkTiers}
          basePrice={size.priceMinor}
          currency={size.currency}
          quantity={count}
          onQuantityChange={(n) => (mixing ? mix.onFill(n) : onQuantityChange(Math.min(n, maxQty)))}
        />
      )}

      <FeatureList features={product.features} />

      {boxContent && (
        <BoxHowItWorks title={boxContent.howItWorks.title} steps={boxContent.howItWorks.steps} />
      )}

      {/* Delivery certainty is a live objection in this market, not a
          footnote at the bottom of the page. */}
      <div className="flex gap-2 border-t border-brand-line pt-5">
        <Truck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        <ul className="flex flex-col gap-1 text-sm leading-6 text-muted-foreground">
          <li>{DELIVERY.abuja}</li>
          <li>{DELIVERY.nationwide}</li>
        </ul>
      </div>

      {outOfStock && !isBox && !mixing && (
        <p
          role="status"
          className="rounded-lg bg-brand-soft px-3 py-2.5 text-sm font-semibold text-foreground"
        >
          {outOfStockMessage(colour, product.colours)}
        </p>
      )}
      {/* The owner's words for sold out, if they left the cue on. Whether it IS
          sold out is still the numbers' call — see `boxSizeSellable`. */}
      {boxSoldOut && <BoxCues cues={cues.soldOut} />}

      {/* OVER THE ACTIONS, NOT UNDER THEM — which reverses what this block used
          to argue. The owner's call, and the reason is order of reading: the
          saving is the only one on this page that is already inside the price
          rather than added to it, so a shopper who taps first and scrolls
          second never learns the difference. Out of stock, there is nothing to
          opt out of, so it still goes. */}
      {canAdd && addOnControl}

      {mixing ? (
        <MixAddButton mix={mix} />
      ) : outOfStock ? (
        /* ONE button that says the truth. Leaving "Add to cart" and "Buy Now"
           on screen, disabled, with only an aria-label for the reason, is how
           a sold-out catalogue read as a broken shop. */
        <Button
          type="button"
          disabled
          surface="neo"
          aria-label={boxSoldOut ? "Sold out" : "Out of stock"}
          className="h-10 w-full px-4 text-sm"
        >
          {boxSoldOut ? "Sold out" : "Out of stock"}
        </Button>
      ) : allInCart ? (
        <Button
          type="button"
          disabled
          surface="neo"
          aria-label="All available stock is in your cart"
          className="h-10 w-full px-4 text-sm"
        >
          All available stock is in your cart
        </Button>
      ) : (
        <div className="flex flex-wrap gap-3">
          <AddToCartButton line={line} qty={quantity} onAdded={onAdded} />
          <BuyNowButton line={line} qty={quantity} />
        </div>
      )}
    </div>
  );
}
