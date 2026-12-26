"use client";

import * as React from "react";
import { Check, Copy, ExternalLink, Plus } from "lucide-react";
import { Button, Dialog, DialogContent, DialogTitle } from "@plaspool/ui";
import { readShopSession } from "../data/auth-api";
import { COMMERCE_API_BASE } from "../data/config";
import { AssistantLogo } from "./assistant-logo";
import { assistantApps, assistantIdFor } from "./assistants";

function CopyText({ label, text }: { label: string; text: string }) {
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle");
  return (
    <div className="flex items-center min-w-0 gap-3 rounded-md border border-brand-line bg-brand-soft/40 px-3 py-2">
      <div className="min-w-0 flex-1">
        <span className="block text-xs text-muted-foreground">{label}</span>
        <span className="block whitespace-pre-wrap break-words font-mono text-xs text-foreground sm:text-sm">{text}</span>
      </div>
      <Button
        type="button"
        variant="outline"
        className="h-11 shrink-0 gap-2"
        aria-label={`Copy ${label.toLowerCase()}`}
        onClick={() =>
          void navigator.clipboard.writeText(text).then(
            () => {
              setState("copied");
              window.setTimeout(() => setState("idle"), 2000);
            },
            () => setState("failed"),
          )
        }
      >
        {state === "copied" ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
        {state === "copied" ? "Copied" : state === "failed" ? "Select it" : "Copy"}
      </Button>
    </div>
  );
}

export function AssistantSetup({ url }: { url: string }) {
  const apps = React.useMemo(() => assistantApps("plaspool", url), [url]);
  const [picked, setPicked] = React.useState(apps[0]);
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {apps.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => {
              setPicked(a);
              setOpen(true);
            }}
            className="flex items-center gap-3 rounded-lg border border-brand-line bg-white p-4 text-left transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <AssistantLogo id={a.id} />
            <span className="flex-1 text-sm font-semibold text-foreground">{a.name}</span>
            <Plus aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
          </button>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent mobile="sheet" aria-describedby={undefined} className="max-sm:pb-6">
          <DialogTitle className="flex items-center gap-3 text-lg">
            <AssistantLogo id={picked.id} />
            Connect {picked.name}
          </DialogTitle>
          {picked.copy.map((c) => (
            <CopyText key={`${picked.id}-${c.label}`} label={c.label} text={c.text} />
          ))}
          <ol className="list-decimal space-y-1.5 pl-6 text-sm leading-6 text-foreground">
            {picked.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          {picked.open && (
            <Button asChild tone="primary" className="h-12 w-full">
              <a
                href={picked.open.href}
                {...(picked.open.href.startsWith("https:") ? { target: "_blank", rel: "noreferrer" } : {})}
              >
                {picked.open.label}
                <ExternalLink aria-hidden="true" className="ml-2 h-4 w-4" />
              </a>
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

interface Connection {
  clientId: string;
  name: string;
  connectedAt: number;
}

const CONNECTIONS = `${COMMERCE_API_BASE}/api/shop/mcp-connections`;

/** Renders nothing until a signed-in customer has something connected. */
export function AssistantConnections() {
  const [list, setList] = React.useState<Connection[]>([]);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let live = true;
    void (async () => {
      if ((await readShopSession()).kind !== "customer") return;
      const res = await fetch(CONNECTIONS, { credentials: "include" }).catch(() => null);
      if (!res?.ok) return;
      const body = (await res.json()) as { connections: Connection[] };
      if (live) setList(body.connections);
    })();
    return () => {
      live = false;
    };
  }, []);

  if (list.length === 0) return null;

  async function disconnect(clientId: string) {
    setBusy(clientId);
    setFailed(false);
    const res = await fetch(`${CONNECTIONS}/${encodeURIComponent(clientId)}`, {
      method: "DELETE",
      credentials: "include",
    }).catch(() => null);
    setBusy(null);
    if (res?.ok) setList((was) => was.filter((c) => c.clientId !== clientId));
    else setFailed(true);
  }

  return (
    <section aria-labelledby="assistant-connected" className="mb-8 rounded-lg border border-brand-line p-4">
      <h2 id="assistant-connected" className="text-base font-semibold text-foreground">
        Connected
      </h2>
      <ul className="mt-2 divide-y divide-brand-line">
        {list.map((c) => (
          <li key={c.clientId} className="flex items-center justify-between gap-3 py-2">
            <AssistantLogo id={assistantIdFor(c.name)} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">{c.name}</span>
              <span className="block text-xs text-muted-foreground">
                Since {new Date(c.connectedAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}
              </span>
            </span>
            <Button
              type="button"
              variant="outline"
              className="h-11"
              disabled={busy !== null}
              onClick={() => void disconnect(c.clientId)}
            >
              {busy === c.clientId ? "Disconnecting…" : "Disconnect"}
            </Button>
          </li>
        ))}
      </ul>
      {failed && (
        <p role="alert" className="mt-2 text-sm font-medium text-destructive">
          That didn&apos;t work. Try again.
        </p>
      )}
    </section>
  );
}
