import type { Metadata } from "next";
import { ENV } from "@plaspool/brand/environment";
import { Link } from "../components/link";

export const assistantHelpMetadata: Metadata = {
  title: "Using PlaSpool with your AI assistant",
  description: "What you can ask, how payment works, and how to disconnect.",
  alternates: { canonical: "/assistant/help" },
};

const ASKS = [
  {
    title: "Get something 3D printed",
    lines: [
      "Get this STL printed in black PETG, 2 pieces, delivered to my usual address.",
      "Has my bracket been priced yet? What is the total with delivery?",
    ],
  },
  {
    title: "Buy filament",
    lines: ["Find white PLA under 20,000 naira and add 2 rolls to my basket.", "Review my order and use the best discount."],
  },
  {
    title: "Follow an order",
    lines: ["Where is my last order?", "What have I ordered this year?"],
  },
];

const FACTS = [
  ["Paying", "Your assistant never pays or sees your card. It gives you a payment link, and you pay on Paystack's own page."],
  ["What it can see", "Your basket, orders, saved delivery addresses and 3D print requests, only after you sign in and allow it."],
  ["Disconnecting", "Open the AI assistant page while signed in and remove it. Access stops at once."],
] as const;

export function AssistantHelpPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Using PlaSpool with your AI assistant</h1>
      <p className="mt-3 text-base leading-7 text-muted-foreground">
        <Link href="/assistant" className="font-medium text-foreground underline underline-offset-4">
          Connect your assistant
        </Link>{" "}
        with this address, then sign in: <span className="break-all font-mono text-sm text-foreground">{`${ENV.site}/mcp`}</span>
      </p>

      <h2 className="mt-10 text-lg font-semibold text-foreground">Things to ask</h2>
      <div className="mt-4 flex flex-col gap-6">
        {ASKS.map((ask) => (
          <section key={ask.title}>
            <h3 className="text-sm font-semibold text-foreground">{ask.title}</h3>
            <ul className="mt-2 flex flex-col gap-2">
              {ask.lines.map((line) => (
                <li key={line} className="border border-brand-line bg-brand-soft/40 px-3 py-2 text-sm text-foreground">
                  {line}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <dl className="mt-10 divide-y divide-brand-line border-y border-brand-line">
        {FACTS.map(([title, body]) => (
          <div key={title} className="py-4">
            <dt className="text-sm font-semibold text-foreground">{title}</dt>
            <dd className="mt-1 text-sm leading-6 text-muted-foreground">{body}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-8 text-sm text-muted-foreground">
        Need help?{" "}
        <Link href="/contact" className="font-medium text-foreground underline underline-offset-4">
          Contact us
        </Link>
        . See also our{" "}
        <Link href="/privacy#assistants" className="font-medium text-foreground underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </div>
  );
}
