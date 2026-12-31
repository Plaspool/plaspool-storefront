import type { ReactNode } from "react";

import { CatalogueDownError, listActiveCategories, readCatalogue } from "../data/catalog";
import { readCurrencyConfig } from "../data/currency-config";
import { CartProvider } from "../cart/cart-context";
import { CartDrawer } from "../cart/cart-drawer";
import { AnnouncementBar } from "./announcement-bar";
import { AnnouncementPopup } from "./announcement-popup";
import { HeardFromReminder } from "../checkout/heard-from-reminder";
import { affiliatesOpen } from "../affiliates/affiliates-page";
import { printsVisible } from "../prints/launch";
import { LiveRefresh } from "./live-refresh";
import { ShopFooter } from "./shop-footer";
import { ShopNav } from "./shop-nav";
import { StoreMaintenance } from "./store-maintenance";

/**
 * The shop's chrome, composed once around every `(shop)` route: the
 * announcement bar, the nav, whatever page is mounted as `children`, the
 * footer, and the one cart drawer for the whole store.
 *
 * `CartProvider` wraps all of it because `ShopNav` reads the live cart count
 * for its badge, and `CartDrawer` needs the same context to open from
 * wherever `useCart().open()` is called.
 *
 * A server component itself — nothing here holds state of its own, so the client
 * boundary stays pushed down into `ShopNav`, `CartProvider` and `CartDrawer`,
 * the three pieces that actually need it.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * AND IT IS NOW THE ONE PLACE THAT FETCHES FOR ALL THREE.
 *
 * `ShopNav` needs categories and `CartProvider` needs the catalogue, and both
 * are client components that cannot `await` either. Before the commerce API
 * landed they simply called the seam, because it was a synchronous read of a
 * local array; now the shell reads once on the server and passes the results
 * down.
 *
 * The alternative — each fetching for itself in the browser — would put the nav
 * behind a round trip the server had already made, and would need CORS on
 * catalogue endpoints that have no reason to allow it.
 *
 * `Promise.all`, because the two are independent. Both are cached
 * (`CATALOG_LIST_REVALIDATE`) and neither throws, so a catalogue API having a
 * bad day gives an empty nav and an unresolvable cart rather than a 500 on every
 * route in the shop.
 *
 * WHAT CROSSES INTO THE CLIENT IS A PROJECTION. Only the five fields the cart's
 * arithmetic and drawer read — see `CartCatalogEntry`. The full `Product`
 * carries a description document each, and serialising the whole catalogue into
 * every shop page's payload to price a cart nobody has opened is a cost paid on
 * each navigation.
 * ═══════════════════════════════════════════════════════════════════════════
 */
export interface ShopShellProps {
  children: ReactNode;
}

export async function ShopShell({ children }: ShopShellProps) {
  /* THE CURRENCY CONFIG JOINS THE SAME `Promise.all` for the same reason the
     other two are here: `ShopNav` is a client component and cannot await it,
     and fetching it in the browser would put the header behind a round trip
     the server had already made. It never throws and answers naira-only for
     every failure, so the switcher simply does not render — which is also what
     it does today, because the endpoint is not deployed. */
  const [categories, catalogue, currencyConfig, showPrints, showAffiliates] = await Promise.all([
    listActiveCategories(),
    readCatalogue(),
    readCurrencyConfig(),
    printsVisible(),
    affiliatesOpen(),
  ]);
  /* A throw keeps the last good copy of a cached page. A build has none to keep. */
  if (!catalogue.reachable && process.env.NEXT_PHASE !== "phase-production-build") throw new CatalogueDownError();
  const products = catalogue.products;
  const productCategories = Object.fromEntries(products.map((product) => [product.slug, product.categorySlug]));
  const catalog = products.map((product) => ({
    slug: product.slug,
    name: product.name,
    colours: product.colours,
    sizes: product.sizes,
    bulkTiers: product.bulkTiers,
    /* So a basket row can show the photograph the shop uploaded rather than a
       drawing of it. Per-colour pictures ride on `colours`; this backs up a
       colour nobody has photographed. */
    coverImageUrl: product.coverImageUrl,
    /* The bridge between the two models: a UI row is (product, colour, size),
       an API line is one variant id. Without this the drawer could render a
       basket it had no way to modify. */
    variantIds: product.variantIds,
    /* WHAT THE CART NEEDS OFF THIS IS `backorderable`, NOT THE COUNT. A cart
       line quotes its own `inStock` live on every read; this catalogue is ISR
       cached for up to an hour, so its number is the staler of the two and
       `maxQtyForLine` deliberately ignores it. The FLAG is the half a cart line
       does not carry at all, and it is the half that almost never changes. */
    variantStock: product.variantStock,
    /* So checkout can word a stock refusal on a box line as a box. */
    boxMode: product.boxMode ?? null,
  }));

  return (
    /* The cart needs the currency because `POST /cart` writes it at CREATION
       and never again — see `createCart`. The provider mints the cart on the
       first add, so that is the moment the choice has to be in hand. */
    <CartProvider catalog={catalog} currencyConfig={currencyConfig}>
      {/*
        `has-[[data-cta-bar]]` reserves room for the product page's sticky buy
        bar — and only on the routes that render one.

        The bar is `position: fixed`, so it is outside flow and sits over
        whatever is at the bottom of the scroll. The page it belongs to cannot
        solve that alone: its own padding stops at the end of `<main>`, while
        the footer below is the shell's, so the last band of the footer stayed
        under the bar at full scroll — permanently unreadable, since there is
        no further to scroll.

        Reserving it here instead of on the page is what reaches the footer,
        and `:has()` is what keeps `/store` and the category pages from paying
        for a bar they never render. Height matches the bar: a 3rem button plus
        `py-3` either side plus the 2px stroke, rounded up, plus the iOS
        home-indicator inset the bar also pads itself by.
      */}
      <div className="flex min-h-screen flex-col has-[[data-cta-bar]]:pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        <AnnouncementBar />
        <ShopNav
          categories={categories}
          productCategories={productCategories}
          currencyConfig={currencyConfig}
          showPrints={showPrints}
          showAffiliates={showAffiliates}
        />
        {/* id/tabIndex: the root layout's skip link jumps here. Each route
            group owns its own <main>, so the shop supplies this one. */}
        <main id="content" tabIndex={-1} className="flex-1 focus:outline-none">
          {catalogue.reachable ? children : <StoreMaintenance />}
        </main>
        <ShopFooter />
      </div>
      <CartDrawer />
      {/* Beside the drawer rather than inside the shell's flow: both are
          fixed-position layers, and putting one in the column would make it a
          flex item that reserves height the page does not want. It reads no cart,
          so being inside `CartProvider` is incidental rather than required. */}
      <AnnouncementPopup />
      <HeardFromReminder />
      <LiveRefresh />
    </CartProvider>
  );
}
