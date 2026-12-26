"use client";

import * as React from "react";
import { X } from "lucide-react";
import { Button, cn } from "@plaspool/ui";

import { COMMERCE_API_BASE } from "../data/config";

const SOMETHING_ELSE = "Something else";
const LATER = "plaspool.heard-from.later";

interface Survey {
  question: string;
  options: string[];
}

const url = `${COMMERCE_API_BASE}/api/shop/survey`;

/**
 * One tap, once per buyer. The API decides who is asked from the payment or the
 * session and answers `null` when it is off or already answered.
 */
export function HeardFrom({ payment, className }: { payment?: string; className?: string }) {
  const [survey, setSurvey] = React.useState<Survey | null>(null);
  const [typing, setTyping] = React.useState(false);
  const [detail, setDetail] = React.useState("");
  const [state, setState] = React.useState<"asking" | "sending" | "thanks" | "failed">("asking");
  const id = React.useId();

  React.useEffect(() => {
    try {
      if (!payment && window.sessionStorage.getItem(LATER)) return;
    } catch {
      /* Storage can be blocked. Asking again is harmless. */
    }
    const controller = new AbortController();
    fetch(payment ? `${url}?payment=${encodeURIComponent(payment)}` : url, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { survey?: Survey | null } | null) => setSurvey(body?.survey ?? null))
      .catch(() => {});
    return () => controller.abort();
  }, [payment]);

  async function send(answer: string) {
    setState("sending");
    const res = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...(payment ? { payment } : {}),
        answer,
        ...(answer === SOMETHING_ELSE && detail.trim() ? { detail: detail.trim() } : {}),
      }),
    }).catch(() => null);
    setState(res?.ok ? "thanks" : "failed");
  }

  function dismiss() {
    try {
      window.sessionStorage.setItem(LATER, "1");
    } catch {
      /* Closing it for this view is enough. */
    }
    setSurvey(null);
  }

  if (!survey) return null;

  return (
    <section
      aria-labelledby={id}
      className={cn("border-2 border-brand-line bg-brand-soft p-5 text-left print:hidden", className)}
    >
      {state === "thanks" ? (
        <p id={id} role="status" className="text-sm font-semibold text-foreground">
          Thank you. That helps us a lot.
        </p>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <h2 id={id} className="text-base font-semibold text-foreground">
              {survey.question}
            </h2>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Not now"
              className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
          {typing ? (
            <form
              className="mt-3 flex flex-wrap gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void send(SOMETHING_ELSE);
              }}
            >
              <input
                autoFocus
                value={detail}
                maxLength={120}
                onChange={(event) => setDetail(event.target.value)}
                aria-label="Tell us where"
                placeholder="Tell us where"
                className="h-11 min-w-0 flex-1 border-2 border-brand-line bg-background px-3 text-base text-foreground"
              />
              <Button type="submit" disabled={state === "sending" || !detail.trim()}>
                Send
              </Button>
            </form>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {[...survey.options, SOMETHING_ELSE].map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={state === "sending"}
                  onClick={() => (option === SOMETHING_ELSE ? setTyping(true) : void send(option))}
                  className="min-h-11 border-2 border-brand-line bg-background px-4 text-sm font-medium text-foreground hover:border-foreground disabled:opacity-60"
                >
                  {option}
                </button>
              ))}
            </div>
          )}
          {state === "failed" && (
            <p role="alert" className="mt-3 text-sm text-destructive-strong">
              That didn&apos;t send. Please try again.
            </p>
          )}
        </>
      )}
    </section>
  );
}
