import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { CartRemoveButton } from "./cart-remove-button";

/**
 * REMOVING A LINE IS A WRITE, AND A WRITE CAN BE SLOW.
 *
 * The quantity stepper already answers an in-flight write with a skeleton, and
 * the add controls with a spinner — but Remove only greyed out, which on a fast
 * machine reads as "nothing happened" and on a slow one as "broken". Both the
 * drawer and `/cart` render this one control, so the answer is identical in
 * both, and the line itself disappearing is the confirmation, not a second
 * spinner.
 */

const render = (props: Partial<Parameters<typeof CartRemoveButton>[0]> = {}) =>
  renderToStaticMarkup(
    <CartRemoveButton descriptor="pla-matte · black · 1 kg" onRemove={() => {}} {...props} />,
  );

describe("CartRemoveButton", () => {
  it("says Removing and spins while the write is in flight", () => {
    const html = render({ pending: true });
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("animate-spin");
    expect(html).toContain("motion-reduce:animate-none");
    expect(html).toContain("Removing");
    expect(html).toContain('disabled=""');
  });

  it("names the line it is removing, not just the verb", () => {
    expect(render()).toContain('aria-label="Remove pla-matte · black · 1 kg from cart"');
  });

  it("is a plain Remove when idle", () => {
    const html = render();
    expect(html).toContain("Remove");
    expect(html).not.toContain("Removing");
    expect(html).not.toContain("animate-spin");
    expect(html).not.toContain('aria-busy');
    expect(html).not.toContain('disabled=""');
  });
});
