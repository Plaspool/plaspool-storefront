import { describe, expect, it } from "vitest";

import { PAYMENT_METHODS } from "./config";

describe("the payment methods the store advertises", () => {
  it("no longer offers pay on delivery", () => {
    expect(PAYMENT_METHODS).not.toContain("Pay on delivery (Abuja)");
    expect(PAYMENT_METHODS.join(" ")).not.toMatch(/on delivery/i);
  });

  it("still names every method the payment provider actually takes", () => {
    expect(PAYMENT_METHODS).toContain("Card");
    expect(PAYMENT_METHODS).toContain("Bank transfer");
    expect(PAYMENT_METHODS).toContain("USSD");
  });
});
