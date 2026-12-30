import type { Product } from "../data/types";
import { headroomFor, maxQtyFor, stockOf } from "../cart/stock";

export type Picks = Record<string, number>;

export interface MixRow {
  id: string;
  name: string;
  hex: string;
  variantId: string;
  max: number;
}

/** The colours that can go in a mix, and how many of each are left to add. */
export function mixRows(product: Product, sizeId: string, inCart: (colourId: string) => number): MixRow[] {
  return product.colours.flatMap((colour) => {
    const variantId = product.variantIds[`${colour.id}:${sizeId}`];
    if (!colour.inStock || !variantId) return [];
    const stock = stockOf(product, colour.id, sizeId);
    const left = stock?.backorderable ? null : headroomFor(stock?.available ?? null, inCart(colour.id));
    if (left === 0) return [];
    const max = maxQtyFor(left === null ? stock : { available: left, backorderable: false });
    return [{ id: colour.id, name: colour.name, hex: colour.hex, variantId, max }];
  });
}

export const totalOf = (picks: Picks): number => Object.values(picks).reduce((sum, n) => sum + n, 0);

/** Shares `target` out one at a time, keeping what was already picked where it can. */
export function fillTo(rows: MixRow[], picks: Picks, target: number): Picks {
  const next: Picks = Object.fromEntries(rows.map((row) => [row.id, Math.min(picks[row.id] ?? 0, row.max)]));
  let left = target - totalOf(next);
  while (left !== 0) {
    const step = left > 0 ? 1 : -1;
    const open = rows.filter((row) => (step > 0 ? next[row.id] < row.max : next[row.id] > 0));
    if (open.length === 0) break;
    const row = open.reduce((best, r) =>
      step > 0 ? (next[r.id] < next[best.id] ? r : best) : next[r.id] > next[best.id] ? r : best,
    );
    next[row.id] += step;
    left -= step;
  }
  return next;
}
