"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Box } from "lucide-react";
import { Button, Skeleton } from "@plaspool/ui";
import { AccountShell } from "../account/account-shell";
import { EmptyState } from "../components/empty-state";
import { Link } from "../components/link";
import { troubleNow } from "../data/http";
import { readShopSession } from "../data/auth-api";
import { PrintRow } from "./print-row";
import { listPrints, type Print } from "./prints-api";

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
          <Link href="/3d-printing/new">New print</Link>
        </Button>
      </div>
      <div className="mt-8">
        {prints === null ? (
          <Skeleton className="h-48 w-full" />
        ) : prints === "failed" ? (
          <EmptyState
            icon={<Box aria-hidden="true" />}
            title="Couldn't load your 3D prints"
            body={troubleNow().body}
            action={
              <Button type="button" onClick={() => window.location.reload()}>
                Try again
              </Button>
            }
          />
        ) : prints.length === 0 ? (
          <EmptyState icon={<Box aria-hidden="true" />} title="No 3D prints yet" body="Send us a model and we'll print it for you." />
        ) : (
          <ul className="divide-y divide-brand-line/60">
            {prints.map((print) => (
              <PrintRow key={print.reference} print={print} />
            ))}
          </ul>
        )}
      </div>
    </AccountShell>
  );
}
