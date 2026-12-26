import { Check } from "lucide-react";
import { cn } from "@plaspool/ui";
import type { PrintStage } from "./prints-api";

const STEPS = ["Sent", "Priced", "Paid", "Printing", "Ready", "Shipped"] as const;

const DONE: Partial<Record<PrintStage, number>> = {
  submitted: 1,
  quoted: 2,
  paid: 3,
  printing: 4,
  done: 5,
  shipped: 6,
  delivered: 6,
};

export function PrintSteps({ stage }: { stage: PrintStage }) {
  const done = DONE[stage];
  if (!done) return null;
  return (
    <ol className="mt-6 grid grid-cols-6 gap-1" aria-label="Progress">
      {STEPS.map((step, i) => {
        const reached = i < done;
        return (
          <li key={step} aria-current={i === done - 1 ? "step" : undefined}>
            <span className={cn("block h-1", reached ? "bg-foreground" : "bg-brand-line")} />
            <span
              className={cn(
                "mt-2 flex items-center gap-1 text-[0.6875rem] sm:text-sm",
                reached ? "font-medium text-foreground" : "text-muted-foreground",
              )}
            >
              {reached && <Check aria-hidden="true" className="hidden h-3.5 w-3.5 sm:block" />}
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
