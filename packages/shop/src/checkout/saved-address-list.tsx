"use client";

import { MapPin, Plus } from "lucide-react";
import { cn } from "@plaspool/ui";
import type { Address } from "../data/checkout-api";
import { BLANK_ADDRESS, NEW_ADDRESS, keyOfSaved } from "./saved-address";

const CARD =
  "relative flex items-center gap-3 rounded-lg px-4 py-3 ring-1 transition-colors focus-within:ring-2 focus-within:ring-foreground focus-within:ring-offset-2";

export function SavedAddressList({
  addresses,
  chosen,
  current,
  editing,
  onChoose,
  onEdit,
  onShowAll,
}: {
  addresses: Address[];
  chosen: string;
  /** What will be submitted, so an edited address reads as edited. */
  current: Address;
  editing: boolean;
  onChoose: (key: string, address: Address) => void;
  onEdit: () => void;
  onShowAll?: () => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold text-foreground">Deliver to</legend>
      {addresses.map((saved, i) => {
        const key = keyOfSaved(i);
        const active = chosen === key;
        const shown = active ? current : saved;
        return (
          <div
            key={key}
            className={cn(CARD, active ? "bg-brand-soft/60 ring-brand" : "bg-brand-soft/25 ring-transparent hover:bg-brand-soft/50")}
          >
            <MapPin aria-hidden="true" className={cn("h-4 w-4 shrink-0", active ? "text-foreground" : "text-muted-foreground")} />
            <label className="min-w-0 flex-1 cursor-pointer text-sm after:absolute after:inset-0">
              <input
                type="radio"
                name="saved-address"
                className="sr-only"
                checked={active}
                onChange={() => onChoose(key, saved)}
              />
              <span className="block truncate font-medium text-foreground">
                {[shown.line1, shown.line2].filter(Boolean).join(", ")}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {[shown.city, shown.region, shown.postalCode].filter(Boolean).join(", ")}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {[shown.name, shown.phone].filter(Boolean).join(" · ")}
              </span>
            </label>
            {active && !editing && (
              <button
                type="button"
                onClick={onEdit}
                className="relative z-10 min-h-11 shrink-0 px-2 text-sm font-medium text-foreground underline underline-offset-4"
              >
                Edit
              </button>
            )}
          </div>
        );
      })}

      {onShowAll && (
        <button
          type="button"
          onClick={onShowAll}
          className="min-h-11 self-start text-sm font-medium text-foreground underline underline-offset-4"
        >
          Show all addresses
        </button>
      )}

      <label
        className={cn(
          CARD,
          "cursor-pointer text-sm font-medium text-foreground",
          chosen === NEW_ADDRESS ? "bg-brand-soft/60 ring-brand" : "bg-brand-soft/25 ring-transparent hover:bg-brand-soft/50",
        )}
      >
        <input
          type="radio"
          name="saved-address"
          className="sr-only"
          checked={chosen === NEW_ADDRESS}
          onChange={() => onChoose(NEW_ADDRESS, BLANK_ADDRESS)}
        />
        <Plus aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
        Somewhere else
      </label>
    </fieldset>
  );
}
