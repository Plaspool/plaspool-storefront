import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ProductOffer } from "../data/marketing";

vi.mock("next/navigation", () => ({ usePathname: () => "/store/products/pla" }));

const { OfferNotice, offerPrice } = await import("./offer-notice");

const offer = (more: Partial<ProductOffer> = {}): ProductOffer => ({
  id: "dsc_1",
  key: "sale",
  title: "New year sale",
  line: "10% off. It comes off by itself at checkout.",
  state: "auto",
  percentBps: 1000,
  endsAt: null,
  ...more,
});
const html = (offers: ProductOffer[], currency = "NGN") =>
  renderToStaticMarkup(
    <OfferNotice offers={offers} unitMinor={1_500_000} currency={currency} onClaimed={async () => undefined} />,
  );

describe("the offer notice", () => {
  it("names the offer and the price it leaves", () => {
    expect(html([offer()])).toContain("New year sale");
    expect(html([offer()])).toContain("₦13,500");
    expect(html([offer()])).not.toContain("<button");
  });

  it("has a Claim button only when it has to be claimed", () => {
    expect(html([offer({ state: "claim" })])).toContain("Claim</button>");
  });

  it("draws nothing without an offer, and no price in another currency", () => {
    expect(html([])).toBe("");
    expect(html([offer()], "USD")).not.toContain("each with this offer");
  });

  it("works out no price unless it is a plain percentage that applies by itself", () => {
    expect(offerPrice(1000, offer({ percentBps: null }))).toBeNull();
    expect(offerPrice(1000, offer({ state: "choose" }))).toBeNull();
    expect(offerPrice(1000, offer())).toBe(900);
  });
});
