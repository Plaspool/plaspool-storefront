"use client";

import * as React from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button, Input, Textarea } from "@plaspool/ui";
import { Field } from "../checkout/address-field";

/** Stands in for the 3D printing page until it is launched. */
export function PrintEnquiry() {
  const [state, setState] = React.useState<"idle" | "sending" | "sent" | "failed">("idle");

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState("sending");
    try {
      const res = await fetch("/api/sendmail", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(form), subject: "3D print request" }),
      });
      setState(res.ok ? "sent" : "failed");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-16">
      {state === "sent" ? (
        <div role="status">
          <CheckCircle2 aria-hidden="true" className="h-10 w-10 text-brand" />
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground">We got it</h1>
          <p className="mt-2 text-muted-foreground">We&apos;ll reply by email.</p>
        </div>
      ) : (
        <>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Need something 3D printed?</h1>
          <p className="mt-3 text-lg text-muted-foreground">Tell us what you need and we&apos;ll get back to you.</p>
          <form onSubmit={send} className="mt-8 flex flex-col gap-5">
            <Field id="enquiry-name" label="Your name" required>
              <Input id="enquiry-name" name="name" autoComplete="name" required maxLength={100} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="enquiry-email" label="Email" required>
                <Input id="enquiry-email" name="email" type="email" autoComplete="email" required maxLength={200} />
              </Field>
              <Field id="enquiry-phone" label="Phone">
                <Input id="enquiry-phone" name="phone" type="tel" autoComplete="tel" maxLength={30} />
              </Field>
            </div>
            <Field id="enquiry-message" label="What do you want printed?" required>
              <Textarea
                id="enquiry-message"
                name="message"
                rows={5}
                required
                maxLength={3000}
                placeholder="A black stand for my laptop, about 25 cm wide. I have an STL file."
              />
            </Field>
            {state === "failed" && (
              <p role="alert" className="text-sm font-medium text-destructive-strong">
                That didn&apos;t send. Try again.
              </p>
            )}
            <Button type="submit" tone="primary" className="h-12 text-base" disabled={state === "sending"}>
              {state === "sending" && <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />}
              Send
            </Button>
          </form>
        </>
      )}
    </div>
  );
}
