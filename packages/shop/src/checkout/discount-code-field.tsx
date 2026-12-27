"use client";

import * as React from "react";
import { Check, Loader2, Plus, TicketPercent, X } from "lucide-react";

import { Button, Input } from "@plaspool/ui";
import { ROW_BUTTON } from "./summary-row";

/**
 * The discount code: on the review step, beside the total it moves.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * IT IS A FORM OF ITS OWN, AND THAT IS NOT AN ACCIDENT.
 *
 * A bare input with an Apply button inside a page that also has a Pay button
 * is a trap: pressing Enter in the field submits whatever form encloses it,
 * and if that is the checkout, the shopper pays instead of applying their
 * code. Its own `<form>` with its own submit means Enter does the only thing
 * Enter could sensibly mean here.
 *
 * ═══ COLLAPSED UNTIL ASKED FOR ═══
 * Most orders have no code, and an empty field labelled "Discount code" on the
 * payment screen is a small invitation to go and look for one — which means
 * leaving the checkout. It opens on a click, and stays open once a code is on.
 * ═══════════════════════════════════════════════════════════════════════════
 */

export interface DiscountCodeFieldProps {
  /** The code currently applied, or null. */
  applied: string | null;
  disabled?: boolean;
  onApply: (code: string) => void | Promise<void>;
  onRemove: () => void | Promise<void>;
}

export function DiscountCodeField({
  applied,
  disabled = false,
  onApply,
  onRemove,
}: DiscountCodeFieldProps) {
  const [open, setOpen] = React.useState(false);
  const [code, setCode] = React.useState("");

  if (applied) {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-background p-3 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bulk/10 text-bulk">
          <Check aria-hidden="true" className="h-5 w-5" />
        </span>
        {/* The amount is not repeated here. It is already a line in the total. */}
        <div className="min-w-0 flex-1">
          <p className="break-all font-mono text-sm font-semibold uppercase text-foreground">{applied}</p>
          <p className="mt-0.5 text-xs text-bulk">Code added</p>
        </div>
        <button
          type="button"
          disabled={disabled}
          aria-label="Remove the discount code"
          onClick={() => void onRemove()}
          className={ROW_BUTTON}
        >
          <X aria-hidden="true" className="h-3.5 w-3.5" />
          Remove
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex w-full items-center gap-3 rounded-xl border border-dashed border-brand/40 bg-background p-3 text-left transition hover:border-brand hover:bg-brand-soft/50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-transform duration-300 group-hover:-rotate-12">
          <TicketPercent aria-hidden="true" className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1 text-sm font-medium text-foreground">Have a discount code?</span>
        <Plus aria-hidden="true" className="h-5 w-5 shrink-0 text-brand transition-transform duration-300 group-hover:rotate-90" />
      </button>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = code.trim();
        if (!trimmed) return;
        void onApply(trimmed);
      }}
      className="flex gap-2"
    >
      <Input
        autoFocus
        aria-label="Discount code"
        value={code}
        disabled={disabled}
        onChange={(event) => setCode(event.target.value)}
        /* Uppercased on screen, not in state: the server decides what matches. */
        className="h-11 min-w-0 flex-1 uppercase focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand placeholder:normal-case placeholder:text-sm"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="Enter your code"
      />
      <Button type="submit" tone="default" disabled={disabled || !code.trim()} className="h-11 shrink-0">
        {disabled ? <Loader2 aria-label="Applying" className="h-4 w-4 animate-spin" /> : "Apply"}
      </Button>
    </form>
  );
}
