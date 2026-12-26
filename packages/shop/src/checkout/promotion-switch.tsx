"use client";

import * as React from "react";
import { Loader2, Tag } from "lucide-react";
import { cn } from "@plaspool/ui";

import type { PromotionOffer } from "../data/checkout-api";
import { promotionSavingLabel } from "./promotions";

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
    <div className="border-2 border-foreground px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2">
          <Tag aria-hidden="true" className="h-4 w-4 shrink-0 text-brand" />
          {applied ? (
            <span className="min-w-0 truncate text-sm text-foreground">
              Code <span className="font-mono font-semibold">{applied.code}</span>
              {" · "}
              <span className="font-medium">Auto applied</span>
            </span>
          ) : (
            <span className="min-w-0 truncate text-sm text-foreground">
              No discount applied
            </span>
          )}
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((was) => !was)}
          aria-expanded={open}
          aria-controls={`${group}-list`}
          className="flex shrink-0 items-center gap-1.5 self-start text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50"
        >
          {disabled && <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />}
          {disabled ? "Working…" : open ? "Close" : applied ? "Switch" : "Choose one"}
        </button>
      </div>

      {/* The rule's own wording, verbatim, so the line matches the totals row above
          it rather than paraphrasing it into a disagreement. */}
      {applied ? (
        <p className="mt-1 break-words text-xs text-muted-foreground">{applied.label}</p>
      ) : (
        <p className="mt-1 text-xs text-muted-foreground">
          You turned the offers off. Nothing was taken off this order.
        </p>
      )}

      {open && (
        <fieldset
          id={`${group}-list`}
          disabled={disabled}
          className="mt-3 border-0 p-0"
        >
          <legend className="mb-2 text-xs font-medium text-foreground">
            Apply which one?
          </legend>
          <div className="flex flex-col gap-2">
            {offers.map((offer) => (
              <Row
                key={offer.id}
                group={group}
                value={offer.id}
                chosen={applied?.id === offer.id}
                title={offer.label}
                detail={`${offer.code} · ${promotionSavingLabel(offer.savingMinor)}`}
                onChoose={() => onChoose(offer.id)}
              />
            ))}
            <Row
              group={group}
              value={`${group}-none`}
              chosen={applied === null}
              title="No discount"
              detail="Pay the full price — you can put one back."
              onChoose={() => onChoose(null)}
            />
          </div>
        </fieldset>
      )}
    </div>
  );
}

/** One radio row — the saved-address picker's idiom, in a smaller size because
 *  these sit inside the box that holds the total rather than on a step of their own. */
function Row({
  group,
  value,
  chosen,
  title,
  detail,
  onChoose,
}: {
  group: string;
  value: string;
  chosen: boolean;
  title: string;
  detail: string;
  onChoose: () => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 border px-3 py-2 transition-colors",
        chosen
          ? "border-foreground bg-brand-soft/40"
          : "border-brand-line hover:border-foreground",
      )}
    >
      <input
        type="radio"
        name={group}
        value={value}
        checked={chosen}
        onChange={onChoose}
        className="mt-0.5 accent-brand"
      />
      <span className="min-w-0">
        <span className="block break-words text-sm font-medium text-foreground">
          {title}
        </span>
        <span className="block break-words text-xs tabular-nums text-muted-foreground">
          {detail}
        </span>
      </span>
    </label>
  );
}
