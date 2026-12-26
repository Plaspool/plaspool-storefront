import type { Metadata } from "next";
import { Box, ShieldCheck, ShoppingCart, Truck } from "lucide-react";
import { ENV } from "@plaspool/brand/environment";
import { AssistantConnections, AssistantSetup, CopyText } from "./assistant-setup";

export const assistantMetadata: Metadata = {
  title: "Shop with your AI assistant",
  description:
    "Connect Claude, ChatGPT or another assistant to PlaSpool. Order filament, get a custom 3D print and track deliveries by asking.",
  alternates: { canonical: "/assistant" },
};

const USES = [
  { icon: ShoppingCart, title: "Order filament", body: "It finds the right spool, applies your best discount and fills your basket." },
  { icon: Box, title: "Get something 3D printed", body: "Tell it what you need and add your model. We send you a price." },
  { icon: Truck, title: "Track a delivery", body: "Ask where your order is, any time." },
];

const EXAMPLES = [
  "Order me two rolls of black PLA and show me my discounts.",
  "I need a custom 3D print. Ask me what you need to know.",
  "Where is my last PlaSpool order?",
];

export function AssistantPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Shop with your AI assistant</h1>
      <p className="mt-3 max-w-prose text-base leading-7 text-muted-foreground">
        Connect Claude, ChatGPT or another assistant once. After that, just ask.
      </p>

      <AssistantConnections />

      <ul className="mt-8 grid gap-6 sm:grid-cols-3">
        {USES.map(({ icon: Icon, title, body }) => (
          <li key={title} className="border-t border-brand-line pt-4">
            <Icon aria-hidden="true" className="h-6 w-6 text-brand" />
            <h2 className="mt-2 text-base font-semibold text-foreground">{title}</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{body}</p>
          </li>
        ))}
      </ul>

      <p className="mt-8 flex items-start gap-3 bg-brand-soft px-4 py-3 text-sm leading-6 text-foreground">
        <ShieldCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        It can never pay for you. You get a payment link and finish it yourself, and you can disconnect here any time.
      </p>

      <section aria-labelledby="assistant-connect" className="mt-10">
        <h2 id="assistant-connect" className="mb-4 text-xl font-semibold text-foreground">
          Which one do you use?
        </h2>
        <AssistantSetup url={`${ENV.site}/mcp`} />
      </section>

      <section aria-labelledby="assistant-try" className="mt-10">
        <h2 id="assistant-try" className="mb-4 text-xl font-semibold text-foreground">
          Then try asking
        </h2>
        <div className="flex flex-col gap-2">
          {EXAMPLES.map((text) => (
            <CopyText key={text} label="Example" text={text} mono={false} />
          ))}
        </div>
      </section>
    </div>
  );
}
