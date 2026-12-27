"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Button, Dialog, DialogContent, DialogTitle, Skeleton, cn } from "@plaspool/ui";
import { shopFetch } from "../data/http";
import { errorCopy } from "../checkout/checkout-error-copy";
import { DiscountCodeField } from "../checkout/discount-code-field";
import { etaLabel } from "../checkout/shipping-options";
import { PromotionSwitch } from "../checkout/promotion-switch";
import { appliedPromotionOf } from "../checkout/promotions";
import { DiscountPanel } from "../checkout/summary-row";
import { majorUnits, type ApiMoney } from "../data/cart-api";
import type { Address, CheckoutError } from "../data/checkout-api";
import { formatNaira } from "../data/money";
import { DeliveryAddress } from "./delivery-address";
import { linkUrl, printCheckout, type CheckoutChange, type PrintCheckout } from "./prints-api";

const money = (m: ApiMoney) => formatNaira(majorUnits(m));

/** Everything a priced print costs, and every choice that changes it, before paying. */
export function CheckoutBox({ link }: { link: string }) {
  const [view, setView] = React.useState<PrintCheckout | null>(null);
  const [error, setError] = React.useState<CheckoutError | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [paying, setPaying] = React.useState(false);
  const [moving, setMoving] = React.useState(false);
  const [address, setAddress] = React.useState<Address | null>(null);

  React.useEffect(() => {
    let live = true;
    void printCheckout(link).then((result) => {
      if (!live) return;
      if (result.ok) setView(result.data);
      else setError(result.error);
    });
    return () => {
      live = false;
    };
  }, [link]);

  async function change(next: CheckoutChange): Promise<boolean> {
    setBusy(true);
    setError(null);
    const result = await printCheckout(link, next);
    if (result.ok) setView(result.data);
    else setError(result.error);
    setBusy(false);
    return result.ok;
  }

  async function pay() {
    setPaying(true);
    setError(null);
    try {
      const res = await shopFetch(`${linkUrl(link)}/pay`, { method: "POST" });
      if (!res.ok) throw new Error("refused");
      window.location.assign(((await res.json()) as { url: string }).url);
    } catch {
      setPaying(false);
      setError({ code: "network" });
    }
  }

  const wrong = error && errorCopy(error, "simple");
  const alert = wrong && (
    <p role="alert" className="text-sm text-destructive-strong">
      <span className="font-semibold">{wrong.title}.</span> {wrong.body}
    </p>
  );

  if (!view) return <div className="mt-6">{alert || <Skeleton className="h-64 w-full" />}</div>;

  const { totals, options, chosenId, promotions } = view;
  const applied = totals ? appliedPromotionOf(promotions, totals.discount) : null;
  const typed = totals?.discount && !applied ? totals.discount.code : null;

  return (
    <div className="mt-6 flex flex-col gap-5 rounded-xl bg-brand-soft/40 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">Deliver to</p>
          <p className="break-words text-sm text-muted-foreground">{view.deliverTo}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setMoving(true);
          }}
          className="min-h-11 shrink-0 px-2 text-sm font-medium text-foreground underline underline-offset-4"
        >
          Change
        </button>
      </div>

      {options.length === 0 ? (
        <p role="alert" className="text-sm font-medium text-destructive-strong">
          We can&apos;t deliver to this address. Change it to continue.
        </p>
      ) : (
        <fieldset disabled={busy} className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold text-foreground">Delivery</legend>
          {options.map((o) => (
            <label
              key={o.id}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-sm",
                o.id === chosenId ? "bg-background font-medium" : "hover:bg-background/60",
              )}
            >
              <input
                type="radio"
                name="print-delivery"
                className="accent-brand"
                checked={o.id === chosenId}
                onChange={() => void change({ optionId: o.id })}
              />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-foreground">{o.label}</span>
                {o.eta && <span className="block text-xs text-muted-foreground">{etaLabel(o.eta)}</span>}
              </span>
              <span className="font-mono tabular-nums text-foreground">{money(o.amount)}</span>
            </label>
          ))}
        </fieldset>
      )}

      {totals && (
        <>
          <DiscountPanel>
            {typed === null && (
              <PromotionSwitch
                offers={promotions}
                applied={applied}
                disabled={busy}
                onChoose={(promotionId) => void change({ promotionId })}
              />
            )}
            <DiscountCodeField
              applied={typed}
              disabled={busy}
              onApply={(code) => void change({ code })}
              onRemove={() => void change({ removeCode: true })}
            />
          </DiscountPanel>
          <dl className={cn("border-t border-brand-line pt-4 text-sm", busy && "opacity-60")}>
            <Row label="Your print" value={money(totals.subtotal)} />
            {(totals.discountTotal?.amount ?? 0) < 0 && (
              <Row label={totals.discount?.label ?? "Discount"} value={money(totals.discountTotal!)} />
            )}
            <Row label={totals.shipping?.label ?? "Delivery"} value={money(totals.shippingTotal)} />
            {(totals.addOns ?? []).map((extra) => (
              <Row key={extra.id} label={extra.title} value={extra.amount.amount === 0 ? "Included" : money(extra.amount)} />
            ))}
            {totals.taxTotal.amount > 0 && <Row label={totals.tax?.label ?? "Tax"} value={money(totals.taxTotal)} />}
            <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-brand-line pt-3">
              <dt className="font-semibold text-foreground">Total</dt>
              <dd className="font-mono text-xl font-semibold tabular-nums text-foreground">{money(totals.grandTotal)}</dd>
            </div>
          </dl>
        </>
      )}

      {!moving && alert}

      <Button
        type="button"
        tone="primary"
        className="h-12 w-full text-base"
        disabled={busy || paying || !totals}
        onClick={() => void pay()}
      >
        {paying && <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />}
        {totals ? `Accept and pay ${money(totals.grandTotal)}` : "Accept and pay"}
      </Button>

      <Dialog open={moving} onOpenChange={setMoving}>
        <DialogContent mobile="sheet" aria-describedby={undefined} className="max-h-[85vh] overflow-y-auto max-sm:pb-6">
          <DialogTitle className="text-lg">Deliver somewhere else</DialogTitle>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (address) void change({ address }).then((ok) => ok && setMoving(false));
            }}
          >
            <DeliveryAddress onChange={setAddress} />
            {alert}
            <Button type="submit" tone="primary" className="h-12" disabled={busy || !address}>
              {busy && <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />}
              Deliver here
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1">
      <dt className="min-w-0 break-words text-muted-foreground">{label}</dt>
      <dd className="shrink-0 font-mono tabular-nums text-foreground">{value}</dd>
    </div>
  );
}
