import { CreditCard, PackageCheck, Truck } from "lucide-react";
import { cn } from "@plaspool/ui";

import { DELIVERY, PAYMENT_METHODS } from "../data/config";
import { getRewardsProgram, pointsLabel, unitLabel } from "../data/marketing";

/**
 * Delivery timelines, returns, and the payment methods the store takes —
 * stated on the product page rather than discovered at a checkout.
 *
 * None of the three references does this well for this market. Bambu's top bar
 * exists because region uncertainty loses sales; the Nigerian equivalent is
 * delivery and payment uncertainty, and both are answerable here for free.
 *
 * Payment methods are named, not shown as card-brand logos: "Bank transfer"
 * and "USSD" have no logo, and a row of Visa and Mastercard marks would imply
 * they are the only two ways to pay.
 *
 * THE RETURNS COLUMN NAMES THE SPOOL RETURNS PROGRAMME, not a free-delivery
 * threshold — there is no such threshold. The figures come from
 * `getRewardsProgram()`, the rule every surface that mentions the programme
 * follows (see `RewardsBand`'s note), and the whole column is omitted when no
 * programme is configured or it is paused, so pausing from the admin takes the
 * window promise away with the award line rather than leaving it behind.
 */

export interface OrderInfoProps {
  className?: string;
}

export async function OrderInfo({ className }: OrderInfoProps) {
  const program = await getRewardsProgram();
  const perReturn = program ? program.minUnitsPerReturn * program.pointsPerUnit : 0;

  return (
    <section
      aria-labelledby="order-info-heading"
      className={cn("border-t border-brand-line pt-10", className)}
    >
      <h2 id="order-info-heading" className="text-lg font-semibold text-foreground">
        {program ? "Delivery, returns and payment" : "Delivery and payment"}
      </h2>

      <div className={cn("mt-6 grid gap-8 sm:grid-cols-2", program && "lg:grid-cols-3")}>
        <div className="flex flex-col gap-2">
          <Truck aria-hidden="true" className="h-5 w-5 text-brand" />
          <h3 className="text-sm font-semibold text-foreground">Delivery</h3>
          <ul className="flex flex-col gap-1.5 text-sm leading-6 text-muted-foreground">
            <li>{DELIVERY.abuja}</li>
            <li>{DELIVERY.nationwide}</li>
          </ul>
        </div>

        {program && (
          <div className="flex flex-col gap-2">
            <PackageCheck aria-hidden="true" className="h-5 w-5 text-brand" />
            <h3 className="text-sm font-semibold text-foreground">Returns</h3>
            <p className="text-sm leading-6 text-muted-foreground">{DELIVERY.returns}</p>
            <p className="text-sm leading-6 text-muted-foreground">
              {"Return "}
              <span className="font-mono font-bold tabular-nums text-foreground">
                {program.minUnitsPerReturn}
              </span>
              {` ${unitLabel(program.minUnitsPerReturn, program)}, earn `}
              <span className="font-mono font-bold tabular-nums text-foreground">
                {perReturn}
              </span>
              {` ${pointsLabel(perReturn, program)}.`}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <CreditCard aria-hidden="true" className="h-5 w-5 text-brand" />
          <h3 className="text-sm font-semibold text-foreground">Payment</h3>
          <ul className="flex flex-col gap-1.5 text-sm leading-6 text-muted-foreground">
            {PAYMENT_METHODS.map((method) => (
              <li key={method}>{method}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
