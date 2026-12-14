import { applyBps, tierFor } from "./bulk";
import type { BulkTier, Colour, Product, Review, RatingSummary, SizeOption } from "./types";

/* Re-exported so the ladder has ONE implementation while call sites keep
   importing their pricing helpers from one module. `bulk.ts` owns it. */
export { tierFor };

/**
 * `₦18,500` — sign, comma groups, no decimals.
 *
 * Hand-rolled rather than `Intl.NumberFormat`, deliberately. NGN formatting
 * varies with the ICU build: full-icu Node emits `₦18,500`, a small-icu or
 * Workers runtime can emit `NGN 18,500`. A server and client that disagree on
 * a price string is a hydration error on every product on the page.
 */
export function formatNaira(amount: number): string {
  const n = Math.round(Math.abs(amount));
  const grouped = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${amount < 0 ? "-" : ""}₦${grouped}`;
}

/**
 * The unit price a quantity would earn, IN WHOLE NAIRA, for the product page.
 *
 * ═══ "TIERS APPLY PER LINE" WAS TRUE AND IS NOT ANY MORE ═══
 * That was this file's rule while the ladder was a storefront policy constant.
 * The API now sums quantity PER PRODUCT, ACROSS VARIANTS — three black spools
 * plus two white of the same product is five, and both lines take the 5-rung —
 * so nothing may present this as what a cart line will cost. It answers one
 * question only: "if I bought N of this, what would each one be?", which is
 * exactly what the buy box asks before a basket exists.
 *
 * Anything with a server line behind it reads `effectiveUnit` instead.
 */
export function unitPriceFor(basePrice: number, tiers: BulkTier[], qty: number): number {
  const tier = tierFor(tiers, qty);
  if (!tier) return basePrice;
  return applyBps(basePrice, tier.percentBps);
}

export function lineTotal(basePrice: number, tiers: BulkTier[], qty: number): number {
  return unitPriceFor(basePrice, tiers, qty) * qty;
}

export function savingsFor(basePrice: number, tiers: BulkTier[], qty: number): number {
  return basePrice * qty - lineTotal(basePrice, tiers, qty);
}

/**
 * The "From X" figure on a card: the cheapest size, IN MINOR UNITS.
 *
 * Returns a bare number because every caller pairs it with
 * `cheapestSize(product).currency` — the size and its currency are read
 * together or not at all, and a helper that answered `{amount, currency}` here
 * would just be `cheapestSize` with one field hidden.
 */
export function priceFrom(product: Product): number {
  return Math.min(...product.sizes.map((s) => s.priceMinor));
}

/** The size `priceFrom` quotes. A card's add button adds this one, so the
 *  price shown and the price added always agree — and its `currency` is the
 *  one `priceFrom`'s figure is denominated in. */
export function cheapestSize(product: Product): SizeOption {
  return product.sizes.reduce((min, size) =>
    size.priceMinor < min.priceMinor ? size : min,
  );
}

/** The colour a card tints its spool with, and the one its add button adds. */
export function firstInStockColour(product: Product): Colour {
  return product.colours.find((colour) => colour.inStock) ?? product.colours[0];
}

/**
 * The colours a shopper may actually be offered — everywhere a colour is
 * presented as a choice.
 *
 * ═══ AN UNBUYABLE COLOUR IS NOT AN OPTION, SO IT IS NOT SHOWN ═══
 * Out-of-stock colours used to be rendered struck through: a swatch with a
 * diagonal line across it, in the row on a card and in the buy box's picker.
 * That is a real pattern, and it is the wrong one here. On a card the row is
 * six discs at 16px with no names beside them, so the strike reads as noise or
 * as a rendering fault rather than as "sold out" — and either way it spends a
 * slot in a truncating list on something nobody can buy, pushing a colour they
 * CAN buy behind the `+N`. `inStock` here is `coloursFrom`'s `sellable`:
 * priced AND (available or backorderable). A swatch failing that test has
 * nothing to offer, so it is left out.
 *
 * ═══ EXCEPT WHEN THAT WOULD LEAVE NOTHING ═══
 * A product whose every colour is sold out falls back to the full list, still
 * struck through. The alternative is a card with an empty swatch row and a buy
 * box with no colour control at all, which reads as "this product has no
 * colours" rather than "they are all gone" — and it would leave
 * `firstInStockColour` selecting a colour no control displays. Nothing is
 * hidden here that the shopper could have ordered.
 */
export function availableColours(product: Product): Colour[] {
  const sellable = sellableColours(product);
  return sellable.length ? sellable : product.colours;
}

/**
 * The colours a shopper may order, with no fallback.
 *
 * ═══ A CARD SHOWS WHAT IT CAN SELL, OR NOTHING ═══
 * `availableColours` keeps the struck list when every colour is gone, because a
 * buy box with no colour control at all reads as "this product has no colours".
 * A listing card has no such problem to solve: it already wears an "Out of
 * stock" badge, and a row of slashed discs under it says the same thing twice
 * in a form that reads as a rendering fault. So the card asks this question
 * instead, and draws the row only when there is an answer.
 */
export function sellableColours(product: Product): Colour[] {
  return product.colours.filter((colour) => colour.inStock);
}

/**
 * The reference the card's "From" figure is reduced from, IN MINOR UNITS.
 *
 * THE SAME SIZE `priceFrom` QUOTES, not the cheapest reference on the product.
 * Pairing a 250 g price with a 1 kg typical is a saving that does not exist, and
 * the two figures are only comparable because they come off one size — the rule
 * `cheapestSize` already states about currency.
 */
export function typicalFrom(product: Product): number | null {
  return cheapestSize(product).compareAtMinor;
}

/**
 * What the buy box says when the chosen colour cannot be bought.
 *
 * ═══ NEVER ASK THEM TO PICK ANOTHER COLOUR THAT DOES NOT EXIST ═══
 * The old line was always "{name} is out of stock. Pick another colour."
 * `availableColours` hides every unbuyable swatch whenever ANY colour is still
 * sellable, and the picker used to refuse a click on an unbuyable one. So that
 * sentence only ever appeared when EVERY colour was gone — the one case where
 * there is no other colour to pick. Shoppers tapped the remaining discs,
 * nothing happened, and Buy Now still said Buy Now. Say we are out of stock,
 * and only invite a pick when one actually exists.
 */
export function outOfStockMessage(colour: Colour, colours: Colour[]): string {
  const another = colours.some((c) => c.inStock && c.id !== colour.id);
  if (another) return `${colour.name} is out of stock. Pick another colour.`;
  return "This product is out of stock.";
}

/** True when no colour on the product can be bought. */
export function isProductSoldOut(product: Pick<Product, "colours">): boolean {
  return product.colours.length > 0 && product.colours.every((colour) => !colour.inStock);
}

export function ratingSummary(reviews: Review[]): RatingSummary {
  const distribution: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const review of reviews) distribution[5 - review.rating] += 1;
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return {
    average: reviews.length ? Math.round((total / reviews.length) * 10) / 10 : 0,
    count: reviews.length,
    distribution,
  };
}
