"use client";

import { Tag } from "lucide-react";
import { cn } from "@plaspool/ui";

import { Link } from "../components/link";
import { nextTierFor, percentFromBps } from "../data/bulk";
import { useCart } from "./cart-context";

/* Further off than this it reads as a push, not a tip. */
const CLOSE = 5;

/** The nearest bulk price in the cart, and that any colour gets there. */
export function CartBulkHint({ className }: { className?: string }) {
  const { resolved } = useCart();
  let best: { slug: string; name: string; need: number; percent: number; colours: number } | null = null;
  for (const line of resolved) {
    if (line.issue) continue;
    const next = nextTierFor(line.product.bulkTiers, line.bulkQty);
    if (!next) continue;
    const need = next.minQty - line.bulkQty;
    if (need > CLOSE || (best && best.need <= need)) continue;
    best = {
      slug: line.product.slug,
      name: line.product.name,
      need,
      percent: percentFromBps(next.percentBps),
      colours: line.product.colours.length,
    };
  }
  if (!best) return null;

  return (
    <p className={cn("flex items-start gap-2 text-sm text-muted-foreground", className)}>
      <Tag aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
      <span>
        Add {best.need} more{" "}
        <Link href={`/store/products/${best.slug}`} className="font-semibold text-foreground underline underline-offset-4">
          {best.name}
        </Link>
        {best.colours > 1 ? " in any colour" : ""} to save{" "}
        <span className="font-semibold text-brand">{best.percent}%</span>
      </span>
    </p>
  );
}
