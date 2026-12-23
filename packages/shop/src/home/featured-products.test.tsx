import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { FeaturedProducts } from "./featured-products";
import { CartProvider } from "../cart/cart-context";
import type { CurrencyCode } from "../data/currency-config";

vi.mock("next/navigation", () => ({ usePathname: () => "/store" }));
vi.mock("next/link", () => ({
  default: ({ prefetch: _prefetch, ...props }: import("react").ComponentProps<"a"> & { prefetch?: boolean }) => <a {...props} />,
  useLinkStatus: () => ({ pending: false }),
}));

function product(category: string, index: number) {
  return {
    id: `prd_${category}_${index}`, slug: `${category}-${index}`, title: `${category} ${index}`,
    description: null, status: "active", category, tags: [],
    coverImageUrl: null, imageUrls: [], publishedAt: 1786794051289,
    variants: [{
      id: `var_${category}_${index}`, sku: `SKU-${category}-${index}`,
      optionValues: { Colour: "Black", Weight: "1 kg" }, position: 0,
      weightGrams: null, status: "active", colorHex: "#111111",
      price: { amount: 2300000, currency: "NGN" }, available: 4,
      backorderable: false, imageUrl: null,
    }],
  };
}

async function featured(filament: number, printers: number, other = 0, currency?: CurrencyCode) {
  const items = [
    ...Array.from({ length: filament }, (_, i) => product("Filament", i)),
    ...Array.from({ length: printers }, (_, i) => product("Printers", i)),
    ...Array.from({ length: other }, (_, i) => product("Accessories", i)),
  ];
  vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
    const path = String(input);
    const body = path.includes("/api/shop/products")
      ? { items }
      : path.includes("/api/shop/categories")
        ? { items: ["Filament", "Printers", "Accessories"].map((name) => ({
          slug: name.toLowerCase(), name, blurb: "", accentHex: null, position: 0, count: 0,
        })) }
        : {};
    return new Response(JSON.stringify(body), { status: 200 });
  }));
  return renderToStaticMarkup(
    <CartProvider catalog={[]}>
      {await FeaturedProducts({ currency })}
    </CartProvider>,
  );
}

function section(html: string, id: string) {
  return html.match(new RegExp(`<section aria-labelledby="${id}"[\\s\\S]*?<\\/section>`))?.[0] ?? "";
}

function cards(html: string) {
  return [...html.matchAll(/href="\/store\/products\/([^\"]+)"/g)].map((match) => match[1]);
}

afterEach(() => vi.unstubAllGlobals());

describe("compact featured products", () => {
  it.each([[1, 1], [3, 1], [0, 4]])("combines %i filament and %i printers into Featured items", async (filament, printers) => {
    const html = await featured(filament, printers);
    expect(html).toContain("Featured items</h2>");
    expect(html).not.toContain("Featured spools");
    expect(html).not.toContain("Featured filament</h2>");
    expect(html).not.toContain("Featured printers</h2>");
    expect(cards(html)).toHaveLength(filament + printers);
    expect(html).toContain('href="/store/all"');
  });

  it("splits five combined products into their own categories", async () => {
    const html = await featured(3, 2);
    const filament = section(html, "shop-featured-filament");
    const printers = section(html, "shop-featured-printers");
    expect(filament).toContain("Featured filament</h2>");
    expect(printers).toContain("Featured printers</h2>");
    expect(cards(filament)).toEqual(["Filament-0", "Filament-1", "Filament-2"]);
    expect(cards(printers)).toEqual(["Printers-0", "Printers-1"]);
    expect(filament).toContain('href="/store/filament"');
    expect(printers).toContain('href="/store/printers"');
    expect(html).not.toContain("Featured items</h2>");
  });

  it("caps each category at four while preserving catalogue order", async () => {
    const html = await featured(6, 5);
    expect(cards(section(html, "shop-featured-filament"))).toEqual(["Filament-0", "Filament-1", "Filament-2", "Filament-3"]);
    expect(cards(section(html, "shop-featured-printers"))).toEqual(["Printers-0", "Printers-1", "Printers-2", "Printers-3"]);
  });

  it("does not render an empty category", async () => {
    const html = await featured(5, 0);
    expect(html).toContain("Featured filament</h2>");
    expect(html).not.toContain("Featured printers</h2>");
    expect(cards(html)).toHaveLength(4);
  });

  it("does not use other categories to trigger a filament and printer split", async () => {
    const html = await featured(2, 1, 3);
    expect(html).toContain("Featured items</h2>");
    expect(cards(html)).toHaveLength(4);
  });

  it("shows no featured section when the catalogue is empty", async () => {
    expect(await featured(0, 0)).toBe("");
  });

  it("loads the featured selection in the requested currency", async () => {
    await featured(3, 2, 0, "USD");
    const urls = vi.mocked(fetch).mock.calls.map(([url]) => String(url));
    expect(urls.some((url) => url.endsWith("/api/shop/products?currency=USD"))).toBe(true);
  });
});
