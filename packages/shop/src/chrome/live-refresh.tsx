"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useCart } from "../cart/cart-context";

const EVERY_MS = 45_000;
const IDLE_AFTER_MS = 180_000;
const GAP_MS = 10_000;
const GIVE_UP_AFTER = 3;

async function lastChange(): Promise<number | null> {
  try {
    const res = await fetch("/api/freshness", { cache: "no-store" });
    if (!res.ok) return null;
    const at = ((await res.json()) as { at?: unknown }).at;
    return typeof at === "number" ? at : null;
  } catch {
    return null;
  }
}

/** Brings an open page up to date after an admin change, without a reload. It asks when the
 *  shopper returns to the tab, and now and then while they are using it. */
export function LiveRefresh() {
  const router = useRouter();
  const pathname = usePathname();
  const { refresh } = useCart();
  /* Paying is the one place where nothing may move under the shopper. */
  const off = pathname.startsWith("/checkout");

  const seen = React.useRef<number | null>(null);
  const asked = React.useRef(0);
  const active = React.useRef(0);
  const misses = React.useRef(0);

  React.useEffect(() => {
    if (off) return;
    active.current = Date.now();
    const check = async () => {
      const now = Date.now();
      if (misses.current >= GIVE_UP_AFTER || document.hidden || now - asked.current < GAP_MS || now - active.current > IDLE_AFTER_MS) return;
      asked.current = now;
      const at = await lastChange();
      if (at === null) {
        misses.current += 1;
        return;
      }
      misses.current = 0;
      const before = seen.current;
      if (before !== null && at <= before) return;
      seen.current = at;
      if (before === null) return;
      router.refresh();
      void refresh();
    };
    const touched = () => {
      active.current = Date.now();
    };
    const returned = () => {
      if (document.hidden) return;
      misses.current = 0;
      touched();
      void check();
    };
    const first = window.setTimeout(() => void check(), 4_000);
    const timer = window.setInterval(() => void check(), EVERY_MS);
    document.addEventListener("visibilitychange", returned);
    window.addEventListener("pointerdown", touched, { passive: true });
    window.addEventListener("scroll", touched, { passive: true });
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", returned);
      window.removeEventListener("pointerdown", touched);
      window.removeEventListener("scroll", touched);
    };
  }, [off, router, refresh]);

  return null;
}
