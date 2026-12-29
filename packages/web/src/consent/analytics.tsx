"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import * as CookieConsent from "vanilla-cookieconsent";

const GA_ID = "G-40STPM61PP";

/**
 * GA4, and NOT BEFORE CONSENT. The tag previously loaded from the root layout
 * on every page view regardless of choice, which is the thing a consent banner
 * exists to prevent.
 *
 * Expect reported analytics volume to fall once this ships. That is the correct
 * behaviour, not a regression.
 */
export function GoogleAnalytics() {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const check = () => setAllowed(CookieConsent.acceptedCategory("analytics"));
    check();
    window.addEventListener("cc:onConsent", check);
    window.addEventListener("cc:onChange", check);
    return () => {
      window.removeEventListener("cc:onConsent", check);
      window.removeEventListener("cc:onChange", check);
    };
  }, []);

  if (!allowed) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          /* A review link carries its own key, which must not reach a page view. */
          var pageUrl = new URL(window.location.href);
          pageUrl.searchParams.delete('token');
          pageUrl.pathname = pageUrl.pathname.replace(/^\\/r\\/.+/, '/r');
          gtag('config', '${GA_ID}', pageUrl.href === window.location.href ? {} : { page_location: pageUrl.href });
        `}
      </Script>
    </>
  );
}

/** A URL without the key a review link carries, in `?token=` or after `/r/`. */
export function scrubTokenParam(url: string): string {
  try {
    const parsed = new URL(url);
    if (!parsed.searchParams.has("token") && !parsed.pathname.startsWith("/r/")) return url;
    parsed.searchParams.delete("token");
    parsed.pathname = parsed.pathname.replace(/^\/r\/.+/, "/r");
    return parsed.toString();
  } catch {
    return url;
  }
}
