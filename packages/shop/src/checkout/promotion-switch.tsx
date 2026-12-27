"use client";

import * as React from "react";
import { BadgePercent, Check, CircleSlash2, Loader2 } from "lucide-react";
import { cn } from "@plaspool/ui";

import type { PromotionOffer } from "../data/checkout-api";
import { savingLabel } from "./add-ons";
import { ROW_BUTTON } from "./summary-row";

/**
 * The automatic discount, named — with a way to change it and no way to lose it.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * WHY THIS EXISTS BESIDE `discount-code-field.tsx` RATHER THAN INSIDE IT.
 * A typed code and a server-resolved one end up in the same slot on the bill, but
 * they arrive differently and the shopper's power over them is different. A code
 * they typed can be taken off — `Remove`, and the field reopens. An offer the shop
 * resolved from WHO THEY ARE cannot be "removed" into anything: it is their
 * entitlement, and the honest control is a choice between the ones they qualify for
 * rather than a cancellation that leaves them worse off than they were.
 *
 * ═══ THE CODE IS SHOWN BECAUSE THE TOTALS ROW DOES NOT SHOW IT ═══
 * The discount line above says "50% off Filament", the operator's rule wording.
 * Nothing on the screen ever said "PROMO-101", so a shopper who was emailed that
 * code and finds it working has no way to notice it IS working. This line is that
 * notice: the literal, and the words "Auto applied".
 *
 * NO AMOUNT IS REPEATED HERE. The saving is already a line in the totals panel in
 * the operator's own wording — the same rule `DiscountCodeField` states, and for
 * the same reason: two places holding one figure is the arrangement that eventually
 * disagrees with itself. The rows in the OPEN list do carry a figure, because those
 * are hypotheticals nothing else on the page prices.
 *
 * ═══ NOTHING IS DISABLED BECAUSE SOMETHING WAS APPLIED ═══
 * A single offer still gets the list, because refusing it is a real choice the
 * shopper is entitled to make — an offer can be worth less than a benefit they would
 * rather keep unspent. With one offer and no refusal this component would be a
 * caption, and a caption needs no file.
 *
 * NATIVE RADIOS, NOT A WIDGET. Same reason the saved-address picker two screens up
 * gives: the choice is one-of-N, the browser already knows how to say that to an
 * assistive technology, and a checkout must not gain a dependency for a control that
 * has to survive a hydration failure.
 * ═══════════════════════════════════════════════════════════════════════════
 */

export interface PromotionSwitchProps {
  /** Every automatic offer this cart qualifies for, best first. */
  offers: PromotionOffer[];
  /** The one the frozen total actually used, or null when it used none. */
  applied: PromotionOffer | null;
  disabled?: boolean;
  /** Which offer to apply, or `null` for "no discount". */
  onChoose: (promotionId: string | null) => void;
}

export function PromotionSwitch({
  offers,
  applied,
  disabled = false,
  onChoose,
}: PromotionSwitchProps) {
  const [open, setOpen] = React.useState(false);
  /* One name per instance, so two of these on a page could not steal each other's
     selection. Mirrors `DiscountCodeField`'s `useId`. */
  const group = React.useId();

  if (offers.length === 0) return null;

  return (
    <div>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors",
            applied ? "bg-bulk/10 text-bulk" : "bg-brand-soft text-brand",
          )}
        >
          <BadgePercent aria-hidden="true" className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-medium text-foreground">
            {applied ? applied.label : offers.length === 1 ? "1 discount for you" : `${offers.length} discounts for you`}
          </p>
          {applied && <p className="mt-0.5 text-xs text-bulk">Discount on</p>}
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((was) => !was)}
          aria-expanded={open}
          aria-controls={`${group}-list`}
          className={ROW_BUTTON}
        >
          {disabled && <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />}
          {disabled ? "Working…" : open ? "Done" : applied ? "Switch" : "Choose"}
        </button>
      </div>

      {open && (
        <fieldset
          id={`${group}-list`}
          disabled={disabled}
          className="mt-4 border-0 p-0 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1"
        >
          <legend className="sr-only">Pick a discount</legend>
          <div className="flex flex-col gap-2">
            {offers.map((offer) => (
              <Row
                key={offer.id}
                group={group}
                value={offer.id}
                chosen={applied?.id === offer.id}
                title={offer.label}
                money={savingLabel(offer.savingMinor)}
                onChoose={() => onChoose(offer.id)}
              />
            ))}
            <Row
              group={group}
              value={`${group}-none`}
              chosen={applied === null}
              title="No discount"
              onChoose={() => onChoose(null)}
            />
          </div>
        </fieldset>
      )}
    </div>
  );
}

function Row({
  group,
  value,
  chosen,
  title,
  money,
  onChoose,
}: {
  group: string;
  value: string;
  chosen: boolean;
  title: string;
  money?: string;
  onChoose: () => void;
}) {
  return (
    <label
      className={cn(
        "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-sm transition-colors",
        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand has-[:focus-visible]:ring-offset-2",
        chosen ? "border-brand bg-brand-soft/60" : "border-brand-line hover:border-brand/50",
      )}
    >
      <input type="radio" name={group} value={value} checked={chosen} onChange={onChoose} className="sr-only" />
      <span
        aria-hidden="true"
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
          chosen ? "border-brand bg-brand text-white" : "border-brand-line text-transparent",
        )}
      >
        {money || chosen ? <Check className="h-3 w-3" /> : <CircleSlash2 className="h-3 w-3 text-muted-foreground" />}
      </span>
      <span className="min-w-0 flex-1 break-words font-medium text-foreground">{title}</span>
      {money && <span className="shrink-0 font-mono text-[13px] tabular-nums text-bulk">{money}</span>}
    </label>
  );
}
