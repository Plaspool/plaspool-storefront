import type { ReactNode } from "react"
import Link from "next/link"
import { BrandLogo } from "@plaspool/brand"
// Extracted client component: keeps this footer a server component.
import { CookiePreferencesButton } from "../consent/preferences-button"

/*
 * `text-brand-line` for the secondary text, NOT `text-muted-foreground`.
 *
 * This footer is the dark brand fill, and `--muted-foreground` is tuned as grey
 * on a LIGHT page: against `--brand-accent` it measures 2.78:1, under AA's 4.5.
 * The ramp's light step is the muted tone that belongs on a dark surface. The
 * migration off `text-slate-400` mapped it the other way and made these links
 * unreadable — the one place a blanket colour rename could not be blanket.
 */
const LINK = "inline-block py-1.5 font-mono text-sm hover:text-white"

function Column({ title, links }: { title: string; links: [label: string, href: string][] }) {
  return (
    <div>
      <h4 className="font-semibold tracking-wide">{title}</h4>
      <ul className="mt-2 text-brand-line">
        {links.map(([label, href]) => (
          <li key={label}>
            <Link href={href} prefetch={href === "/store" ? false : undefined} className={LINK}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Legal({ children }: { children: ReactNode }) {
  return <li className="text-brand-line">{children}</li>
}

export default function Footer({
  showPrints = false,
  showAffiliates = false,
}: {
  showPrints?: boolean
  showAffiliates?: boolean
}) {
  return (
    <footer className="bg-brand text-brand-ink py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
          <div className="col-span-full lg:col-span-1">
            <BrandLogo variant="lockup" tone="dark" className="h-8" />
          </div>
          <Column
            title="Shop"
            links={[
              ["PLA filaments", "/store"],
              ["Bulk orders", "/store"],
              ...(showPrints ? [["3D printing", "/3d-printing"] as [string, string]] : []),
            ]}
          />
          <Column
            title="Help"
            links={[
              ["Contact", "/contact"],
              ["AI assistant", "/assistant"],
            ]}
          />
          <Column
            title="Join us"
            links={[
              ...(showAffiliates ? [["Affiliates", "/affiliates"] as [string, string]] : []),
              ["Educators", "/educators"],
              ["Partnerships", "/#partnerships"],
            ]}
          />
          <Column
            title="Company"
            links={[
              ["About", "/#about"],
              ["Quality", "/#products"],
            ]}
          />
        </div>
        {/* TEMPORARILY HIDDEN with the `/shipping` route itself — the policy
            page is not legible and 404s until it is redesigned. See
            `apps/storefront/app/(site)/shipping/page.tsx`. */}
        <div className="mt-8 flex flex-col gap-4 border-t border-white/15 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <ul className="flex flex-wrap gap-x-6 sm:order-last">
            <Legal>
              <Link href="/privacy" className={LINK}>
                Privacy
              </Link>
            </Legal>
            <Legal>
              <Link href="/terms" className={LINK}>
                Terms
              </Link>
            </Legal>
            <Legal>
              <CookiePreferencesButton className={LINK} />
            </Legal>
          </ul>
          <p className="font-mono text-xs text-brand-line">
            © {new Date().getFullYear()} PlaSpool. Made in Nigeria.
          </p>
        </div>
      </div>
    </footer>
  )
}
