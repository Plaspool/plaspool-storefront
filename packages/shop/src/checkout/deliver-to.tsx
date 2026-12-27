"use client";

import * as React from "react";
import { MapPin } from "lucide-react";
import { cn } from "@plaspool/ui";

/** Where the order goes, in two lines. The rest is one tap away. */
export function DeliverTo({ address, name, email }: { address: string; name: string; email: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="mt-4 flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft/70 text-brand">
        <MapPin aria-hidden="true" className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1 break-words text-sm leading-6 text-foreground">
        <p className={cn(!open && "line-clamp-2")}>{address}</p>
        {open && (
          <div className="mt-2 text-[13px] leading-5 text-muted-foreground">
            <p>{name}</p>
            <p className="break-all">{email}</p>
          </div>
        )}
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((was) => !was)}
          className="relative mt-1 rounded text-xs font-medium text-brand underline-offset-4 hover:underline after:absolute after:-inset-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          {open ? "See less" : "See more"}
        </button>
      </div>
    </div>
  );
}
