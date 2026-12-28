"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LogOut, MapPin } from "lucide-react";
import { Button, Skeleton, SkeletonRegion } from "@plaspool/ui";

import { Avatar } from "./avatar";
import { troubleText } from "../data/http";
import { readShopSession, signOutEverywhere, type ShopCustomer } from "../data/auth-api";
import { listSavedAddresses } from "../data/orders-api";
import { readSavedAddress } from "../checkout/saved-address";
import type { Address } from "../data/checkout-api";
import { AccountShell } from "./account-shell";
import { More } from "../components/more";

/**
 * `/account/settings` — who you are signed in as, and the things that can
 * actually be done about it.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * WHAT THIS DELIBERATELY DOES NOT DO IS PRETEND TO BE A PROFILE EDITOR.
 *
 * There is no endpoint to change an email or a display name — identity comes
 * from the auth provider, and the shop's `shop_customers` row is keyed on the
 * email that arrives across the bridge. A form that looked editable and then
 * had nowhere to submit would be worse than no page: it would promise something
 * the shop cannot do.
 *
 * So this states the account plainly, says where the parts of it are changed
 * that CAN be changed, and offers the one action that is genuinely here —
 * signing out. When a profile endpoint exists, this is where it goes.
 *
 * ═══ AND IT SHOWS THE ADDRESSES, WHICH IS WHAT MAKES IT A PAGE ═══
 * The first cut listed Orders, Help & support and Sign out — every one of which
 * is in the menu you clicked "Account settings" from, so the page was a second
 * copy of its own entry point. Meanwhile the shop knows every address the
 * shopper has shipped to and surfaced them nowhere but inside a checkout, while
 * the sign-in page promises "your basket, addresses and order history follow
 * you". This is where the addresses live. They are read-only for the same
 * reason the email is: they are derived from orders, so there is nothing to
 * edit — an order is a record of something that happened.
 * ═══════════════════════════════════════════════════════════════════════════
 */
export function AccountSettingsPage() {
  const router = useRouter();
  const [state, setState] = React.useState<
    | { kind: "loading" }
    | { kind: "guest" }
    | { kind: "failed" }
    | { kind: "ready"; customer: ShopCustomer }
  >({ kind: "loading" });
  const [signingOut, setSigningOut] = React.useState(false);
  const [addresses, setAddresses] = React.useState<Address[]>([]);

  React.useEffect(() => {
    let cancelled = false;
    void readShopSession().then((result) => {
      if (cancelled) return;
      /* An unreachable API is not a signed-out shopper — see `orders-list.tsx`.
         Reported here rather than redirected: being bounced to a login screen
         by a timeout is the same lie the header was fixed to stop telling. */
      if (result.kind === "unknown") {
        setState({ kind: "failed" });
        return;
      }
      const customer = result.kind === "customer" ? result.customer : null;
      if (!customer) {
        setState({ kind: "guest" });
        /* `?next=` SO SIGNING IN RETURNS YOU HERE. Without it a shopper whose
           session expired was bounced to a generic sign-in page and then
           abandoned on it — the destination they asked for forgotten. */
        router.replace(`/sign-in?next=${encodeURIComponent("/account/settings")}`);
        return;
      }
      setState({ kind: "ready", customer });
      void listSavedAddresses().then((saved) => {
        if (cancelled) return;
        setAddresses(saved.map(readSavedAddress).filter((a): a is Address => a !== null));
      });
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (state.kind === "failed") {
    return (
      <Shell>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Account
        </h1>
        <p
          role="alert"
          /* WAS `red-700`, HAND-PICKED. Same colour, now a token
             (`--destructive-strong`), so the one grep in `house-rules.test.ts`
             can hold every failure line in the shop AND in `@plaspool/ui` to it
             instead of each one being someone's memory. */
          className="mt-6 border border-destructive-strong px-4 py-3 text-sm text-destructive-strong"
        >
          {troubleText()}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => window.location.reload()}
          className="mt-4"
        >
          Try again
        </Button>
      </Shell>
    );
  }

  if (state.kind !== "ready") {
    /* The layout is known, so it is drawn — see `CLAUDE.md`, "Loading states". */
    return (
      <Shell>
        <SkeletonRegion label="Loading your account">
          <Skeleton className="h-8 w-56 sm:h-9" />
          <div className="mt-8 flex items-center gap-3">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-52" />
            </div>
          </div>
          <div className="mt-8 flex flex-col gap-3 border-t border-brand-line pt-6">
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-4 w-48" />
          </div>
        </SkeletonRegion>
      </Shell>
    );
  }

  const { customer } = state;
  const name = customer.name?.trim();

  return (
    <Shell>
      <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        Account
      </h1>

      <div className="mt-8 flex items-center gap-3">
        <Avatar
          name={customer.name}
          email={customer.email}
          colourKey={customer.id}
          className="h-12 w-12 text-base"
        />
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-foreground">
            {name || customer.email}
          </p>
          {name && (
            <p className="truncate text-sm text-muted-foreground">{customer.email}</p>
          )}
        </div>
      </div>

      <section aria-labelledby="account-addresses" className="mt-10">
        <h2 id="account-addresses" className="text-sm font-semibold text-foreground">
          Delivery addresses
        </h2>
        {addresses.length === 0 ? (
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-brand-line p-4 text-sm text-muted-foreground">
            <MapPin aria-hidden="true" className="h-5 w-5 shrink-0 text-brand" />
            Addresses you order to show up here.
          </div>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {addresses.map((a, i) => (
              <li key={`${a.line1}-${i}`} className="flex items-start gap-3 rounded-xl bg-brand-soft/40 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-background text-brand">
                  <MapPin aria-hidden="true" className="h-5 w-5" />
                </span>
                <address className="min-w-0 text-[13px] not-italic leading-5 text-muted-foreground">
                  <span className="block break-words text-sm font-medium text-foreground">
                    {[a.line1, a.line2].filter(Boolean).join(", ")}
                  </span>
                  <span className="block">{[a.city, a.region, a.postalCode].filter(Boolean).join(", ")}</span>
                  <span className="block">{a.name}</span>
                  {a.phone && <span className="block">{a.phone}</span>}
                </address>
              </li>
            ))}
          </ul>
        )}
      </section>

      <More label="Change my details" className="mt-6">
        <p>To add an address, use it at checkout.</p>
        <p>To use another email, sign out and sign in with it.</p>
      </More>

      <Button
        type="button"
        variant="outline"
        disabled={signingOut}
        onClick={async () => {
          setSigningOut(true);
          /* Navigation belongs to `signOutEverywhere` now — a full document
             load, which is what ends clerk-js's session. See `auth-api.ts`. */
          await signOutEverywhere("/");
        }}
        className="mt-8 gap-2"
      >
        <LogOut aria-hidden="true" className="h-4 w-4" />
        {signingOut ? "Signing out…" : "Sign out"}
      </Button>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
