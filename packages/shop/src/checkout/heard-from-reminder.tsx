"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

import { suppressesPopup } from "../data/announcement-choice";
import { HeardFromDialog } from "./heard-from";
import { askAgainLater, dueReminder } from "./heard-from-memory";

/** Brings the question back on a later visit for a buyer who skipped it. */
export function HeardFromReminder() {
  const pathname = usePathname();
  const quiet = suppressesPopup(pathname) || pathname.startsWith("/account");
  const [reminder, setReminder] = React.useState<ReturnType<typeof dueReminder>>(null);

  React.useEffect(() => {
    if (quiet || reminder || !dueReminder()) return;
    const timer = window.setTimeout(
      () => {
        const busy =
          document.querySelector('[role="dialog"]') ||
          document.activeElement?.matches("input, textarea, select");
        const due = dueReminder();
        if (busy || !due) return;
        askAgainLater(due.payment, due.reminders);
        setReminder(due);
      },
      6_000 + Math.random() * 9_000,
    );
    return () => window.clearTimeout(timer);
  }, [pathname, quiet, reminder]);

  if (!reminder || quiet) return null;
  return <HeardFromDialog payment={reminder.payment} />;
}
