import type { Metadata } from "next";
import { ENV } from "@plaspool/brand/environment";
import { AssistantConnections, AssistantSetup } from "./assistant-setup";

export const assistantMetadata: Metadata = {
  title: "Shop with your AI assistant",
  description:
    "Connect Claude, ChatGPT or another assistant to PlaSpool. Order filament, get a custom 3D print and track deliveries by asking.",
  alternates: { canonical: "/assistant" },
};

export function AssistantPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Shop with your AI assistant</h1>
      <p className="mb-8 mt-3 text-base leading-7 text-muted-foreground">
        Order filament, request a 3D print or track a delivery by asking. You always make the payment yourself.
      </p>
      <AssistantConnections />
      <AssistantSetup url={`${ENV.site}/mcp`} />
    </div>
  );
}
