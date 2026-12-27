"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CloudOff, PackageOpen } from "lucide-react";
import { Button, Container, Section } from "@plaspool/ui";
import { useOnline } from "./use-online";

/** Seconds before each automatic reload. After the last one the page waits for the shopper. */
const WAITS = [20, 40, 90, 180];
const KEY = "plaspool:down";
const FORGET_MS = 15 * 60_000;

function triesSoFar(): number {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { tries: number; at: number } | null;
    return saved && Date.now() - saved.at < FORGET_MS ? saved.tries : 0;
  } catch {
    return WAITS.length;
  }
}

function reload(tries: number) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ tries, at: Date.now() }));
  } catch {
    /* Without storage nothing counts the reloads, and `triesSoFar` then allows none. */
  }
  window.location.reload();
}

export interface StoreMaintenanceProps {
  /** The error's own reference, when there is one to quote to us. */
  reference?: string;
}

/** Shown in place of a page that could not load. It reads nothing, since whatever it read could be down too. */
export function StoreMaintenance({ reference }: StoreMaintenanceProps) {
  const online = useOnline();
  const [tries, setTries] = useState<number | null>(null);
  const [seconds, setSeconds] = useState<number | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      const so = triesSoFar();
      setTries(so);
      setSeconds(WAITS[so] ?? null);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (seconds === null || tries === null || !online) return;
    const id = setTimeout(() => {
      if (document.hidden) return setSeconds(Math.max(seconds, 3));
      if (seconds <= 1) reload(tries + 1);
      else setSeconds(seconds - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [seconds, tries, online]);

  const Icon = online ? PackageOpen : CloudOff;
  return (
    <Section>
      <Container>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 text-center" role="status">
          <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-soft text-foreground">
            <Icon className="h-7 w-7" />
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {online ? "We'll be right back" : "You're offline"}
          </h1>
          <p className="max-w-md text-muted-foreground">
            {online
              ? "This page is taking a short break. Your basket and orders are safe."
              : "Check your connection. Your basket and orders are safe."}
          </p>
          <div className="flex flex-wrap justify-center gap-3 not-prose">
            <Button onClick={() => reload(0)}>Try again</Button>
            <Button asChild variant="outline">
              <Link href="/contact">Contact us</Link>
            </Button>
          </div>
          <p className="min-h-5 text-sm text-muted-foreground">
            {online && seconds !== null && `Checking again in ${seconds} second${seconds === 1 ? "" : "s"}`}
            {online && tries !== null && seconds === null && "Still not back. Try again in a few minutes."}
          </p>
          {reference && <p className="text-xs text-muted-foreground">Reference: {reference}</p>}
        </div>
      </Container>
    </Section>
  );
}
