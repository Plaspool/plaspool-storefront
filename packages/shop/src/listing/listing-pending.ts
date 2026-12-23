"use client";

import { useSyncExternalStore } from "react";

/**
 * WHO IS WAITING ON A LISTING URL WRITE, ACROSS COMPONENTS.
 *
 * Every listing control changes state through `useListingUrl`, and the grid
 * only re-filters once the navigation commits — with prefetch off shop-wide,
 * that is an RSC round trip, not a paint. But the control that started the
 * write and the grid that must answer for it are separate client components,
 * and a `useTransition` flag lives only inside the hook instance that called
 * it. This module is the one place they can meet.
 *
 * It is deliberately NOT a context: the listing page composes rail, grid and
 * header as siblings from a Server Component, and a provider would mean a new
 * client boundary around all of them for one boolean. A counter of in-flight
 * acquirers is the same fact without the plumbing — and because
 * `useSyncExternalStore` reads it at render time, both the prerender and the
 * test render see exactly what the browser would.
 */

const acquirers = new Set<number>();
const listeners = new Set<() => void>();
let nextId = 1;

function emit() {
  for (const listener of Array.from(listeners)) listener();
}

/** Marks one in-flight listing navigation; call the returned function to end it. */
export function acquireListingPending(): () => void {
  const id = nextId++;
  acquirers.add(id);
  emit();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    acquirers.delete(id);
    emit();
  };
}

export function useListingPending(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => acquirers.size > 0,
    () => acquirers.size > 0,
  );
}
