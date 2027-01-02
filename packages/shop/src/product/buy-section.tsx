"use client";

import * as React from "react";
import { cn } from "@plaspool/ui";

import type { Product } from "../data/types";
import type { ReviewAggregate } from "../data/reviews";
import type { AddOnOffer } from "../data/cart-api";
import { firstInStockColour, cheapestSize } from "../data/money";
import { fetchProductAddOns } from "../data/add-ons-api";
import { setAddOnChoice } from "../data/checkout-api";
import { useCart } from "../cart/cart-context";
import { headroomFor, maxQtyFor, stockOf } from "../cart/stock";
import {
  boxCuesOf,
  boxSizeOptions,
  boxSizeSellable,
  boxStock,
  isMysteryBox,
  showBoxSizePicker,
} from "../data/mystery-box";
import { useBoxAvailability } from "../components/use-box-availability";
import { Gallery } from "./gallery";
import { BuyBox } from "./buy-box";
import { useProductOffers } from "./offer-notice";
import type { ProductOffer } from "../data/marketing";
import { fillTo, mixRows, totalOf, type Picks } from "./mix";
import { AddOnOptOut, AddOnRequired } from "./add-on-opt-out";
import { StickyBuyBar } from "./sticky-buy-bar";

/** How long the stepper has to settle before the offers are re-asked. Press
 *  and hold on plus is one request per repeat without it, and the answer to
 *  every one but the last is thrown away. */
const QTY_SETTLE_MS = 250;

/**
 * The buy side of the product page, and the one owner of its selection state.
 *
 * Why one component and not three siblings: the gallery's tint, the buy box's
 * price and the sticky bar's price all read the same colour, size and
 * quantity. Three copies of that state is how a sticky bar ends up showing a
 * price the buy box has already moved on from — the classic PDP bug. Here
 * there is one copy and three readers of it.
 */

export interface ProductBuySectionProps {
  product: Product;
  /** Passed straight through to the buy box's stars — see `ProductPage`. */
  reviewAggregate: ReviewAggregate;
  /**
   * The add-ons this product would be offered AT QUANTITY ONE, read on the
   * server so the control is in the first paint rather than popping in after
   * hydration.
   *
   * `[]` is the ordinary answer and means "draw nothing". The list is re-asked
   * from the browser whenever the quantity moves — see the effect below for
   * why that is a re-fetch and not a multiplication.
   */
  initialAddOns?: AddOnOffer[];
  offers?: ProductOffer[];
  className?: string;
}

