"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PackageX } from "lucide-react";
import { Button } from "@plaspool/ui";

import { EmptyState } from "../components/empty-state";
import { Link } from "../components/link";
import { readShopSession, signOutEverywhere } from "../data/auth-api";
import { troubleNow } from "../data/http";
import { signInHref } from "./sign-in-href";

/**
 * An order that did not open. Signed out, the way in is to sign in and come
 * back; signed in, it was placed with another email address.
 */
export function OrderMissing({
  path,
  fallback,
  children,
}: {
  /** The page to come back to. */
  path: string;
  /** Shown while we find out who is reading. */
  fallback: React.ReactNode;
  children: (message: React.ReactNode) => React.ReactNode;
}) {
  const router = useRouter();
  const [email, setEmail] = React.useState<string | null | undefined>(undefined);

  React.useEffect(() => {
    let cancelled = false;
    void readShopSession().then((session) => {
      if (cancelled) return;
      if (session.kind === "guest") router.replace(signInHref(path));
      else setEmail(session.kind === "customer" ? session.customer.email : null);
    });
    return () => {
      cancelled = true;
    };
  }, [path, router]);

  if (email === undefined) return fallback;
  if (email === null) {
    return children(
      <EmptyState
        icon={<PackageX aria-hidden="true" />}
        title="Couldn't load that order"
        body={troubleNow().body}
        action={
          <Button type="button" onClick={() => window.location.reload()}>
            Try again
          </Button>
        }
      />,
    );
  }
  return children(
    <EmptyState
      icon={<PackageX aria-hidden="true" />}
      title="This order isn't on your account"
      body={`You're signed in as ${email}. If you ordered with a different email, sign in with that one.`}
      action={
        <div className="flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={() => void signOutEverywhere(signInHref(path))}>
            Use another email
          </Button>
          <Button asChild variant="outline">
            <Link href="/account/orders">Your orders</Link>
          </Button>
        </div>
      }
    />,
  );
}
