"use client";

import * as React from "react";

import { useCart } from "./cart-context";
import { lineKey } from "./line-key";
import type { CartLineKey } from "./types";

export type AddFeedback = "idle" | "added" | "failed";

const FEEDBACK_MS = 1800;

export function useAddFeedback(): {
  feedbackFor: (key: CartLineKey) => AddFeedback;
  add: (line: CartLineKey, qty: number) => void;
} {
  const cart = useCart();
  const [state, setState] = React.useState<{ key: string; feedback: AddFeedback } | null>(null);
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  function feedbackFor(key: CartLineKey): AddFeedback {
    const id = lineKey(key);
    return state && state.key === id ? state.feedback : "idle";
  }

  function add(line: CartLineKey, qty: number) {
    const key = lineKey(line);
    void cart.add(line, qty).then((result) => {
      setState({ key, feedback: result?.ok ? "added" : "failed" });
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setState(null), FEEDBACK_MS);
    });
  }

  return { feedbackFor, add };
}
