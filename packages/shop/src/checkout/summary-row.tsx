import * as React from "react";
import { cn } from "@plaspool/ui";

/** Small on the page, 44px to a thumb. */
export const ROW_ACTION =
  "relative text-xs text-muted-foreground underline underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-3.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50";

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
