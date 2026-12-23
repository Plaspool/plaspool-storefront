import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { Breadcrumb } from "./breadcrumb";

const linkStatus = vi.hoisted(() => ({ pending: false }));

vi.mock("next/link", () => ({
  default: ({ prefetch: _prefetch, ...props }: import("react").ComponentProps<"a"> & { prefetch?: boolean }) => (
    <a {...props} />
  ),
  useLinkStatus: () => linkStatus,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/store",
}));

const trail = [
  { label: "Home", href: "/" },
  { label: "Store", href: "/store" },
  { label: "Filament" },
];

function renderTrail() {
  return renderToStaticMarkup(<Breadcrumb trail={trail} />);
}

afterEach(() => {
  linkStatus.pending = false;
});

describe("Breadcrumb navigation feedback", () => {
  it("shows a skeleton on breadcrumb links while navigation is pending", () => {
    linkStatus.pending = true;
    const html = renderTrail();

    expect(html).toContain("animate-pulse");
    expect(html).toContain("text-transparent");
    expect(html).toContain("Loading Home");
    expect(html).toContain("Loading Store");
  });

  it("keeps breadcrumb labels solid when navigation is idle", () => {
    const html = renderTrail();

    expect(html).not.toContain("animate-pulse");
    expect(html).not.toContain("text-transparent");
    expect(html).not.toContain("Loading Home");
  });
});
