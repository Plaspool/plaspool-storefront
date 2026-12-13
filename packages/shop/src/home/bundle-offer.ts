import type { BulkTier, Product } from "../data/types";
import type { CurrencyCode } from "../data/currency-config";
import { cheapestSize } from "../data/money";

/**
 * A real bundle ladder lifted out of a live catalogue, for the places that
 * advertise bulk pricing without a product page underneath them — the marketing
 * landing, and any future band.
 */
export interface BundleOffer {
  /** Whose ladder it is, so the copy can name a product a shopper can buy. */
  name: string;
  tiers: BulkTier[];
  /** MINOR UNITS of the reference size, in `currency`. */
  basePrice: number;
  currency: CurrencyCode;
}

/**
 * The richest ladder on the page, priced off the cheapest size of that product.
 *
 * DERIVED, NEVER INVENTED. `STANDARD_TIERS` is an empty array by design — the
 * shop-wide default lives on the API now, and a second copy of it here would be
 * a rule that disagrees with what customers are charged. So the landing reads
 * the rungs off products it has already fetched. If none of them has a ladder,
 * this returns null and the section renders nothing, which is the honest answer
 * and the same rule `BulkPromo` follows.
 */
export function bundleOfferFrom(products: Product[]): BundleOffer | null {
  const candidates = products.filter((product) => product.bulkTiers.length > 0 && product.sizes.length > 0);
  if (candidates.length === 0) return null;

  const product = candidates.reduce((best, current) =>
    current.bulkTiers.length > best.bulkTiers.length ? current : best,
  );
  const size = cheapestSize(product);

  return {
    name: product.name,
    tiers: product.bulkTiers,
    basePrice: size.priceMinor,
    currency: size.currency,
  };
}
