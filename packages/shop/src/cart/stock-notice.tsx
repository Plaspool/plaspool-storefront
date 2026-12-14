"use client";

import { capNotice, type CartCap } from "./cap-report";
import { stockUrgency } from "./stock";

/**
 * The one line under a basket row that explains its quantity.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * THREE SURFACES DREW THE SAME SENTENCE THEIR OWN WAY, AND THEY HAD DRIFTED.
 *
 * The drawer printed the number the provider handed it; `/cart` and the buy box
 * printed the stepper's ceiling, which is a different figure for a variant with
 * nothing left (the ceiling floors at 1 so the control stays coherent). The
 * clamp the server applies on a write was drawn nowhere at all. So the same
 * spool could read "Only 1 left" in one place and say nothing in another, in
 * the one screen a shopper is deciding on.
 *
 * ONE SLOT, MOST URGENT FIRST: the clamp wins over the shelf caption, because
 * it is both newer and rarer, and two numbers under one row is a shopper doing
 * arithmetic during a purchase.
 *
 * PROPS, NOT `useCart()` — the same reason `unsellable-notice.tsx` takes props:
 * this repo's test environment is `node` with no jsdom, and a caption only
 * visible in the rendered bytes is the only kind anyone can assert on.
 * ═══════════════════════════════════════════════════════════════════════════
 */
export interface StockNoticeProps {
  /** What the last write clamped THIS line to, from the cart view's `changes`.
   *  Absent on a product page, where there is no basket to have clamped. */
  capped?: CartCap | null;
  /** Units on the shelf, or null when nothing tracks this variant — see
   *  `stockUrgency` for why the ceiling cannot stand in for the count. */
  remaining: number | null;
  /** What the basket holds, for the shelf the shopper has already taken all of. */
  qty: number;
  className?: string;
}

export function StockNotice({ capped, remaining, qty, className }: StockNoticeProps) {
  const clamp = capNotice(capped ?? null);
  if (clamp !== null) {
    return (
      <Caption
        text={clamp}
        /* A clamp against an empty shelf is a basket that will not check out; a
           clamp against twelve is the shop keeping its word about what it has. */
        strong={capped!.available <= 0}
        /* Announced: it is the consequence of the button the shopper just
           pressed, and the figure they typed is not the one on screen. */
        announced
        className={className}
      />
    );
  }

  const urgency = stockUrgency(remaining, qty);
  if (urgency === null) return null;

  /* NOT announced. The shelf count was already true when the page loaded, and a
     caption that interrupts a screen reader every time stock moves somewhere in
     the shop is the wrong urgency for a fact about the warehouse. */
  return <Caption text={urgency.text} strong={urgency.strong} className={className} />;
}

function Caption({
  text,
  strong,
  announced = false,
  className,
}: {
  text: string;
  strong: boolean;
  announced?: boolean;
  className?: string;
}) {
  return (
    <p
      role={announced ? "status" : undefined}
      className={`font-mono text-xs font-medium ${
        strong ? "text-destructive-strong" : "text-muted-foreground"
      } ${className ?? ""}`}
    >
      {text}
    </p>
  );
}
