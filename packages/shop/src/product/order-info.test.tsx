import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { OrderInfo } from "./order-info";
import { getRewardsProgram } from "../data/marketing";

vi.mock("../data/marketing", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../data/marketing")>()),
  getRewardsProgram: vi.fn(async () => ({
    name: "Spool Returns",
    pointsLabelSingular: "Spool Point",
    pointsLabelPlural: "Spool Points",
    unitLabelSingular: "spool",
    unitLabelPlural: "spools",
    minUnitsPerReturn: 50,
    pointsPerUnit: 1,
  })),
}));

beforeEach(() => vi.clearAllMocks());

describe("OrderInfo", () => {
  it("omits returns copy while keeping delivery and payment", async () => {
    const html = renderToStaticMarkup(await OrderInfo({}));

    expect(html).toContain("Delivery and payment");
    expect(html).toContain("Delivery");
    expect(html).toContain("Payment");
    expect(html).not.toContain("Returns");
    expect(html).not.toContain("Unopened spools");
    expect(html).not.toContain("Return ");
    expect(getRewardsProgram).not.toHaveBeenCalled();
  });
});
