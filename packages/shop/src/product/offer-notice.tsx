"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LoaderCircle, TicketPercent } from "lucide-react";
import { Button } from "@plaspool/ui";
import { signInHref } from "../account/sign-in-href";
import type { ProductOffer } from "../data/marketing";
import { formatNaira } from "../data/money";
import { claimOffer, readMyOffers } from "../data/offers";

const CLAIMED_LINE = "It comes off by itself at checkout.";

/** The price of one after a plain percentage, worked out from the price already on the page. */
export function offerPrice(unitMinor: number, offer: ProductOffer): number | null {
  if (!offer.percentBps || offer.state === "choose") return null;
  return unitMinor - Math.round((unitMinor * offer.percentBps) / 10_000);
}

const endDay = (ms: number): string =>
  new Date(ms - 1).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Africa/Lagos" });

export function useProductOffers(slug: string, initial: ProductOffer[]): [ProductOffer[], () => Promise<void>] {
  const [mine, setMine] = React.useState<{ slug: string; offers: ProductOffer[] } | null>(null);
  const load = React.useCallback(async () => {
    const offers = await readMyOffers(slug);
    if (offers) setMine({ slug, offers });
  }, [slug]);
  React.useEffect(() => {
    let live = true;
    void readMyOffers(slug).then((offers) => {
      if (live && offers) setMine({ slug, offers });
    });
    return () => {
      live = false;
    };
  }, [slug]);
  return [mine?.slug === slug ? mine.offers : initial, load];
}

export function OfferNotice({
  offers,
  unitMinor,
  currency,
  onClaimed,
}: {
  offers: ProductOffer[];
  unitMinor: number;
  currency: string;
  onClaimed: () => Promise<void>;
}) {
  if (offers.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {offers.map((offer) => (
          <OfferRow key={offer.id} offer={offer} unitMinor={unitMinor} currency={currency} onClaimed={onClaimed} />
        ))}
      </ul>
      {offers.length > 1 && (
        <p className="text-[13px] text-muted-foreground">Each order uses one of these.</p>
      )}
    </div>
  );
}

function OfferRow({
  offer,
  unitMinor,
  currency,
  onClaimed,
}: {
  offer: ProductOffer;
  unitMinor: number;
  currency: string;
  onClaimed: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [state, setState] = React.useState<"idle" | "busy" | "claimed" | "sign_in" | "failed">("idle");
  const price = currency === "NGN" ? offerPrice(unitMinor, offer) : null;
  const claiming = offer.state === "claim" && state !== "claimed";

  async function claim() {
    if (!offer.key) return;
    setState("busy");
    const result = await claimOffer(offer.key);
    setState(result);
    if (result === "claimed") await onClaimed();
  }

  return (
    <li className="flex items-start gap-3 rounded-lg border border-brand-line bg-brand-soft/60 p-3">
      <TicketPercent aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
      <div className="min-w-0 flex-1 text-sm text-muted-foreground">
        <p className="font-semibold text-foreground">{offer.title}</p>
        <p>{state === "claimed" ? CLAIMED_LINE : offer.line}</p>
        {price !== null && (
          <p>
            <span className="font-semibold text-foreground">{formatNaira(price / 100)}</span>{" "}
            each with this offer.
          </p>
        )}
        {offer.endsAt !== null && <p>Ends {endDay(offer.endsAt)}.</p>}
        <div role="status" aria-live="polite">
          {state === "sign_in" && (
            <p className="mt-1">
              <Link href={signInHref(pathname)} className="font-semibold text-brand underline underline-offset-4">
                Sign in
              </Link>{" "}
              to claim it.
            </p>
          )}
          {state === "failed" && <p className="mt-1">That didn’t go through. Please try again.</p>}
        </div>
        {claiming && state !== "sign_in" && (
          <Button
            type="button"
            size="sm"
            className="mt-2"
            disabled={state === "busy"}
            aria-busy={state === "busy"}
            onClick={() => void claim()}
          >
            {state === "busy" && (
              <LoaderCircle aria-hidden="true" className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
            )}
            Claim
          </Button>
        )}
      </div>
    </li>
  );
}
