import { cn } from "@plaspool/ui";

import type { BulkTier } from "../data/types";
import { percentFromBps, tierFor } from "../data/bulk";
import { savingsFor, unitPriceFor } from "../data/money";
import { formatMinor } from "../data/format-money";
import type { CurrencyCode } from "../data/currency-config";
import { Link } from "./link";

/**
 * The quantity ladder as a row of choice cards rather than a datasheet.
 *
 * ═══ WHY CARDS REPLACED `BulkTierTable` ON THE PRODUCT PAGE ═══
 * The table quoted the rungs; it did not offer them. A shopper who read
 * "5+ · −10%" still had to go and punch 5 into the stepper by hand, so the
 * ladder was something to admire rather than something to act on. Each card IS
 * the action — it sets the buy box to that rung.
 *
 * Radio semantics, not checkboxes: the rungs are mutually exclusive by
 * arithmetic (`tierFor` returns one rung), and a shopper who picks the 5-pack
 * has also reached the 3-pack, so two selected cards would be a lie.
 *
 * ═══ THREE MODES, ONE VISUAL ═══
 * 1. BUY BOX — `onQuantityChange` given, so the cards drive the stepper.
 * 2. MERCHANDISING — `href` given instead, so each card is a link. Used on the
 *    marketing landing, where there is no cart to write to and the only
 *    sensible next step is the shop.
 * 3. `tone="invert"` — the brand-painted bands, which need their own ink
 *    because `text-muted-foreground` on `bg-brand` does not clear contrast.
 *
 * Every class below is written out in full per tone rather than assembled at
 * runtime: Tailwind finds utilities by scanning source text, so a concatenated
 * class name produces no CSS and fails silently in the browser.
 */

const TONES = {
  light: {
    ring: "focus-visible:ring-brand",
    heading: "text-foreground",
    note: "text-muted-foreground",
    card: "border-brand-line bg-background hover:border-foreground",
    cardActive: "border-brand bg-brand-soft",
    title: "text-foreground",
    off: "text-brand",
    price: "text-foreground",
    unit: "text-muted-foreground",
    dot: "border-brand-line",
    dotActive: "border-brand",
    pip: "bg-brand",
  },
  invert: {
    ring: "focus-visible:ring-brand-ink",
    heading: "text-brand-ink",
    note: "text-brand-ink/70",
    card: "border-brand-ink/25 bg-brand-ink/5 hover:border-brand-ink/60",
    cardActive: "border-brand-ink bg-brand-ink/10",
    title: "text-brand-ink",
    off: "text-brand-ink",
    price: "text-brand-ink",
    unit: "text-brand-ink/70",
    dot: "border-brand-ink/50",
    dotActive: "border-brand-ink",
    pip: "bg-brand-ink",
  },
} as const;

export interface BulkTierCardsProps {
  tiers: BulkTier[];
  /** MINOR UNITS, in `currency` — same contract as the price the box headlines. */
  basePrice: number;
  currency: CurrencyCode;
  /** The quantity in the buy box. Marks the rung it has reached. */
  quantity?: number;
  /** Passing this makes the cards SELECTABLE; omit it and they are inert. */
  onQuantityChange?: (n: number) => void;
  /** Passing this makes the cards LINKS. Ignored when `onQuantityChange` is set. */
  href?: string;
  heading?: string | null;
  tone?: keyof typeof TONES;
  className?: string;
}

export function BulkTierCards({
  tiers,
  basePrice,
  currency,
  quantity,
  onQuantityChange,
  href,
  heading = "Bundle & Save More",
  tone = "light",
  className,
}: BulkTierCardsProps) {
  if (tiers.length === 0) return null;

  const t = TONES[tone];
  const selectable = typeof onQuantityChange === "function";
  const reached = quantity === undefined ? null : tierFor(tiers, quantity);
  const savings = quantity === undefined ? 0 : savingsFor(basePrice, tiers, quantity);

  const shell = (active: boolean) =>
    cn(
      "flex items-start gap-3 rounded-xl border p-3 text-left transition-colors motion-reduce:transition-none",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
      t.ring,
      active ? t.cardActive : t.card,
    );

  const body = (tier: BulkTier, active: boolean) => (
    <>
      {selectable && (
        <span
          aria-hidden="true"
          className={cn(
            "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border-2",
            active ? t.dotActive : t.dot,
          )}
        >
          {active && <span className={cn("h-2 w-2 rounded-full", t.pip)} />}
        </span>
      )}
      <span className="min-w-0">
        <span className={cn("block text-sm font-semibold", t.title)}>
          {tier.minQty}-Pack
          {active && selectable && <span className="sr-only"> — selected</span>}
        </span>
        <span className={cn("mt-0.5 block font-mono text-xs tabular-nums", t.off)}>
          {/* U+2212, not a hyphen: it is a minus sign. */}
          −{percentFromBps(tier.percentBps)}% off
        </span>
        <span
          className={cn("mt-1 block font-mono text-sm font-bold tabular-nums", t.price)}
        >
          {formatMinor(unitPriceFor(basePrice, tiers, tier.minQty), currency)}
          <span className={cn("ml-1 font-mono text-xs font-normal", t.unit)}>each</span>
        </span>
      </span>
    </>
  );

  return (
    <div className={className}>
      {heading && <p className={cn("text-sm font-semibold", t.heading)}>{heading}</p>}

      <div
        role={selectable ? "radiogroup" : undefined}
        aria-label={heading ?? "Bundle & Save More"}
        className="mt-2 grid gap-3 sm:grid-cols-3"
      >
        {tiers.map((tier) => {
          const active = reached?.minQty === tier.minQty;
          if (selectable) {
            return (
              <button
                key={tier.minQty}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onQuantityChange?.(tier.minQty)}
                className={shell(active)}
              >
                {body(tier, active)}
              </button>
            );
          }
          if (href) {
            return (
              <Link key={tier.minQty} href={href} className={cn(shell(false), "block")}>
                {body(tier, false)}
              </Link>
            );
          }
          return (
            <div key={tier.minQty} className={shell(active)}>
              {body(tier, active)}
            </div>
          );
        })}
      </div>

      {savings > 0 && (
        <p className={cn("mt-3 text-sm", t.note)}>
          You save{" "}
          <span className={cn("font-mono font-bold tabular-nums", t.price)}>
            {formatMinor(savings, currency)}
          </span>
        </p>
      )}
    </div>
  );
}
