"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button, Skeleton, SkeletonRegion } from "@plaspool/ui";

import { signInHref } from "../account/sign-in-href";
import { readShopSession } from "../data/auth-api";
import { getReviewLink } from "../data/reviews";
import type { ReviewLink } from "../data/reviews";
import { LinkInvalid, ReviewLinkFrame, reviewLinkGreeting } from "./review-link-frame";
import { ReviewLinkProducts } from "./review-link-products";

type State = { kind: "loading" | "invalid" | "failed" } | { kind: "ready"; link: ReviewLink };

/** Signs the customer in if they are not already, then opens the review form for their order. */
export function ReviewLinkGate({ token }: { token: string }) {
  const router = useRouter();
  const signIn = signInHref(`/r/${encodeURIComponent(token)}`);
  const [state, setState] = React.useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      const session = await readShopSession();
      if (cancelled) return;
      if (session.kind === "guest") return router.replace(signIn);
      if (session.kind === "unknown") return setState({ kind: "failed" });
      const result = await getReviewLink(token);
      if (cancelled) return;
      if (result.kind === "signed-out") return router.replace(signIn);
      setState(result.kind === "ok" ? { kind: "ready", link: result.link } : { kind: result.kind });
    })();
    return () => {
      cancelled = true;
    };
  }, [token, signIn, router, attempt]);

  if (state.kind === "invalid") return <LinkInvalid />;

  if (state.kind === "failed") {
    return (
      <ReviewLinkFrame title="We couldn't load your order">
        <p className="mt-3 text-base leading-7 text-muted-foreground">
          Your link is still good. Check your connection and try again.
        </p>
        <Button
          type="button"
          className="mt-5 h-11 px-6"
          onClick={() => {
            setState({ kind: "loading" });
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </Button>
      </ReviewLinkFrame>
    );
  }

  if (state.kind !== "ready") {
    return (
      <ReviewLinkFrame title="How did your order go?">
        <SkeletonRegion label="Loading your order" className="mt-10">
          <Skeleton className="h-96 w-full rounded-lg" />
        </SkeletonRegion>
      </ReviewLinkFrame>
    );
  }

  const { link } = state;
  return (
    <ReviewLinkFrame title={reviewLinkGreeting(link.firstName)}>
      <p className="mt-2 font-mono text-xs text-muted-foreground">Order {link.orderNumber}</p>
      <ReviewLinkProducts
        token={token}
        signInHref={signIn}
        firstName={link.firstName}
        products={link.products}
        className="mt-8"
      />
    </ReviewLinkFrame>
  );
}
