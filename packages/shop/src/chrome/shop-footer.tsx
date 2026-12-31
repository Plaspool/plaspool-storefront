import type { ReactNode } from "react";
import { Link } from "../components/link";
import { cn } from "@plaspool/ui";
import { BrandLogo } from "@plaspool/brand";

import { listActiveCategories } from "../data/catalog";
import { PAYMENT_METHODS } from "../data/config";
import { affiliatesOpen } from "../affiliates/affiliates-page";
import { printsVisible } from "../prints/launch";

/**
 * The shop's footer. Dark chrome — the one place brand navy inverts to
 * `slate-900` — with the six categories, the handful of policy and company
 * links the store has today, and the payment methods as small mono chips.
 *
 * "Delivery" and "Returns" both point at `/shipping`, the one policy page
 * that covers both topics; there is no separate route for either yet.
 * "About" points at the marketing site's `/#about`, the same anchor the
 * marketing nav itself uses. Every link that means "the shop" points at
 * `/store`, never `/shop`, which is the noindex splash gateway.
 */

/* The ring is white, not `ring-brand`: brand navy (#231c50) on slate-900
   (#0f172a) is invisible, and a focus ring you cannot see is not a focus ring.
   Explicit `white` rather than `brand-ink`, because `--brand-ink` inverts to
   navy in dark mode while this footer's ground stays slate-900 in both themes
   — the token would put the ring back where it started. White matches the
   text this footer already sets. */
const FOOTER_LINK_FOCUS =
  "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900";

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-wide text-white/50">
        {title}
      </h2>
      <ul className="mt-2">{children}</ul>
    </div>
  );
}

/**
 * `className` lands on the `<li>`, not on the anchor — the only caller that
 * passes one is the Blog link passing `pwa-hide`, and hiding the anchor alone
 * would leave its list item behind as a gap in the column.
 */
function FooterLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <li className={className}>
      <Link
        href={href}
        className={cn(
          "inline-block py-1.5 text-sm text-white/70 underline-offset-4 transition-colors hover:text-white hover:underline motion-reduce:transition-none",
          FOOTER_LINK_FOCUS,
        )}
      >
        {children}
      </Link>
    </li>
  );
}

export async function ShopFooter() {
  const [categories, showPrints, showAffiliates] = await Promise.all([
    listActiveCategories(),
    printsVisible(),
    affiliatesOpen(),
  ]);
  const year = new Date().getFullYear();

  return (
    <footer data-print-hide className="bg-brand text-brand-ink">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
          <div className="col-span-full lg:col-span-1">
            <Link
              href="/store"
              aria-label="PlaSpool store home"
              className={cn("inline-block", FOOTER_LINK_FOCUS)}
            >
              <BrandLogo variant="lockup" tone="dark" className="h-7 w-auto" />
            </Link>
          </div>

          <FooterColumn title="Shop">
            {categories.map((category) => (
              <FooterLink key={category.slug} href={`/store/${category.slug}`}>
                {category.name}
              </FooterLink>
            ))}
            {showPrints && <FooterLink href="/3d-printing">3D printing</FooterLink>}
          </FooterColumn>

          <FooterColumn title="Help">
            {/* TEMPORARILY HIDDEN with the `/shipping` route itself — the
                policy page is not legible and 404s until it is redesigned.
                See `apps/storefront/app/(site)/shipping/page.tsx`. */}
            {/* <FooterLink href="/shipping">Delivery</FooterLink> */}
            {/* <FooterLink href="/shipping">Returns</FooterLink> */}
            <FooterLink href="/contact">Contact</FooterLink>
            <FooterLink href="/assistant">AI assistant</FooterLink>
          </FooterColumn>

          <FooterColumn title="Join us">
            {showAffiliates && <FooterLink href="/affiliates">Affiliates</FooterLink>}
            <FooterLink href="/educators">Educators</FooterLink>
          </FooterColumn>

          <FooterColumn title="Company">
            <FooterLink href="/#about">About</FooterLink>
            {/* The website's, not the shop's. Hidden in the installed app —
                see `.pwa-hide` in `globals.css`. */}
            <FooterLink href="/posts" className="pwa-hide">
              Blog
            </FooterLink>
          </FooterColumn>
        </div>

        <div className="mt-8 flex flex-col gap-5 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <ul aria-label="Payment methods" className="flex flex-wrap gap-2 sm:order-last">
            {PAYMENT_METHODS.map((method) => (
              <li
                key={method}
                className="rounded border border-white/15 px-2.5 py-1 font-mono text-xs text-white/80"
              >
                {method}
              </li>
            ))}
          </ul>
          <p className="text-xs text-white/60">© {year} PlaSpool. Made in Nigeria.</p>
        </div>
      </div>
    </footer>
  );
}
