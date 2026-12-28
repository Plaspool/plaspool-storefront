import type { ApiCartLine } from "../data/cart-api";
import { isMysteryBox } from "../data/mystery-box";
import { variantDescriptor } from "./line-descriptor";
import type { LineSplit } from "./sellable";

/** One line the shop cannot sell as it stands. */
export interface CartIssue {
  lineId: string;
  kind: "short" | "sold_out" | "gone";
  name: string;
  /** `Black · 1kg`, or empty when the catalogue no longer knows the item. */
  variant: string;
  qty: number;
  left: number;
  /** The product page, when it still has another colour to offer. */
  otherColoursHref: string | null;
}

/** An API that does not send `backorderable` cannot be believed about
 *  `inStock` either: that number may leave out what this shopper is holding. */
export function lineIssueKind(line: ApiCartLine): "short" | "sold_out" | null {
  if (line.backorderable !== false || line.inStock === null) return null;
  if (line.inStock <= 0) return "sold_out";
  return line.qty > line.inStock ? "short" : null;
}

export function issuesOf(split: LineSplit): CartIssue[] {
  const issues: CartIssue[] = split.unsellable.map((line) => ({
    lineId: line.lineId,
    kind: "gone",
    name: line.name ?? "An item you added",
    variant: "",
    qty: line.qty,
    left: 0,
    otherColoursHref: null,
  }));
  for (const { line, entry, colour, size } of split.sellable) {
    const kind = lineIssueKind(line);
    if (!kind) continue;
    const others =
      kind === "sold_out" &&
      !isMysteryBox(entry) && entry.colours.some((c) => c.id !== colour.id && c.inStock);
    issues.push({
      lineId: line.id,
      kind,
      name: entry.name,
      variant: variantDescriptor(colour.name, size.label),
      qty: line.qty,
      left: Math.max(0, line.inStock ?? 0),
      otherColoursHref: others ? `/store/products/${entry.slug}` : null,
    });
  }
  return issues;
}

const items = (n: number) => `${n} ${n === 1 ? "item" : "items"}`;

/** What one tap on "Update my cart" will do, said before it is done. */
export function fixSummary(issues: CartIssue[]): string {
  if (issues.length === 1) {
    const [{ kind, name, left }] = issues;
    if (kind === "short") return `We will lower ${name} to ${left}.`;
    return kind === "gone" ? "We will remove it for you." : `We will remove ${name}.`;
  }
  const lower = issues.filter((i) => i.kind === "short").length;
  const remove = issues.length - lower;
  if (remove === 0) return `We will lower ${items(lower)} to what is left.`;
  if (lower === 0) return `We will remove ${items(remove)} you can no longer buy.`;
  return `We will lower ${items(lower)} to what is left and remove ${remove} you can no longer buy.`;
}
