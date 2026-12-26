"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Box, ChevronRight } from "lucide-react";
import { Button, Skeleton, cn } from "@plaspool/ui";
import { AccountShell } from "../account/account-shell";
import { formatStamp } from "../account/stamp";
import { EmptyState } from "../components/empty-state";
import { Link } from "../components/link";
import { readShopSession } from "../data/auth-api";
import { STAGE_LABEL, listPrints, type Print } from "./prints-api";

const WAITING_ON_YOU = ["awaiting_file", "quoted"];

export function AccountPrintsPage() {
  const router = useRouter();
  const [prints, setPrints] = React.useState<(Print & { link: string })[] | null | "failed">(null);

  React.useEffect(() => {
    let live = true;
    void readShopSession().then(async (session) => {
      if (session.kind === "guest") return router.replace(`/sign-in?next=${encodeURIComponent("/account/prints")}`);
      const found = session.kind === "customer" ? await listPrints() : null;
      if (live) setPrints(found ?? "failed");
    });
    return () => {
      live = false;
    };
  }, [router]);

  return (
    <AccountShell width="wide">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Your 3D prints</h1>
        <Button asChild tone="primary">
          <Link href="/3d-printing">New print</Link>
        </Button>
      </div>
      <div className="mt-8">
        {prints === null ? (
          <Skeleton className="h-48 w-full" />
        ) : prints === "failed" ? (
          <EmptyState
            icon={<Box aria-hidden="true" />}
            title="Couldn't load your 3D prints"
            body="Something went wrong reaching the shop."
            action={
              <Button type="button" onClick={() => window.location.reload()}>
                Try again
              </Button>
            }
          />
        ) : prints.length === 0 ? (
          <EmptyState icon={<Box aria-hidden="true" />} title="No 3D prints yet" body="Send us a model and we'll print it for you." />
        ) : (
          <ul className="divide-y divide-brand-line border-y border-brand-line">
            {prints.map((print) => (
              <li key={print.reference}>
                <Link
                  href={`/print/${print.link}`}
                  className="flex items-center gap-4 py-4 transition-colors hover:bg-brand-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-foreground">{print.spec.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {print.spec.quantity} x {print.spec.colour} {print.spec.material} · {formatStamp(print.createdAt)}
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-sm">
                    <span
                      className={cn(
                        "block",
                        WAITING_ON_YOU.includes(print.status) ? "font-semibold text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {STAGE_LABEL[print.status]}
                    </span>
                    {print.quote && <span className="block font-mono tabular-nums text-foreground">{print.quote.text}</span>}
                  </span>
                  <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AccountShell>
  );
}
