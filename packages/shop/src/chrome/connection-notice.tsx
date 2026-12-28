"use client";

import * as React from "react";
import { CloudOff, Wifi } from "lucide-react";
import { useOnline } from "./use-online";

const BACK_MS = 3_000;

/** Says so when the connection drops, and again when it returns. Also installs the offline page. */
export function ConnectionNotice() {
  const online = useOnline();
  const [back, setBack] = React.useState(false);

  React.useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const returned = () => {
      setBack(true);
      clearTimeout(timer);
      timer = setTimeout(() => setBack(false), BACK_MS);
    };
    window.addEventListener("online", returned);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", returned);
    };
  }, []);

  const shown = !online || back;
  const Icon = online ? Wifi : CloudOff;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-3 z-[90] flex justify-center px-4">
      {shown && (
        <p className="flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background shadow-lg animate-in fade-in-0 slide-in-from-top-2 motion-reduce:animate-none">
          <Icon aria-hidden="true" className="h-4 w-4" />
          {online ? "You're back online" : "You're offline"}
        </p>
      )}
    </div>
  );
}
