"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";

import { Button, Input } from "@plaspool/ui";
import { ROW_ACTION } from "./summary-row";

/**
 * "Add a discount code": on the review step, beside the total it moves.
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
      <div className="flex items-center justify-between gap-4 text-[13px]">
        {/* The amount is not repeated here. It is already a line in the total. */}
        <span className="min-w-0 break-all text-muted-foreground">
          Code <span className="font-mono font-medium text-foreground">{applied}</span>
        </span>
        <button type="button" disabled={disabled} onClick={() => void onRemove()} className={ROW_ACTION}>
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
        className={`${ROW_ACTION} self-start text-left text-[13px]`}
      >
        Add a discount code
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
