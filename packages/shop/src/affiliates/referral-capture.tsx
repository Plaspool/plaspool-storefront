"use client";

import * as React from "react";
import { saveReferral } from "../data/referral";

/** Remembers the affiliate whose link opened the site. The latest link wins. */
export function ReferralCapture() {
  React.useEffect(() => saveReferral(new URLSearchParams(window.location.search).get("ref")), []);
  return null;
}
