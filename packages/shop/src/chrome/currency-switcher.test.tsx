import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { CurrencyOption } from "./currency-switcher";

/**
 * SWITCHING CURRENCY RUNS A SERVER CALL BEFORE THE NAVIGATION — the cart is
 * re-created in the new currency, and only then does the page move. Greying the
 * pair out said "something is happening" without saying WHICH currency was
 * asked for or that an answer is coming, so the requested chip now carries the
 * spinner and a status a screen reader hears.
 *
 * `CurrencyOption` is extracted and exported for the same reason as `CART_GRID`
 * and `SearchSubmitButton`: the pending half lives in `useState`, which
 * `renderToStaticMarkup` cannot flip, so the test renders the presentational
 * control directly.
 */

const render = (props: Partial<Parameters<typeof CurrencyOption>[0]> = {}) =>
  renderToStaticMarkup(
    <CurrencyOption code="USD" selected={false} onSelect={() => {}} {...props} />,
  );

describe("CurrencyOption feedback", () => {
  it("spins and announces while the requested currency is being set", () => {
    const html = render({ pending: true });
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("animate-spin");
    expect(html).toContain("motion-reduce:animate-none");
    expect(html).toContain("Switching to USD");
  });

  it("keeps the whole control locked while a switch is in flight", () => {
    expect(render({ pending: true, disabled: true })).toContain('disabled=""');
  });

  it("shows the symbol and code, not a spinner, when idle", () => {
    const html = render();
    expect(html).toContain("USD");
    expect(html).not.toContain("animate-spin");
    expect(html).not.toContain('aria-busy');
  });

  it("stays a radio in the currency group either way", () => {
    expect(render({ pending: true })).toContain('role="radio"');
  });
});