export function ProductBuySection({
  product,
  reviewAggregate,
  initialAddOns,
  offers: publicOffers,
  className,
}: ProductBuySectionProps) {
  const [productOffers, reloadOffers] = useProductOffers(product.slug, publicOffers ?? []);
  const [colourId, setColourId] = React.useState(() => firstInStockColour(product).id);
  const isBox = isMysteryBox(product);
  /* THE OWNER'S ORDER DECIDES THE DEFAULT on a box — their first size, not the
     cheapest one. `boxSizeOptions` is also the only list a picker is built
     from, so a size the admin no longer sells can never be selected. */
  const boxSizes = React.useMemo(() => boxSizeOptions(product), [product]);
  const [sizeId, setSizeId] = React.useState(
    () => (isBox ? boxSizes[0]?.option.id : undefined) ?? cheapestSize(product).id,
  );
  const [chosenQuantity, setQuantity] = React.useState(1);

  const colour = product.colours.find((c) => c.id === colourId) ?? product.colours[0];
  const size = product.sizes.find((s) => s.id === sizeId) ?? product.sizes[0];

  /* The box's live, fillable stock — see `useBoxAvailability`. */
  const { availabilityOf: availabilityFor, refresh: refreshBox } = useBoxAvailability(product, colour.id);
  /* ═══ EVERY SIZE IS READ, NOT ONLY THE ONE ON SCREEN ═══
     The sizes share one shelf of spools, so selling a 10kg box lowers what the
     5kg box can fill. A picker that only re-read the selected size would leave
     the others' sold-out state as stale as the last selection. */
  const selectedBox = boxSizes.find((entry) => entry.option.id === size.id) ?? null;
  const boxChoices = boxSizes.map(({ box, option }) => ({
    id: option.id,
    label: box.size,
    sellable: boxSizeSellable(box, availabilityFor(option.id)),
  }));
  const soldOut = isBox
    ? !boxSizeSellable(selectedBox?.box ?? size, availabilityFor(size.id))
    : undefined;

  /**
   * ═══ STOCK IS A PROPERTY OF THE VARIANT, SO IT MOVES WHEN THE PICKER DOES ═══
   * `colour.inStock` is a boolean ROLLED UP ACROSS SIZES — a colour reads as in
   * stock if any one of its weights is — so it can say nothing about how many of
   * THIS weight in THIS colour there are. `variantStock` is keyed on the pair,
   * which is the only key that can answer.
   */
  const shelf = stockOf(product, colour.id, size.id);
  const cart = useCart();
  const held = isBox || shelf?.backorderable
    ? null
    : (cart.resolved.find(
        (line) =>
          line.product.slug === product.slug && line.colour.id === colour.id && line.size.id === size.id,
      ) ?? null);
  /* THE COUNT THE CAPTION PRINTS, separate from the ceiling below on purpose: a
     backorder is sold past zero deliberately and a box's figure is how many
     boxes can be FILLED, so neither has a shelf to report. */
  const remaining = isBox || shelf?.backorderable ? null : held ? held.remaining : (shelf?.available ?? null);
  const headroom = headroomFor(remaining, held?.qty ?? 0);
  const maxQty = maxQtyFor(
    isBox
      ? boxStock(availabilityFor(size.id))
      : remaining === null
        ? shelf
        : { available: headroom, backorderable: false },
  );
  const allInCart = held !== null && headroom === 0;

  /**
   * DERIVED, NOT AN EFFECT THAT WRITES BACK.
   *
   * The quantity outlives the picker: choose 9 of a colour with plenty, switch
   * to one with 2 left, and the state still says 9. Clamping in an effect would
   * render the wrong number for a frame and then correct it — and would fight
   * the shopper's own typing on the way back up. Deriving it means the control
   * is never able to show a quantity this variant cannot supply, and the raw
   * choice is remembered for when they switch back to something that has it.
   */
  const single = Math.min(chosenQuantity, maxQty);

  const [picks, setPicks] = React.useState<Picks | null>(null);
  const rows =
    isBox || product.bulkTiers.length === 0
      ? []
      : mixRows(
          product,
          size.id,
          (id) =>
            cart.resolved.find(
              (line) =>
                line.product.slug === product.slug && line.colour.id === id && line.size.id === size.id,
            )?.qty ?? 0,
        );
  const canMix = rows.length > 1 || (rows.length === 1 && picks !== null);
  const mixing = canMix && picks !== null;
  /* Stock can drop below what was picked while the page is open. */
  const mixPicks = mixing
    ? Object.fromEntries(rows.map((row) => [row.id, Math.min(picks[row.id] ?? 0, row.max)]))
    : null;
  const quantity = mixPicks ? Math.max(1, totalOf(mixPicks)) : single;

  /* ═══════════════════════════════════════════════════════════════════════
     THE ADD-ON OPT-OUT — "send it without the box", before there is a cart.

     Three pieces of state, and each exists because the other two cannot answer
     for it:

       `offers`     what the API says this product would be offered, for the
                    quantity currently on screen. Server-rendered at 1, re-read
                    from the browser as the stepper moves.
       `leaveOut`   the shopper's intent, held locally because there may be no
                    cart to record it against yet. Ticking a box must not
                    create a basket.
       `intentId`   set at Add to cart, cleared once the choice is written. It
                    names the add-on rather than being a boolean, so a stale
                    intent cannot be applied to a different offer.
     ═══════════════════════════════════════════════════════════════════════ */
  const [offers, setOffers] = React.useState<AddOnOffer[]>(initialAddOns ?? []);
  /** The quantity `offers` describes, so the effect below can tell a real
   *  change from its own first run. */
  const [offersQty, setOffersQty] = React.useState(1);
  /* A page brought up to date in place hands down new offers for one item. */
  const [given, setGiven] = React.useState(initialAddOns);
  if (given !== initialAddOns) {
    setGiven(initialAddOns);
    setOffers(initialAddOns ?? []);
    setOffersQty(1);
  }
  const [leaveOut, setLeaveOut] = React.useState(false);
  /**
   * A REF, NOT STATE, and that is a lint rule as much as a design choice.
   *
   * Nothing renders from it — it is a note this component leaves itself about
   * a write it owes the cart — and React 19's `react-hooks/set-state-in-effect`
   * rule (new in the plugin Next 16 ships) correctly refuses the version of
   * this that cleared a `useState` inside the effect below. The same rule
   * `add-to-cart.tsx` documents from the other side.
   */
  const intentRef = React.useRef<string | null>(null);

  const optOut = offers.find((offer) => offer.mode === "opt_out") ?? null;
  const required = offers.filter((offer) => offer.mode === "include" && offer.required);

  /**
   * RE-ASK, DO NOT MULTIPLY.
   *
   * `unitAmount` is per unit, so scaling the saving client-side is exact —
   * right up to the moment a rule's ceiling is crossed. Packaging is offered on
   * carts of one to four items, so at five the offer does not grow, it
   * DISAPPEARS. A client that multiplied would promise "save ₦2,500" for a
   * saving the cart will refuse, which is the one failure this control must not
   * have. Only the server knows where the ceilings are.
   *
   * Aborted on every change and guarded by `cancelled`: a shopper leaning on
   * the plus button issues one of these per repeat, and the answers can arrive
   * out of order. The LAST REQUEST must win, not the last response.
   */
  React.useEffect(() => {
    if (quantity === offersQty) return undefined;
    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => {
      void fetchProductAddOns(product.slug, quantity, controller.signal).then((result) => {
        if (cancelled) return;
        /* A FAILED READ IS "NO OFFERS", never a retained stale one: the old
           list is priced for a quantity nobody is looking at any more, and a
           saving quoted against the wrong number is worse than no saving. */
        setOffers(result?.offers ?? []);
        setOffersQty(quantity);
      });
    }, QTY_SETTLE_MS);
    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [product.slug, quantity, offersQty]);

  /**
   * WRITE THE INTENT ONCE THE CART CAN ACCEPT IT.
   *
   * `cart.add` is fire-and-forget, so "immediately after add to cart" is not a
   * moment this component can name. What it CAN do is watch the cart's own
   * offers, which every write answers with: when the add-on the shopper ticked
   * appears there unanswered, that is the first instant a `PUT` can succeed.
   *
   * ═══ THE OFFER MAY NEVER ARRIVE, AND THAT IS A NORMAL ENDING ═══
   * They had three other things in the basket, so it is now seven items and
   * past the rule's ceiling. The intent is dropped rather than retried, and
   * nothing is said: there is no saving to lose, because there was never one
   * to grant. The same silence `409 add_on_not_offered` gets — which is why
   * the write below does not branch on its result either. "Not offered right
   * now" is a true statement about a cart that has moved on, and
   * `cart.refresh()` is the whole of the correct response.
   *
   * NO `setState` ANYWHERE IN HERE. The intent lives in a ref and the only
   * state this can change is the cart's, through the provider.
   */
  React.useEffect(() => {
    const id = intentRef.current;
    if (!id || cart.pending) return;
    intentRef.current = null;
    const live = cart.addOns.find((offer) => offer.id === id);
    /* Gone from the real cart, or already recorded — either way there is
       nothing left to write. */
    if (!live || live.choice === "declined") return;
    /* No `baseRevision`: this cart's revision was never read here, and the
       write has nothing to race against — see `setAddOnChoice`. */
    void setAddOnChoice(live.id, "declined").then(() => cart.refresh());
  }, [cart]);

  async function addMix() {
    if (!mixPicks) return;
    const items = rows
      .filter((row) => mixPicks[row.id] > 0)
      .map((row) => ({ variantId: row.variantId, qty: mixPicks[row.id] }));
    const { added } = await cart.addVariants(items);
    if (added === 0) return;
    setPicks({});
    if (leaveOut && optOut) intentRef.current = optOut.id;
  }

  /**
   * The tick, and where it goes.
   *
   * ═══ BEFORE THERE IS A CART IT IS AN INTENT; AFTER, IT IS A WRITE ═══
   * Ticking a box must not create a basket, so until the cart holds this offer
   * the answer is local state and nothing is sent. The moment the cart DOES
   * hold it — the shopper added, changed their mind, and unticked — the box
   * has to write through, or the screen would say "keep it" over a cart that
   * still says "declined". `accepted` is the un-tick, because for an
   * `opt_out` that is what "leave the box in" is called.
   */
  function chooseOptOut(next: boolean) {
    setLeaveOut(next);
    const live = optOut ? cart.addOns.find((offer) => offer.id === optOut.id) : null;
    if (!live) return;
    void setAddOnChoice(live.id, next ? "declined" : "accepted").then(() => cart.refresh());
  }

  /* The IntersectionObserver that used to gate the sticky bar is gone (#10):
     the bar is pinned for the whole scroll now, so there is nothing to
     observe and no reason for this component to hold a ref to the buy box. */

  return (
    <div className={cn("w-full min-w-0", className)}>
      {/* `lg:items-start` — without it the grid's default `stretch` hands the
          gallery column the buy box's full height, the gallery's stage grows
          to fill it, and the result is a tall bordered rectangle with the
          spool marooned at the top of it. The two columns are independent
          objects, not two halves of one panel (#21). */}
      <div className="grid gap-8 lg:grid-cols-2 lg:items-start lg:gap-12">
        {/* Sticky only where there is something to be sticky against: at `lg`
            the buy column runs roughly twice the square gallery's height, so
            without this the product image scrolls away while you are still
            choosing a size. `top-20` clears the shop nav (`h-16`) with a
            little air. Below `lg` the two are stacked and there is nothing to
            hold position beside. */}
        {/* The gallery no longer picks the colour — the buy box beside it does,
            and did all along. See `gallery.tsx` for why a second, unlabelled
            picker made of tinted drawings was the wrong left column. */}
        <Gallery
          name={product.name}
          /* A BOX SIZE HAS ITS OWN PHOTOGRAPH, and the gallery's picture is
             keyed by colour. A box has one nameless colour, so the selected
             size's photo is handed in as that colour's — and a size with none
             falls through to the product's pictures exactly as before. */
          colour={isBox ? { ...colour, imageUrl: size.boxImageUrl ?? colour.imageUrl } : colour}
          weightGrams={size.weightGrams}
          productCoverUrl={product.coverImageUrl}
          productImageUrls={product.imageUrls}
          className="lg:sticky lg:top-20"
        />

        <div className="min-w-0">
          {/* `onAdded` FIRES ON DISPATCH, NOT COMPLETION — the effect above is
              what waits for the cart. Only Add to cart carries it: Buy Now
              navigates to the checkout in the same breath, where the extras
              step asks about any unanswered add-on anyway, so an intent that
              could not be recorded there costs a question rather than a silent
              charge. */}
          <BuyBox
            product={product}
            colour={colour}
            size={size}
            quantity={quantity}
            reviewAggregate={reviewAggregate}
            offers={productOffers}
            onOfferClaimed={reloadOffers}
            onColourChange={setColourId}
            onSizeChange={setSizeId}
            onQuantityChange={setQuantity}
            maxQty={maxQty}
            remaining={remaining}
            allInCart={allInCart}
            boxSellable={isBox ? !soldOut : undefined}
            boxCues={isBox ? boxCuesOf(availabilityFor(size.id)) : undefined}
            /* An unnamed single size draws no picker — see `showBoxSizePicker`. */
            boxChoices={isBox && showBoxSizePicker(boxSizes.map((entry) => entry.box)) ? boxChoices : undefined}
            boxItemCount={selectedBox?.box.itemCount ?? null}
            mix={
              canMix
                ? {
                    picks: mixPicks,
                    rows,
                    pending: cart.pending,
                    onMode: (on) => setPicks(on ? fillTo(rows, { [colour.id]: single }, single) : null),
                    onPick: (id, qty) => {
                      if (qty > (mixPicks?.[id] ?? 0)) setColourId(id);
                      setPicks({ ...mixPicks, [id]: qty });
                    },
                    onFill: (target) => setPicks(fillTo(rows, mixPicks ?? {}, target)),
                    onAdd: () => void addMix(),
                  }
                : undefined
            }
            onAdded={() => {
              /* An add can move the box's cues; re-read them. */
              if (isBox) refreshBox();
              if (leaveOut && optOut) intentRef.current = optOut.id;
            }}
            addOnControl={
              optOut || required.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {required.map((offer) => (
                    <AddOnRequired key={offer.id} offer={offer} />
                  ))}
                  {optOut && (
                    <AddOnOptOut
                      offer={optOut}
                      checked={leaveOut}
                      onChange={chooseOptOut}
                      busy={cart.pending}
                    />
                  )}
                </div>
              ) : null
            }
          />
        </div>
      </div>

      {!mixing && <StickyBuyBar
        product={product}
        colour={colour}
        size={size}
        quantity={quantity}
        onQuantityChange={setQuantity}
        maxQty={maxQty}
        soldOut={allInCart ? true : soldOut}
      />}
    </div>
  );
}
