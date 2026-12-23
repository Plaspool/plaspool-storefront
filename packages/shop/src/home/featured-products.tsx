import { Link } from "../components/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@plaspool/ui";

import { listProducts } from "../data/catalog";
import type { CurrencyCode } from "../data/currency-config";
import { ProductGrid } from "../components/product-grid";

export async function FeaturedProducts({ currency }: { currency?: CurrencyCode } = {}) {
  const products = await listProducts(false, currency);
  if (products.length === 0) return null;

  const filament = products.filter((product) => product.categorySlug === "filament");
  const printers = products.filter((product) => product.categorySlug === "printers");
  const groups = filament.length + printers.length > 4
    ? [
      { id: "shop-featured-filament", title: "Featured filament", href: "/store/filament", products: filament.slice(0, 4) },
      { id: "shop-featured-printers", title: "Featured printers", href: "/store/printers", products: printers.slice(0, 4) },
    ].filter((group) => group.products.length > 0)
    : [{ id: "shop-featured", title: "Featured items", href: "/store/all", products: products.slice(0, 4) }];

  return (
    <>
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={group.id} className="border-b border-brand-line">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10 lg:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <h2
                id={group.id}
                className="text-xl font-semibold text-foreground sm:text-2xl"
              >
                {group.title}
              </h2>
              <Link
                href={group.href}
                aria-label={`View all ${group.title.replace("Featured ", "")}`}
                className={cn(
                  "group inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-brand",
                  "underline-offset-4 hover:underline",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                )}
              >
                View all
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>

            <ProductGrid products={group.products} className="mt-5 lg:grid-cols-4" />
          </div>
        </section>
      ))}
    </>
  );
}
