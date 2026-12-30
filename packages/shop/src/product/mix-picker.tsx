"use client";

import { LoaderCircle, ShoppingCart } from "lucide-react";
import { Button, cn } from "@plaspool/ui";

import { QuantityStepper } from "../components/quantity-stepper";
import { stockUrgency } from "../cart/stock";
import { totalOf, type MixRow, type Picks } from "./mix";

export interface Mix {
  /** `null` while buying a single colour. */
  picks: Picks | null;
  rows: MixRow[];
  pending: boolean;
  onMode: (mixing: boolean) => void;
  onPick: (colourId: string, qty: number) => void;
  onFill: (target: number) => void;
  onAdd: () => void;
}

export function MixToggle({ mix }: { mix: Mix }) {
  const mixing = mix.picks !== null;
  return (
    <div role="group" aria-label="How to choose colours" className="grid grid-cols-2 rounded-lg bg-brand-soft p-1">
      {[
        { label: "One colour", on: !mixing, next: false },
        { label: "Mix colours", on: mixing, next: true },
      ].map((option) => (
        <button
          key={option.label}
          type="button"
          aria-pressed={option.on}
          onClick={() => !option.on && mix.onMode(option.next)}
          className={cn(
            "h-10 rounded-md text-sm font-semibold transition-colors motion-reduce:transition-none",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
            option.on ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function MixPicker({ mix }: { mix: Mix }) {
  const picks = mix.picks ?? {};
  return (
    <ul className="divide-y divide-brand-line border-y border-brand-line">
      {mix.rows.map((row) => {
        const qty = picks[row.id] ?? 0;
        const stock = stockUrgency(row.max >= 99 ? null : row.max, qty);
        return (
          <li key={row.id} className="flex items-center gap-3 py-2">
            <span
              aria-hidden="true"
              className="h-7 w-7 shrink-0 rounded-full ring-1 ring-brand-line"
              style={{ backgroundColor: row.hex }}
            />
            <span className="min-w-0 flex-1">
              <span className={cn("block truncate text-sm text-foreground", qty > 0 && "font-semibold")}>
                {row.name}
              </span>
              {stock && <span className="block text-xs text-muted-foreground">{stock.text}</span>}
            </span>
            <QuantityStepper
              value={qty}
              min={0}
              max={row.max}
              onChange={(n) => mix.onPick(row.id, n)}
              label={row.name}
            />
          </li>
        );
      })}
    </ul>
  );
}

export function MixAddButton({ mix }: { mix: Mix }) {
  const total = totalOf(mix.picks ?? {});
  return (
    <Button
      type="button"
      surface="neo"
      disabled={total === 0 || mix.pending}
      aria-busy={mix.pending}
      onClick={mix.onAdd}
      className="h-12 w-full px-5 text-base sm:w-auto"
    >
      {mix.pending ? (
        <LoaderCircle aria-hidden="true" className="mr-2 h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" />
      ) : (
        <ShoppingCart aria-hidden="true" className="mr-2 h-4 w-4 shrink-0" />
      )}
      {total === 0 ? "Pick your colours" : `Add ${total} to cart`}
    </Button>
  );
}
