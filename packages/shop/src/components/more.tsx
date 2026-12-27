import * as React from "react";
import { ChevronDown, CircleHelp } from "lucide-react";
import { cn } from "@plaspool/ui";

/** Help that stays folded away until somebody asks for it. */
export function More({
  label,
  children,
  className,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <details className={cn("group text-[13px]", className)}>
      <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded-full bg-brand-soft/70 px-3 font-medium text-brand transition-colors hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
        <CircleHelp aria-hidden="true" className="h-4 w-4" />
        {label}
        <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-2 leading-5 text-muted-foreground">{children}</div>
    </details>
  );
}
