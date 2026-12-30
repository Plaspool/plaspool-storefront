"use client";

import { useEffect } from "react";
import * as CookieConsent from "vanilla-cookieconsent";

import { ADS_READY_EVENT, GOOGLE_ADS_ID } from "@plaspool/shop";

const GA_ID = "G-40STPM61PP";

type TagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  plaspoolAdsReady?: boolean;
};

function gtag(...args: unknown[]): void {
  const w = window as TagWindow;
  w.dataLayer ??= [];
  /* Google's script only reads the `arguments` object, not an array. */
  w.gtag ??= function () {
    w.dataLayer!.push(arguments);
  };
  w.gtag(...args);
}

function loadTag(id: string): void {
  if (document.getElementById("gtag-js")) return;
  const script = document.createElement("script");
  script.id = "gtag-js";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.append(script);
}

/* A review link carries its own key, which must not reach a page view. */
function pageOptions(): { page_location?: string } {
  const url = scrubTokenParam(window.location.href);
  return url === window.location.href ? {} : { page_location: url };
}

function adConsent(granted: boolean, analytics: boolean) {
  const ads = granted ? "granted" : "denied";
  return {
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
    analytics_storage: analytics ? "granted" : "denied",
  };
}

/**
 * The Google Ads tag loads for everyone, with its cookies off until they are accepted.
 * Google Analytics loads only once its own cookie choice is accepted.
 */
export function GoogleAnalytics() {
  useEffect(() => {
    /* Orders placed on staging must not count as sales. */
    const live = /^(www\.)?plaspool\.com$/.test(window.location.hostname);
    let analyticsOn = false;
    let started = false;
    const start = () => {
      if (!started) gtag("js", new Date());
      started = true;
    };
    const check = () => {
      const analytics = CookieConsent.acceptedCategory("analytics");
      gtag("consent", "update", adConsent(CookieConsent.acceptedCategory("ads"), analytics));
      if (!analytics || analyticsOn) return;
      analyticsOn = true;
      start();
      gtag("config", GA_ID, pageOptions());
      loadTag(GA_ID);
    };

    gtag("consent", "default", { ...adConsent(false, false), wait_for_update: 500 });
    check();
    if (live) {
      start();
      gtag("config", GOOGLE_ADS_ID, pageOptions());
      loadTag(GOOGLE_ADS_ID);
      (window as TagWindow).plaspoolAdsReady = true;
      window.dispatchEvent(new Event(ADS_READY_EVENT));
    }
    window.addEventListener("cc:onConsent", check);
    window.addEventListener("cc:onChange", check);
    return () => {
      window.removeEventListener("cc:onConsent", check);
      window.removeEventListener("cc:onChange", check);
    };
  }, []);

  return null;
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
