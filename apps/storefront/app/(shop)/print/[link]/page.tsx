import type { Metadata } from "next";
import { PrintRequestPage, printsVisible } from "@plaspool/shop";

export const metadata: Metadata = {
  title: "Your 3D print",
  robots: { index: false },
  /* The link is the key to this page, so it must not travel in a Referer. */
  referrer: "no-referrer",
};

export default async function PrintPage({ params }: { params: Promise<{ link: string }> }) {
  return <PrintRequestPage link={(await params).link} showPrints={await printsVisible()} />;
}
