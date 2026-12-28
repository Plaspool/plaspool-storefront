import type { Metadata } from "next";
import { ENV } from "@plaspool/brand/environment";
import { printsVisible } from "../prints/launch";
import { Link } from "../components/link";
import { AssistantConnections, AssistantSetup } from "./assistant-setup";

export const assistantMetadata = async (): Promise<Metadata> => ({
  title: "Shop with your AI assistant",
  description: `Connect Claude, ChatGPT or another assistant to PlaSpool. Order filament${(await printsVisible()) ? ", get a custom 3D print" : ""} and track deliveries by asking.`,
  alternates: { canonical: "/assistant" },
});

export async function AssistantPage() {
  const showPrints = await printsVisible();
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Shop with your AI assistant</h1>
      <p className="mb-8 mt-3 text-base leading-7 text-muted-foreground">
        {showPrints ? "Get something 3D printed, order filament" : "Order filament"} or track a delivery by asking. You always make the payment yourself.
      </p>
      <AssistantConnections />
      <AssistantSetup url={`${ENV.site}/mcp`} />
      <p className="mt-8 text-sm">
        <Link href="/assistant/help" className="font-medium text-foreground underline underline-offset-4">
          What can I ask?
        </Link>
      </p>
    </div>
  );
}
