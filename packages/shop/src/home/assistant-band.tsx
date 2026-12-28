import { ArrowRight } from "lucide-react";
import { Link } from "../components/link";
import { AssistantLogo } from "../mcp/assistant-logo";
import { printsVisible } from "../prints/launch";

export async function AssistantBand() {
  const showPrints = await printsVisible();
  return (
    <section aria-labelledby="shop-assistant" className="border-b border-brand-line">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Link
          href="/assistant"
          className="group flex items-center gap-4 border border-brand-line bg-brand-soft/50 px-4 py-4 transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-6"
        >
          <span className="flex shrink-0 -space-x-2">
            {["claude", "chatgpt", "cursor"].map((id) => (
              <span key={id} className="rounded-full border border-brand-line bg-white p-2">
                <AssistantLogo id={id} className="h-5 w-5" />
              </span>
            ))}
          </span>
          <span className="min-w-0 flex-1">
            <span id="shop-assistant" className="block text-base font-semibold text-foreground">
              Shop with your AI assistant
            </span>
            <span className="block text-sm text-muted-foreground">
              {showPrints ? "Order, request a 3D print or track a delivery by asking." : "Order or track a delivery by asking."}
            </span>
          </span>
          <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0 text-foreground" />
        </Link>
      </div>
    </section>
  );
}
