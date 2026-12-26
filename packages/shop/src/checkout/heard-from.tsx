"use client";

import * as React from "react";
import { CheckCircle2, X } from "lucide-react";
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, cn } from "@plaspool/ui";

import { COMMERCE_API_BASE } from "../data/config";

const SOMETHING_ELSE = "Something else";
const LATER = "plaspool.heard-from.later";
/* Long enough to read "Payment received" before anything covers it. */
const OPEN_AFTER = 1200;
const THANKS_FOR = 1800;

interface Survey {
  question: string;
  options: string[];
}

const url = `${COMMERCE_API_BASE}/api/shop/survey`;

/**
 * Who is asked is the API's decision: it reads the payment or the session and
 * answers `null` when the question is off or already answered.
 */
function useSurvey(payment?: string) {
  const [survey, setSurvey] = React.useState<Survey | null>(null);
  const [state, setState] = React.useState<"asking" | "sending" | "thanks" | "failed">("asking");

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

  async function send(answer: string, detail?: string) {
    setState("sending");
    const res = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...(payment ? { payment } : {}), answer, ...(detail ? { detail } : {}) }),
    }).catch(() => null);
    setState(res?.ok ? "thanks" : "failed");
  }

  function later() {
    try {
      window.sessionStorage.setItem(LATER, "1");
    } catch {
      /* Closing it for this view is enough. */
    }
  }

  return { survey, state, send, later };
}

type SurveyState = ReturnType<typeof useSurvey>;

function Answers({ options, state, send }: Pick<SurveyState, "state" | "send"> & { options: string[] }) {
  const [typing, setTyping] = React.useState(false);
  const [detail, setDetail] = React.useState("");
  const busy = state === "sending";

  return (
    <>
      {typing ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (detail.trim()) void send(SOMETHING_ELSE, detail.trim());
          }}
        >
          <input
            autoFocus
            value={detail}
            maxLength={120}
            onChange={(event) => setDetail(event.target.value)}
            aria-label="Tell us where"
            placeholder="Tell us where"
            className="h-12 w-full border-2 border-brand-line bg-background px-3 text-base text-foreground focus-visible:border-brand focus-visible:outline-none"
          />
          <div className="mt-3 flex justify-between gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={() => setTyping(false)}>
              Back
            </Button>
            <Button type="submit" className="h-11 px-6" disabled={busy || !detail.trim()}>
              Send
            </Button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {[...options, SOMETHING_ELSE].map((option) => (
            <button
              key={option}
              type="button"
              disabled={busy}
              onClick={() => (option === SOMETHING_ELSE ? setTyping(true) : void send(option))}
              className="min-h-12 break-words border-2 border-brand-line bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors last:odd:col-span-2 hover:border-brand hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 active:bg-brand-soft disabled:opacity-60"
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
  );
}

/** Opens over the confirmation once a payment has gone through. */
export function HeardFromDialog({ payment }: { payment: string }) {
  const { survey, state, send, later } = useSurvey(payment);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (!survey) return;
    const timer = window.setTimeout(() => setOpen(true), OPEN_AFTER);
    return () => window.clearTimeout(timer);
  }, [survey]);

  React.useEffect(() => {
    if (state !== "thanks") return;
    const timer = window.setTimeout(() => setOpen(false), THANKS_FOR);
    return () => window.clearTimeout(timer);
  }, [state]);

  if (!survey) return null;

  function close() {
    if (state !== "thanks") later();
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogContent
        mobile="sheet"
        className="max-w-md outline-none pb-[max(1.5rem,env(safe-area-inset-bottom))] print:hidden max-sm:pt-6"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        {state === "thanks" ? (
          <div role="status" className="flex flex-col items-center gap-3 py-8 text-center">
            <CheckCircle2 aria-hidden="true" className="h-8 w-8 text-brand" />
            <DialogTitle>Thank you!</DialogTitle>
            <DialogDescription>That helps us a lot.</DialogDescription>
          </div>
        ) : (
          <>
            <div className="space-y-1 pr-8">
              <DialogTitle>{survey.question}</DialogTitle>
              <DialogDescription>Just one tap.</DialogDescription>
            </div>
            <div>
              <Answers options={survey.options} state={state} send={send} />
            </div>
            <button
              type="button"
              onClick={close}
              className="mx-auto min-h-11 px-4 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Not now
            </button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** The quiet version, for people who paid before and are looking at their orders. */
export function HeardFrom({ className }: { className?: string }) {
  const { survey, state, send, later } = useSurvey();
  const [closed, setClosed] = React.useState(false);
  const id = React.useId();

  if (!survey || closed) return null;

  return (
    <section
      aria-labelledby={id}
      className={cn("max-w-xl border-2 border-brand-line bg-brand-soft p-5 print:hidden", className)}
    >
      {state === "thanks" ? (
        <p id={id} role="status" className="text-sm font-semibold text-foreground">
          Thank you! That helps us a lot.
        </p>
      ) : (
        <>
          <div className="mb-3 flex items-start justify-between gap-3">
            <h2 id={id} className="text-base font-semibold text-foreground">
              {survey.question}
            </h2>
            <button
              type="button"
              onClick={() => {
                later();
                setClosed(true);
              }}
              aria-label="Not now"
              className="-mr-3 -mt-3 flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
          <Answers options={survey.options} state={state} send={send} />
        </>
      )}
    </section>
  );
}
