"use client";

import * as React from "react";
import { Gift } from "lucide-react";
import { cn } from "@plaspool/ui";
import { readMyGifts, type MyGift } from "../data/offers";

/** Gifts waiting for this customer's next order. */
export function GiftNote({ className }: { className?: string }) {
  const [gifts, setGifts] = React.useState<MyGift[]>([]);
  React.useEffect(() => {
    let live = true;
    void readMyGifts().then((found) => {
      if (live) setGifts(found);
    });
    return () => {
      live = false;
    };
  }, []);
  if (gifts.length === 0) return null;
  return (
    <p className={cn("flex items-start gap-2 text-sm text-muted-foreground", className)}>
      <Gift aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
      <span>
        Your gift for this order:{" "}
        <span className="font-semibold text-brand">{gifts.map((gift) => gift.label).join(", ")}</span>. You’ll see it at
        checkout.
      </span>
    </p>
  );
}
