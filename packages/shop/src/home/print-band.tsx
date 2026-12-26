import { ArrowRight, Box } from "lucide-react";
import { Link } from "../components/link";
import { COMMERCE_API_BASE, MARKETING_REVALIDATE, MARKETING_TAG } from "../data/config";

async function takingPrints(): Promise<boolean> {
  try {
    const res = await fetch(`${COMMERCE_API_BASE}/api/public/shop/print-settings`, {
      next: { revalidate: MARKETING_REVALIDATE, tags: [MARKETING_TAG] },
    });
    return res.ok && ((await res.json()) as { settings: { enabled: boolean } }).settings.enabled;
  } catch {
    return false;
  }
}

export async function PrintBand() {
  if (!(await takingPrints())) return null;
  return (
    <section aria-labelledby="shop-prints" className="border-b border-brand-line">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Link
          href="/3d-printing"
          className="group flex items-center gap-4 border border-brand-line bg-brand px-4 py-5 text-brand-ink transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          <Box aria-hidden="true" className="h-8 w-8 shrink-0" />
          <span className="min-w-0 flex-1">
            <span id="shop-prints" className="block text-lg font-semibold">
              Get it 3D printed
            </span>
            <span className="block text-sm opacity-80">Send your model. We print it and deliver it.</span>
          </span>
          <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0" />
        </Link>
      </div>
    </section>
  );
}
