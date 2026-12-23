import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { usePathname } from "next/navigation";

import { ShopNav, SearchSubmitButton } from "./shop-nav";
import { CartProvider } from "../cart/cart-context";
import { NAIRA_ONLY } from "../data/currency-config";
import type { Category } from "../data/types";

vi.mock("@plaspool/ui", async (importOriginal) => ({
  ...await importOriginal<typeof import("@plaspool/ui")>(),
  Sheet: () => null,
}));

vi.mock("../account/account-menu", () => ({ AccountMenu: () => null }));
vi.mock("@plaspool/brand", () => ({ BrandLogo: () => null }));

vi.mock("next/link", () => ({
  default: ({ prefetch: _prefetch, ...props }: import("react").ComponentProps<"a"> & { prefetch?: boolean }) => <a {...props} />,
  useLinkStatus: () => ({ pending: false }),
}));

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(() => "/store"),
  useRouter: () => ({ push() {}, replace() {}, refresh() {} }),
}));

const categories: Category[] = [
  { slug: "filament", name: "Filament", blurb: "", accentHex: "#231C50", productCount: 3 },
  { slug: "printers", name: "Printers", blurb: "", accentHex: "#231C50", productCount: 2 },
];

function header(pathname: string | null, available = categories) {
  vi.mocked(usePathname as () => string | null).mockReturnValue(pathname);
  return renderToStaticMarkup(
    <CartProvider catalog={[]}>
      <ShopNav
        categories={available}
        productCategories={{ "pla-basic": "filament", "bambu-a1": "printers" }}
        currencyConfig={NAIRA_ONLY}
      />
    </CartProvider>,
  );
}

function navigation(pathname: string | null, available = categories) {
  return header(pathname, available).match(/<nav aria-label="Shop categories"[\s\S]*?<\/nav>/)?.[0] ?? "";
}

afterEach(() => vi.clearAllMocks());

describe("active category beside the store logo", () => {
  it("labels the header search for all products", () => {
    const html = header("/store");
    expect(html).toContain('placeholder="Search products"');
    expect(html).not.toContain('placeholder="Search filament"');
  });

  it.each(["/store", "/store/all", "/cart", "/checkout", "/store/unknown", null])(
    "shows no category for %s",
    (pathname) => expect(navigation(pathname)).toBe(""),
  );

  it("shows only the category being browsed", () => {
    const html = navigation("/store/filament");
    expect(html).toContain(">Filament</a>");
    expect(html).not.toContain(">Printers</a>");
  });

  it("resolves a product's category from the catalogue", () => {
    const html = navigation("/store/products/bambu-a1");
    expect(html).toContain(">Printers</a>");
    expect(html).not.toContain(">Filament</a>");
  });

  it("does not guess a category for an unknown product", () => {
    expect(navigation("/store/products/missing")).toBe("");
  });

  it("preserves the currency tree when showing the current category", () => {
    const html = navigation("/usd/store/filament");
    expect(html).toContain('href="/usd/store/filament"');
    expect(html).not.toContain(">Printers</a>");
  });

  it("shows no category while the category list is empty", () => {
    expect(navigation("/store/filament", [])).toBe("");
  });
});

/**
 * THE HEADER SEARCH IS A NATIVE GET FORM — a full document navigation, which
 * no `useLinkStatus()` covers. The submit button is the only control in sight
 * when the shopper presses it, so it carries the answer: spinner and lock from
 * the moment the form starts submitting until the browser paints the results.
 * Extracted and exported for the same reason as `CART_GRID`: the state lives in
 * `useState`, which `renderToStaticMarkup` cannot flip, so the test renders the
 * presentational half directly.
 */
describe("header search submit feedback", () => {
  it("spins and locks while the search navigation is in flight", () => {
    const html = renderToStaticMarkup(<SearchSubmitButton submitting />);
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("animate-spin");
    expect(html).toContain("motion-reduce:animate-none");
    expect(html).toContain('disabled=""');
    expect(html).toContain("Searching");
  });

  it("shows the plain search icon when idle", () => {
    const html = renderToStaticMarkup(<SearchSubmitButton submitting={false} />);
    expect(html).not.toContain("animate-spin");
    expect(html).not.toContain('aria-busy');
    expect(html).not.toContain('disabled=""');
  });
});
