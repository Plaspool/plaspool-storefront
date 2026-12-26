"use client";

import * as React from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Button, cn } from "@plaspool/ui";
import { readShopSession } from "../data/auth-api";
import { COMMERCE_API_BASE } from "../data/config";
import { assistantApps } from "./assistants";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function CopyText({ label, text, mono = true }: { label: string; text: string; mono?: boolean }) {
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle");
  return (
    <div className="flex items-center gap-3 border border-brand-line bg-brand-soft/40 px-3 py-2">
      <div className="min-w-0 flex-1">
        {mono && <span className="block text-xs text-muted-foreground">{label}</span>}
        <span className={cn("block whitespace-pre-wrap break-words text-foreground", mono ? "font-mono text-xs sm:text-sm" : "text-sm")}>{text}</span>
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
  const [picked, setPicked] = React.useState(apps[0].id);
  const app = apps.find((a) => a.id === picked) ?? apps[0];

  return (
    <div>
      <div role="group" aria-label="Choose your app" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {apps.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={a.id === app.id}
            onClick={() => setPicked(a.id)}
            className={cn(
              "flex flex-col items-start border px-3 py-3 text-left transition-colors",
              FOCUS,
              a.id === app.id ? "border-foreground bg-brand-soft" : "border-brand-line hover:border-foreground",
            )}
          >
            <span className="block text-sm font-semibold text-foreground">{a.name}</span>
            <span className="block text-xs text-muted-foreground">{a.hint}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {app.snippets.map((s) => (
          <CopyText key={`${app.id}-${s.label}`} label={s.label} text={s.text} />
        ))}
        <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-6 text-foreground">
          {app.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        {app.open && (
          <Button asChild tone="primary" className="h-12 self-start px-6">
            <a
              href={app.open.href}
              {...(app.open.href.startsWith("https:") ? { target: "_blank", rel: "noreferrer" } : {})}
            >
              {app.open.label}
              <ExternalLink aria-hidden="true" className="ml-2 h-4 w-4" />
            </a>
          </Button>
        )}
      </div>
    </div>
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
    <section aria-labelledby="assistant-connected" className="mt-8 border border-brand-line p-4">
      <h2 id="assistant-connected" className="text-base font-semibold text-foreground">
        {list.length === 1 ? "1 assistant connected" : `${list.length} assistants connected`}
      </h2>
      <ul className="mt-2 divide-y divide-brand-line">
        {list.map((c) => (
          <li key={c.clientId} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0">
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
