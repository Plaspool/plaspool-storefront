import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { OrderInfo } from "./order-info";
import type { RewardsProgram } from "../data/marketing";

const PROGRAM: RewardsProgram = {
  name: "Return Credits",
  pointsLabelSingular: "credit",
  pointsLabelPlural: "credits",
  unitLabelSingular: "reel",
  unitLabelPlural: "reels",
  minUnitsPerReturn: 40,
  pointsPerUnit: 2,
};

const realFetch = globalThis.fetch;

const answering = (program: RewardsProgram | null) => {
  globalThis.fetch = vi.fn(
    async () => new Response(JSON.stringify({ program }), { status: 200 }),
  ) as unknown as typeof fetch;
};

describe("OrderInfo", () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it("omits returns copy while keeping delivery and payment", async () => {
    answering(null);
    const html = renderToStaticMarkup(await OrderInfo({}));

    expect(html).toContain("Delivery and payment");
    expect(html).toContain("Delivery");
    expect(html).toContain("Payment");
    expect(html).not.toContain("Returns");
    expect(html).not.toContain("Unopened spools");
    expect(html).not.toContain("Return ");
  });

  it("adds the returns column, in the programme's own figures, when there is one", async () => {
    answering(PROGRAM);
    const html = renderToStaticMarkup(await OrderInfo({}));

    expect(html).toContain("Delivery, returns and payment");
    expect(html).toContain("Returns");
    expect(html).toContain("Payment");
    expect(html).toContain("reels");
    expect(html).toContain("credits");
    expect(html).toContain("80");
  });
});
