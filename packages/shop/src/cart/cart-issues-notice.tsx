"use client";

import * as React from "react";
import { Loader2, PackageX } from "lucide-react";
import { Button, cn } from "@plaspool/ui";

import { Link } from "../components/link";
import { useCart } from "./cart-context";
import { fixSummary, type CartIssue } from "./cart-issues";

function headingFor(issues: CartIssue[]): string {
  if (issues.length > 1) return `${issues.length} items need a quick change`;
  if (issues[0].kind === "short") return "We don't have that many left";
  return issues[0].kind === "gone" ? "This item is no longer available" : "This item just sold out";
}

function detailOf(issue: CartIssue): string {
  if (issue.kind === "short") return `Only ${issue.left} left, you have ${issue.qty}`;
  return issue.kind === "gone" ? "No longer available" : "Sold out";
}

export function CartIssuesNotice({
  issues,
  className,
}: {
  issues: CartIssue[];
  className?: string;
}) {
  const cart = useCart();
  const headingId = React.useId();
  if (issues.length === 0) return null;
  const saysIt = issues.length === 1 && issues[0].kind !== "short";

  return (
    <section
      aria-labelledby={headingId}
      className={cn("rounded-lg bg-destructive/10 p-4", className)}
    >
      <h2 id={headingId} className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <PackageX aria-hidden="true" className="h-5 w-5 shrink-0 text-destructive-strong" />
        {headingFor(issues)}
      </h2>
      <ul className="mt-3 flex flex-col gap-3">
        {issues.map((issue) => (
          <li key={issue.lineId} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="break-words text-sm font-medium text-foreground">
                {issue.name}
                {issue.variant && (
                  <span className="font-normal text-muted-foreground"> {issue.variant}</span>
                )}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground empty:hidden">
                {saysIt ? null : detailOf(issue)}
                {issue.otherColoursHref && (
                  <>
                    {saysIt ? null : ". "}
                    <Link
                      href={issue.otherColoursHref}
                      className="font-medium text-foreground underline underline-offset-2"
                    >
                      See other colours
                    </Link>
                  </>
                )}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={cart.pending}
              onClick={() => void cart.fixIssues(issue.lineId)}
              aria-label={
                issue.kind === "short"
                  ? `Change ${issue.name} to ${issue.left}`
                  : `Remove ${issue.name} from cart`
              }
              className="shrink-0"
            >
              {issue.kind === "short" ? `Change to ${issue.left}` : "Remove"}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Stands where Checkout would, so the way forward is always the main button. */
export function FixCartButton({
  className,
  onFixed,
}: {
  className?: string;
  onFixed?: () => void;
}) {
  const cart = useCart();
  return (
    <div>
      <Button
        type="button"
        tone="primary"
        disabled={cart.pending}
        onClick={() => void cart.fixIssues().then((fixed) => fixed && onFixed?.())}
        className={cn("w-full", className)}
      >
        {cart.pending && (
          <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
        )}
        Update my cart
      </Button>
      <p className="mt-3 text-center text-xs text-muted-foreground">{fixSummary(cart.issues)}</p>
    </div>
  );
}

/** The same news inside a cart row, which already has its own Remove. */
export function LineIssue({ issue }: { issue: CartIssue }) {
  const cart = useCart();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <p className="text-sm font-semibold text-destructive-strong">
        {issue.kind === "short" ? `Only ${issue.left} left` : "Sold out"}
      </p>
      {issue.kind === "short" ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={cart.pending}
          onClick={() => void cart.fixIssues(issue.lineId)}
          aria-label={`Change ${issue.name} to ${issue.left}`}
        >
          Change to {issue.left}
        </Button>
      ) : (
        issue.otherColoursHref && (
          <Link
            href={issue.otherColoursHref}
            onClick={cart.close}
            className="text-sm text-foreground underline underline-offset-2"
          >
            See other colours
          </Link>
        )
      )}
    </div>
  );
}
