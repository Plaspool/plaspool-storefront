"use client";

import type { AddOnOffer } from "../data/cart-api";
import type { AddOnChoice } from "./add-on-offer-card";
import { INCLUDED, REMOVED, addOnAmountLabel, potentialSavingOf, savingAmountLabel } from "./add-ons";
import type { AddOnRow } from "./add-ons";
import { ROW_ACTION, SummaryRow } from "./summary-row";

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
  const saving = offer.mode === "opt_out" ? potentialSavingOf(offer) : 0;
  const text = on
    ? saving > 0
      ? `Remove, save ${savingAmountLabel(saving)}`
      : "Remove"
    : offer.mode === "opt_out"
      ? "Put it back"
      : "Add it";
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={`${offer.title}: ${text}`}
      onClick={() => onChange(on ? "declined" : "accepted")}
      className={ROW_ACTION}
    >
      {text}
    </button>
  );
}

/** The add-on lines of the total. The words and amounts are what the API froze, and an
 *  add-on the shopper can still change carries its control on its own line. */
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
  const control = (offer: AddOnOffer | undefined) =>
    offer && onChange ? (
      <AddOnReviewControl offer={offer} disabled={disabled} onChange={(choice) => onChange(offer, choice)} />
    ) : undefined;
  const absent = offers.filter((offer) => !rows.some((row) => row.key === offer.id));
  return (
    <>
      {rows.map((row) => (
        <SummaryRow
          key={row.key}
          label={row.label}
          value={row.value}
          saving={row.saving}
          under={control(offers.find((offer) => offer.id === row.key))}
        />
      ))}
      {absent.map((offer) => (
        <SummaryRow
          key={offer.id}
          label={offer.title}
          value={offer.mode === "ask" ? addOnAmountLabel(offer.amount) : isOnOrder(offer) ? INCLUDED : REMOVED}
          under={control(offer)}
        />
      ))}
    </>
  );
}
