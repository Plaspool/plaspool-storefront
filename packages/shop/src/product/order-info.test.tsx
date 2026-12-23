import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { OrderInfo } from "./order-info";
import type { RewardsProgram } from "../data/marketing";

/**
 * THE RETURNS COLUMN IS THE PROGRAMME'S, NOT THE SECTION'S.
 *
 * `OrderInfo` asks `getRewardsProgram()` and drops the whole column when the
 * answer is null, so pausing the programme from the admin takes the window
 * promise away with the award line. Both answers have to be rendered here: the
 * heading changes with them, and a test that only ever saw one of the two would
 * pass whichever way the source flipped.
 */

let mockProgram: RewardsProgram | null = null;

vi.mock("../data/marketing", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../data/marketing")>()),
  getRewardsProgram: async () => mockProgram,
}));

const PROGRAM: RewardsProgram = {
  name: "Spool Returns",
  pointsLabelSingular: "Spool Point",
  pointsLabelPlural: "Spool Points",
  unitLabelSingular: "spool",
  unitLabelPlural: "spools",
  minUnitsPerReturn: 50,
  pointsPerUnit: 1,
};

describe("OrderInfo", () => {
  it("omits returns copy while keeping delivery and payment", async () => {
    mockProgram = null;
    const html = renderToStaticMarkup(await OrderInfo({}));

    expect(html).toContain("Delivery and payment");
    expect(html).toContain("Delivery");
    expect(html).toContain("Payment");
    expect(html).not.toContain("Returns");
    expect(html).not.toContain("Unopened spools");
    expect(html).not.toContain("Return ");
  });

  it("adds the returns column, in the programme's own figures, when there is one", async () => {
    mockProgram = PROGRAM;
    const html = renderToStaticMarkup(await OrderInfo({}));

    expect(html).toContain("Delivery, returns and payment");
    expect(html).toContain("Returns");
    expect(html).toContain("Payment");
    expect(html).toContain("Unopened spools");
    expect(html).toContain("spools");
    expect(html).toContain("Spool Points");
  });
});
