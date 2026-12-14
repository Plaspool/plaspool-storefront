"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Container, Section } from "@plaspool/ui";

/** How long the notice sits before it asks the shop again, in seconds. */
const RETRY_SECONDS = 20;

/**
 * The store's out-of-service notice, shown by `ShopShell` in place of every
 * shop page when the commerce API could not be reached at all.
 *
 * It reads NOTHING. No catalogue, no currency config, no review aggregate — a
 * maintenance page that depends on the thing that is down is a maintenance page
 * that renders a second failure. So it is static markup plus one timer, and it
 * is a client component only for that timer.
 *
 * THE COUNTDOWN IS THE POINT, not decoration. This renders during a server
 * render, and the shop's pages are incrementally cached — a catalogue read that
 * blinks for one second can therefore freeze the notice into a cached route for
 * that route's whole window (five minutes on `/store`, an hour on a product
 * page). Reloading on a timer means the recovery is bounded by twenty seconds
 * and a background revalidation, instead of however long the cache entry had
 * left. A shopper who is already on the page when the shop comes back sees it
 * come back.
 */
export interface StoreMaintenanceProps {
  /** Stated on the notice. Defaults to the retry interval. */
  retrySeconds?: number;
}

export function StoreMaintenance({ retrySeconds = RETRY_SECONDS }: StoreMaintenanceProps) {
  const [seconds, setSeconds] = useState(retrySeconds);

  useEffect(() => {
    if (seconds <= 0) {
      window.location.reload();
      return;
    }
    const id = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  return (
    <Section>
      <Container>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            PlaSpool
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            We&apos;ll be right back
          </h1>
          <p className="max-w-md text-muted-foreground">
            The shop is briefly unavailable — we&apos;re updating the catalogue, and
            browsing and checkout are paused while it happens. Your account, your
            orders and anything already in your basket are untouched.
          </p>
          <p className="text-sm text-muted-foreground">
            This page retries in {seconds} second{seconds === 1 ? "" : "s"}.
          </p>
          <div className="flex flex-wrap justify-center gap-3 not-prose">
            <Button onClick={() => window.location.reload()}>Try again now</Button>
            <Button asChild variant="outline">
              <Link href="/contact">Contact us</Link>
            </Button>
          </div>
        </div>
      </Container>
    </Section>
  );
}
