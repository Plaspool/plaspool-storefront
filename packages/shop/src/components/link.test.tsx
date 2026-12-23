import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { Link } from "./link";

/**
 * THE SHOP'S OWN `<Link>` OWES THE CLICKER AN ANSWER.
 *
 * Prefetch is off (see the header in `link.tsx`), so every internal click is a
 * fetch before it is a paint. The breadcrumb already shows a pulse while its
 * navigation is pending; this is the same treatment, one level down, so product
 * cards, category links, footer links, banner CTAs and the Checkout button all
 * answer the click without a blanket `loading.tsx` — which would turn the
 * `notFound()` pages into 200s (see `breadcrumb.tsx` for why the fix lives on
 * the link, not the route).
 */

const linkStatus = vi.hoisted(() => ({ pending: false }));

vi.mock("next/link", () => ({
  default: ({ prefetch: _prefetch, ...props }: import("react").ComponentProps<"a"> & { prefetch?: boolean }) => (
    <a {...props} />
  ),
  useLinkStatus: () => linkStatus,
}));

vi.mock("next/navigation", () => {
  const usePathname = () => "/store";
  return { usePathname };
});

function renderLink() {
  return renderToStaticMarkup(
    <Link href="/store/all">View all</Link>,
  );
}

afterEach(() => {
  linkStatus.pending = false;
});

describe("Link navigation feedback", () => {
  it("pulses the link label while its navigation is pending", () => {
    linkStatus.pending = true;
    const html = renderLink();

    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("animate-pulse");
    expect(html).toContain("text-transparent");
    expect(html).toContain("motion-reduce:animate-none");
    expect(html).toContain("View all");
  });

  it("renders the label untouched when navigation is idle", () => {
    const html = renderLink();

    expect(html).not.toContain("animate-pulse");
    expect(html).not.toContain("aria-busy");
    expect(html).toContain(">View all</a>");
  });
});
