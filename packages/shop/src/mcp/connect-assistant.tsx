"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button, Skeleton } from "@plaspool/ui";
import { AccountShell } from "../account/account-shell";
import { readShopSession } from "../data/auth-api";
import { COMMERCE_API_BASE } from "../data/config";

const FIELDS = [
  "client_id",
  "redirect_uri",
  "response_type",
  "code_challenge",
  "code_challenge_method",
  "state",
  "scope",
  "resource",
] as const;

type State = { kind: "loading" } | { kind: "failed" } | { kind: "ready"; name: string; email: string };

/** Consent for an assistant that wants to shop as the signed-in customer. */
export function ConnectAssistant({ showPrints }: { showPrints: boolean }) {
  const router = useRouter();
  const query = useSearchParams().toString();
  const [state, setState] = React.useState<State>({ kind: "loading" });
  const [busy, setBusy] = React.useState(false);

  const params = React.useMemo(() => {
    const given = new URLSearchParams(query);
    return Object.fromEntries(FIELDS.flatMap((f) => (given.get(f) ? [[f, given.get(f) as string]] : [])));
  }, [query]);

  React.useEffect(() => {
    let live = true;
    void (async () => {
      if (window.top !== window) return setState({ kind: "failed" });
      const [session, client] = await Promise.all([
        readShopSession(),
        fetch(`${COMMERCE_API_BASE}/api/oauth/shop/client/${encodeURIComponent(params.client_id ?? "")}`)
          .then((res) => (res.ok ? (res.json() as Promise<{ name: string }>) : null))
          .catch(() => null),
      ]);
      if (!live) return;
      if (session.kind === "guest") {
        router.replace(`/sign-in?next=${encodeURIComponent(`/connect?${query}`)}`);
      } else if (session.kind === "customer" && client) {
        setState({ kind: "ready", name: client.name, email: session.customer.email });
      } else {
        setState({ kind: "failed" });
      }
    })();
    return () => {
      live = false;
    };
  }, [params, query, router]);

  async function answer(allow: boolean) {
    setBusy(true);
    try {
      const res = await fetch(`${COMMERCE_API_BASE}/api/shop/mcp-consent`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ params, allow }),
      });
      if (!res.ok) throw new Error("refused");
      window.location.assign(((await res.json()) as { redirectTo: string }).redirectTo);
    } catch {
      setBusy(false);
      setState({ kind: "failed" });
    }
  }

  let returnsTo = "";
  try {
    returnsTo = new URL(params.redirect_uri ?? "").host;
  } catch {
    /* The API refuses a bad address; there is just no name to show for it. */
  }

  return (
    <AccountShell>
      {state.kind === "loading" ? (
        <Skeleton className="h-48 w-full" />
      ) : state.kind === "failed" ? (
        <>
          <h1 className="text-2xl font-semibold text-foreground">This link didn&apos;t work</h1>
          <p className="mt-2 text-muted-foreground">Start the connection again from your assistant.</p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold text-foreground">Let {state.name} shop for you?</h1>
          <p className="mt-2 text-muted-foreground">
            It can see your orders{showPrints ? ", fill your basket and request 3D prints" : " and fill your basket"}. It can&apos;t pay: you always do that
            yourself.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{state.email}</span>. Returns to {returnsTo}.
            Only allow this if you just started it. You can disconnect it any time from your account.
          </p>
          <div className="mt-6 flex gap-3">
            <Button type="button" tone="primary" className="h-12 px-6" disabled={busy} onClick={() => void answer(true)}>
              {busy && <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />}
              Allow
            </Button>
            <Button type="button" variant="outline" className="h-12 px-6" disabled={busy} onClick={() => void answer(false)}>
              Don&apos;t allow
            </Button>
          </div>
        </>
      )}
    </AccountShell>
  );
}
