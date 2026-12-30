"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import * as CookieConsent from "vanilla-cookieconsent";

import { ADS_READY_EVENT, GOOGLE_ADS_ID } from "@plaspool/shop";

const GA_ID = "G-40STPM61PP";

/* A review link carries its own key, which must not reach a page view. */
const SETUP = `
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){dataLayer.push(arguments);};
  gtag('js', new Date());
  var pageUrl = new URL(window.location.href);
  pageUrl.searchParams.delete('token');
  pageUrl.pathname = pageUrl.pathname.replace(/^\\/r\\/.+/, '/r');
  var pageOptions = pageUrl.href === window.location.href ? {} : { page_location: pageUrl.href };
`;

/** Google Analytics and Google Ads, each loaded only once its own cookie choice is accepted. */
export function GoogleAnalytics() {
  const [allowed, setAllowed] = useState({ analytics: false, ads: false });

  useEffect(() => {
    const check = () =>
      setAllowed({
        analytics: CookieConsent.acceptedCategory("analytics"),
        /* Orders placed on staging must not count as sales. */
        ads: CookieConsent.acceptedCategory("ads") && /^(www\.)?plaspool\.com$/.test(window.location.hostname),
      });
    check();
    window.addEventListener("cc:onConsent", check);
    window.addEventListener("cc:onChange", check);
    return () => {
      window.removeEventListener("cc:onConsent", check);
      window.removeEventListener("cc:onChange", check);
    };
  }, []);

  if (!allowed.analytics && !allowed.ads) return null;

  return (
    <>
      <Script
        id="gtag-js"
        src={`https://www.googletagmanager.com/gtag/js?id=${allowed.analytics ? GA_ID : GOOGLE_ADS_ID}`}
        strategy="afterInteractive"
      />
      {allowed.analytics && (
        <Script id="ga4-init" strategy="afterInteractive">
          {`(function(){${SETUP} gtag('config', '${GA_ID}', pageOptions); })();`}
        </Script>
      )}
      {allowed.ads && (
        <Script id="google-ads-init" strategy="afterInteractive">
          {`(function(){${SETUP} gtag('config', '${GOOGLE_ADS_ID}', pageOptions); window.plaspoolAdsReady = true; window.dispatchEvent(new Event('${ADS_READY_EVENT}')); })();`}
        </Script>
      )}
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
