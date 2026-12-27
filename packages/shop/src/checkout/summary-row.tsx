import * as React from "react";
import { cn } from "@plaspool/ui";

/** A small button that looks like one. 44px to a thumb. */
export const ROW_BUTTON =
  "relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-brand/25 bg-background px-3.5 text-[13px] font-medium text-brand transition hover:border-brand hover:bg-brand-soft/60 active:scale-95 after:absolute after:-inset-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60";

/** One line of the total, with whatever explains or changes it underneath. */
export function SummaryRow({
  label,
  value,
  under,
  saving = false,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  under?: React.ReactNode;
  saving?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 text-[13px] leading-5">
      <div className="min-w-0">
        <p className="break-words text-muted-foreground">{label}</p>
        {under && <div className="mt-1 text-xs text-muted-foreground">{under}</div>}
      </div>
      <span className={cn("shrink-0 font-mono tabular-nums", saving ? "text-bulk" : "text-foreground")}>{value}</span>
    </div>
  );
}

/** The discount controls, kept together and away from the money. */
export function DiscountPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="divide-y divide-brand-line/70 rounded-2xl border border-brand-line bg-background px-4 [&>*]:py-4">
      {children}
    </div>
  );
}
