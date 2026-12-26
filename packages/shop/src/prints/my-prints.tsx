"use client";

import * as React from "react";
import { Link } from "../components/link";
import { readShopSession } from "../data/auth-api";
import { PrintRow } from "./print-row";
import { listPrints, type Print } from "./prints-api";

const SHOWN = 3;

/** A signed-in customer's latest requests. Nothing for everyone else. */
export function MyPrints() {
  const [prints, setPrints] = React.useState<(Print & { link: string })[]>([]);

  React.useEffect(() => {
    let live = true;
    void readShopSession().then(async (session) => {
      if (session.kind !== "customer") return;
      const found = await listPrints();
      if (live && found) setPrints(found);
    });
    return () => {
      live = false;
    };
  }, []);

  if (prints.length === 0) return null;
  return (
    <section aria-labelledby="my-prints" className="mt-14 sm:mt-20">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="my-prints" className="text-xl font-semibold text-foreground sm:text-2xl">
          Your requests
        </h2>
        <Link href="/account/prints" className="text-sm font-medium text-brand underline-offset-4 hover:underline">
          See all
        </Link>
      </div>
      <ul className="mt-3 divide-y divide-brand-line/60">
        {prints.slice(0, SHOWN).map((print) => (
          <PrintRow key={print.reference} print={print} />
        ))}
      </ul>
    </section>
  );
}
