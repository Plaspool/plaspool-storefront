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
export default function Footer({ showPrints = false }: { showPrints?: boolean }) {
  return (
    <footer className="bg-brand text-brand-ink py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-4 gap-8">
          <div className="space-y-4 flex flex-col items-start">
            <div className="flex items-center space-x-2">
              <BrandLogo variant="lockup" tone="dark" className="h-8" />
            </div>
                          {/* <svg xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" width="48" height="48" viewBox="0 0 48 48">
<path fill="#212121" fill-rule="evenodd" d="M10.904,6h26.191C39.804,6,42,8.196,42,10.904v26.191 C42,39.804,39.804,42,37.096,42H10.904C8.196,42,6,39.804,6,37.096V10.904C6,8.196,8.196,6,10.904,6z" clip-rule="evenodd"></path><path fill="#ec407a" fill-rule="evenodd" d="M29.208,20.607c1.576,1.126,3.507,1.788,5.592,1.788v-4.011 c-0.395,0-0.788-0.041-1.174-0.123v3.157c-2.085,0-4.015-0.663-5.592-1.788v8.184c0,4.094-3.321,7.413-7.417,7.413 c-1.528,0-2.949-0.462-4.129-1.254c1.347,1.376,3.225,2.23,5.303,2.23c4.096,0,7.417-3.319,7.417-7.413L29.208,20.607L29.208,20.607 z M30.657,16.561c-0.805-0.879-1.334-2.016-1.449-3.273v-0.516h-1.113C28.375,14.369,29.331,15.734,30.657,16.561L30.657,16.561z M19.079,30.832c-0.45-0.59-0.693-1.311-0.692-2.053c0-1.873,1.519-3.391,3.393-3.391c0.349,0,0.696,0.053,1.029,0.159v-4.1 c-0.389-0.053-0.781-0.076-1.174-0.068v3.191c-0.333-0.106-0.68-0.159-1.03-0.159c-1.874,0-3.393,1.518-3.393,3.391 C17.213,29.127,17.972,30.274,19.079,30.832z" clip-rule="evenodd"></path><path fill="#fff" fill-rule="evenodd" d="M28.034,19.63c1.576,1.126,3.507,1.788,5.592,1.788v-3.157 c-1.164-0.248-2.194-0.856-2.969-1.701c-1.326-0.827-2.281-2.191-2.561-3.788h-2.923v16.018c-0.007,1.867-1.523,3.379-3.393,3.379 c-1.102,0-2.081-0.525-2.701-1.338c-1.107-0.558-1.866-1.705-1.866-3.029c0-1.873,1.519-3.391,3.393-3.391 c0.359,0,0.705,0.056,1.03,0.159V21.38c-4.024,0.083-7.26,3.369-7.26,7.411c0,2.018,0.806,3.847,2.114,5.183 c1.18,0.792,2.601,1.254,4.129,1.254c4.096,0,7.417-3.319,7.417-7.413L28.034,19.63L28.034,19.63z" clip-rule="evenodd"></path><path fill="#81d4fa" fill-rule="evenodd" d="M33.626,18.262v-0.854c-1.05,0.002-2.078-0.292-2.969-0.848 C31.445,17.423,32.483,18.018,33.626,18.262z M28.095,12.772c-0.027-0.153-0.047-0.306-0.061-0.461v-0.516h-4.036v16.019 c-0.006,1.867-1.523,3.379-3.393,3.379c-0.549,0-1.067-0.13-1.526-0.362c0.62,0.813,1.599,1.338,2.701,1.338 c1.87,0,3.386-1.512,3.393-3.379V12.772H28.095z M21.635,21.38v-0.909c-0.337-0.046-0.677-0.069-1.018-0.069 c-4.097,0-7.417,3.319-7.417,7.413c0,2.567,1.305,4.829,3.288,6.159c-1.308-1.336-2.114-3.165-2.114-5.183 C14.374,24.749,17.611,21.463,21.635,21.38z" clip-rule="evenodd"></path>
</svg> */}
          </div>
          <div className="space-y-4">
            <h4 className="font-semibold tracking-wide">Products</h4>
            <ul className="space-y-2 text-brand-line">
              <li>
                <Link href="/store" prefetch={false} className="hover:text-white font-mono text-sm">
                  PLA Filaments
                </Link>
              </li>
              <li>
                <Link href="/store" prefetch={false} className="hover:text-white font-mono text-sm">
                  Bulk Orders
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-4">
            <h4 className="font-semibold tracking-wide">Company</h4>
            <ul className="space-y-2 text-brand-line">
              <li>
                <Link href="/#about" className="hover:text-white font-mono text-sm">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/#products" className="hover:text-white font-mono text-sm">
                  Quality Standards
                </Link>
              </li>
              <li>
                <Link href="/#partnerships" className="hover:text-white font-mono text-sm">
                  Partnerships
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-4">
            <h4 className="font-semibold tracking-wide">Support</h4>
            <ul className="space-y-2 text-brand-line">
              <li>
                <Link href="/contact" className="hover:text-white font-mono text-sm">
                  Contact Us
                </Link>
              </li>
              {showPrints && (
                <li>
                  <Link href="/3d-printing" className="hover:text-white font-mono text-sm">
                    3D printing
                  </Link>
                </li>
              )}
              <li>
                <Link href="/assistant" className="hover:text-white font-mono text-sm">
                  AI assistant
                </Link>
              </li>
              <li>
                <Link href="/educators" className="hover:text-white font-mono text-sm">
                  For educators
                </Link>
              </li>
              <li>
                <Link href="/affiliates" className="hover:text-white font-mono text-sm">
                  Affiliates
                </Link>
              </li>
              {/* TEMPORARILY HIDDEN with the `/shipping` route itself — the
                  policy page is not legible and 404s until it is redesigned.
                  See `apps/storefront/app/(site)/shipping/page.tsx`. */}
              {/* <li>
                <Link href="/shipping" className="hover:text-white font-mono text-sm">
                  Shipping Info
                </Link>
              </li> */}
              <li>
                <Link href="/privacy" className="hover:text-white font-mono text-sm">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white font-mono text-sm">
                  Terms of service
                </Link>
              </li>
              <li>
                <CookiePreferencesButton className="hover:text-white font-mono text-sm" />
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-brand-line mt-12 pt-8 text-center text-brand-line">
          <p className="font-mono text-sm">
            &copy; 2025 PlaSpool. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
