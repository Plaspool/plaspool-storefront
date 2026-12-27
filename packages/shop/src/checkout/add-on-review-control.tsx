"use client";

import * as React from "react";
import { Loader2, Plus, Undo2 } from "lucide-react";
import { cn } from "@plaspool/ui";
import type { AddOnOffer } from "../data/cart-api";
import type { AddOnChoice } from "./add-on-offer-card";
import { addOnAmountLabel, addOnImageSrc, includedMoneyLabel } from "./add-ons";
import type { AddOnRow } from "./add-ons";
import { PackageArt } from "./package-art";
import { SummaryRow } from "./summary-row";

export interface AddOnReviewControlProps {
  offer: AddOnOffer;
  disabled?: boolean;
  onChange: (choice: AddOnChoice) => void;
}

/** An `opt_out` is on the order until it is declined. An `ask` is on it only once accepted. */
const isOnOrder = (offer: AddOnOffer) =>
  offer.mode === "include" ||
  (offer.mode === "opt_out" ? offer.choice !== "declined" : offer.choice === "accepted");

const LINK =
  "relative inline-flex items-center gap-1 rounded text-xs text-muted-foreground underline decoration-brand-line underline-offset-4 transition-colors hover:text-brand after:absolute after:-inset-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:pointer-events-none disabled:opacity-60";

/** Changes one answer from the last screen before paying. Off while a reprice is in flight. */
export function AddOnReviewControl({ offer, disabled = false, onChange }: AddOnReviewControlProps) {
  const on = isOnOrder(offer);
  const text = on ? "Remove" : offer.mode === "opt_out" ? "Put back" : "Add";
  const Icon = disabled ? Loader2 : on ? null : offer.mode === "opt_out" ? Undo2 : Plus;
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={`${offer.title}: ${text}`}
      onClick={() => onChange(on ? "declined" : "accepted")}
      className={LINK}
    >
      {Icon && <Icon aria-hidden="true" className={cn("h-3 w-3", disabled && "animate-spin")} />}
      {on ? text : `${text} ${offer.title}`}
      {!on && offer.mode === "ask" && ` (${addOnAmountLabel(offer.amount)})`}
    </button>
  );
}

/** The add-on lines of the total: a small picture, what it is, and its money in the money column. */
export function AddOnTotalRows({
  rows,
  offers = [],
  disabled,
  onChange,
}: {
  rows: AddOnRow[];
  offers?: AddOnOffer[];
  disabled?: boolean;
  onChange?: (offer: AddOnOffer, choice: AddOnChoice) => void;
}) {
  return (
    <>
      {rows.map((row) => {
        const offer = offers.find((o) => o.id === row.key);
        if (!offer || !isOnOrder(offer)) {
          return <SummaryRow key={row.key} label={row.label} value={row.value} saving={row.saving} />;
        }
        const src = addOnImageSrc(offer.imageUrl);
        return (
          <div key={row.key} className="flex items-center gap-3 text-[13px] leading-5">
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-lg object-cover" />
            ) : (
              <PackageArt className="h-10 w-10 shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <p className="break-words text-muted-foreground">{row.label}</p>
              {offer.mode === "include"
                ? offer.required && <p className="text-xs text-muted-foreground">{offer.requiredWhy ?? "Required"}</p>
                : onChange && (
                    <AddOnReviewControl
                      offer={offer}
                      disabled={disabled}
                      onChange={(choice) => onChange(offer, choice)}
                    />
                  )}
            </div>
            <span className="shrink-0 font-mono tabular-nums text-foreground">
              {offer.mode === "opt_out" ? includedMoneyLabel(offer) : row.value}
            </span>
          </div>
        );
      })}
    </>
  );
}

/** The quiet way back for anything left off the order. Sits outside the total. */
export function AddOnsLeftOff({
  offers,
  disabled,
  onChange,
}: {
  offers: AddOnOffer[];
  disabled?: boolean;
  onChange: (offer: AddOnOffer, choice: AddOnChoice) => void;
}) {
  const off = offers.filter((offer) => !isOnOrder(offer));
  if (off.length === 0) return null;
  return (
    <div className="-mt-3 flex flex-wrap justify-end gap-x-6 gap-y-3 px-1">
      {off.map((offer) => (
        <AddOnReviewControl
          key={offer.id}
          offer={offer}
          disabled={disabled}
          onChange={(choice) => onChange(offer, choice)}
        />
      ))}
    </div>
  );
}
