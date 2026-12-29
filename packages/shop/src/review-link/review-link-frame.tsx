import type { ReactNode } from "react";

import { Link } from "../components/link";

export function ReviewLinkFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{title}</h1>
      {children}
    </div>
  );
}

export function reviewLinkGreeting(firstName: string | null): string {
  const name = firstName?.trim();
  return name ? `Hi ${name}, how did your order go?` : "How did your order go?";
}

export function LinkInvalid() {
  return (
    <ReviewLinkFrame title="This link doesn't work">
      <p className="mt-3 text-base leading-7 text-muted-foreground">
        This link has expired or isn&apos;t valid.{" "}
        <Link href="/contact" className="text-foreground underline underline-offset-4">
          Message us
        </Link>{" "}
        and we&apos;ll send you a new one.
      </p>
    </ReviewLinkFrame>
  );
}
