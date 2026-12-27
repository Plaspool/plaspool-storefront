"use client";

import * as React from "react";
import { ChevronDown, Loader2, Minus, Plus, Undo2 } from "lucide-react";
import { cn } from "@plaspool/ui";
import type { AddOnOffer } from "../data/cart-api";
import type { AddOnChoice } from "./add-on-offer-card";
import { INCLUDED, REMOVED, addOnAmountLabel, addOnImageSrc, potentialSavingOf, savingAmountLabel } from "./add-ons";
import type { AddOnRow } from "./add-ons";
import { PackageArt } from "./package-art";
import { ROW_BUTTON, SummaryRow } from "./summary-row";

export interface AddOnReviewControlProps {
  offer: AddOnOffer;
  disabled?: boolean;
  onChange: (choice: AddOnChoice) => void;
}

/** An `opt_out` is on the order until it is declined. An `ask` is on it only once accepted. */
const isOnOrder = (offer: AddOnOffer) =>
  offer.mode === "opt_out" ? offer.choice !== "declined" : offer.choice === "accepted";

/** Changes one answer from the last screen before paying. Off while a reprice is in flight. */
export function AddOnReviewControl({ offer, disabled = false, onChange }: AddOnReviewControlProps) {
  const on = isOnOrder(offer);
  const text = on ? "Remove" : offer.mode === "opt_out" ? "Put back" : "Add";
  const Icon = disabled ? Loader2 : on ? Minus : offer.mode === "opt_out" ? Undo2 : Plus;
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={`${offer.title}: ${text}`}
      onClick={() => onChange(on ? "declined" : "accepted")}
      className={ROW_BUTTON}
    >
      <Icon aria-hidden="true" className={cn("h-3.5 w-3.5", disabled && "animate-spin")} />
      {text}
    </button>
  );
}

function AddOnCard({
  offer,
  value,
  disabled,
  onChange,
}: AddOnReviewControlProps & { value: string }) {
  const [open, setOpen] = React.useState(false);
  const about = React.useId();
  const on = isOnOrder(offer);
  const src = addOnImageSrc(offer.imageUrl);
  const saving = offer.mode === "opt_out" ? potentialSavingOf(offer) : 0;
  const shown =
    saving > 0 ? `${on ? "Save" : "You save"} ${savingAmountLabel(saving)}${on ? " without it" : ""}` : value;

  const title = (
    <>
      <span className="break-words">{offer.title}</span>
      {offer.description && (
        <ChevronDown
          aria-hidden="true"
          className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      )}
    </>
  );
  return (
    <div className="rounded-xl bg-background p-3">
      <div className="flex items-center gap-3">
        <span className={cn("shrink-0 transition duration-300", !on && "opacity-50 grayscale")}>
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" width={56} height={56} className="h-14 w-14 rounded-lg object-cover" />
          ) : (
            <PackageArt className="h-14 w-14" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          {offer.description ? (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={about}
              onClick={() => setOpen((was) => !was)}
              className="relative flex max-w-full items-center gap-1 rounded text-left text-sm font-medium text-foreground after:absolute after:-inset-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              {title}
            </button>
          ) : (
            <p className="flex items-center text-sm font-medium text-foreground">{title}</p>
          )}
          <p className={cn("mt-0.5 text-xs", saving > 0 ? "text-bulk" : "text-muted-foreground")}>{shown}</p>
        </div>
        <AddOnReviewControl offer={offer} disabled={disabled} onChange={onChange} />
      </div>
      {open && (
        <p id={about} className="mt-3 text-[13px] leading-5 text-muted-foreground">
          {offer.description}
        </p>
      )}
    </div>
  );
}

/** The add-on lines of the total. The words and amounts are what the API froze, and an
 *  add-on the shopper can still change is drawn as a card with its own button. */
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
  const card = (offer: AddOnOffer, value: string) => (
    <AddOnCard
      key={offer.id}
      offer={offer}
      value={value}
      disabled={disabled}
      onChange={(choice) => onChange?.(offer, choice)}
    />
  );
  const absent = offers.filter((offer) => !rows.some((row) => row.key === offer.id));
  return (
    <>
      {rows.map((row) => {
        const offer = onChange && offers.find((o) => o.id === row.key);
        return offer ? (
          card(offer, row.value)
        ) : (
          <SummaryRow key={row.key} label={row.label} value={row.value} saving={row.saving} />
        );
      })}
      {absent.map((offer) =>
        card(
          offer,
          offer.mode === "ask" ? addOnAmountLabel(offer.amount) : isOnOrder(offer) ? INCLUDED : REMOVED,
        ),
      )}
    </>
  );
}
