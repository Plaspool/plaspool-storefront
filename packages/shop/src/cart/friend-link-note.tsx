"use client";

import * as React from "react";
import { Gift } from "lucide-react";
import { cn } from "@plaspool/ui";
import { naira } from "../affiliates/words";
import type { AffiliateProgramme } from "../data/affiliate-api";
import { COMMERCE_API_BASE } from "../data/config";
import { shopFetch } from "../data/http";
import { referralStillNew } from "../data/referral";

/** Tells somebody who came through an affiliate's link what they save, before checkout works it out. */
export function FriendLinkNote({ className }: { className?: string }) {
  const [offer, setOffer] = React.useState<AffiliateProgramme | null>(null);
  React.useEffect(() => {
    if (!referralStillNew()) return;
    let live = true;
    void shopFetch(`${COMMERCE_API_BASE}/api/public/marketing/affiliates`)
      .then((res) => (res.ok ? res.json() : null))
      .then((programme: AffiliateProgramme | null) => {
        if (live && programme?.open && programme.friendPercentBps) setOffer(programme);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  if (!offer) return null;
  return (
    <p className={cn("flex items-start gap-2 text-sm text-muted-foreground", className)}>
      <Gift aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
      <span>
        Your friend’s link gives you{" "}
        <span className="font-semibold text-brand">{offer.friendPercentBps! / 100}% off</span> your first order
        {offer.friendMinOrderMinor ? ` of ${naira(offer.friendMinOrderMinor)} or more` : ""}, at checkout.
      </span>
    </p>
  );
}
