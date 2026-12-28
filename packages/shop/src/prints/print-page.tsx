"use client";

import * as React from "react";
import { Button, Skeleton } from "@plaspool/ui";
import { isDown, shopFetch, troubleNow } from "../data/http";
import { AccountShell } from "../account/account-shell";
import { Link } from "../components/link";
import { CheckoutBox } from "./checkout-box";
import { FileDrop } from "./file-drop";
import { ModelPreview, canPreview } from "./model-preview";
import { PrintSteps } from "./print-steps";
import { fileProblem, linkUrl, readPrintSettings, uploadModel, type Print, type PrintSettings, type PrintStage } from "./prints-api";

const HEADLINE: Record<PrintStage, string> = {
  awaiting_file: "Add your 3D model",
  submitted: "We're pricing your print",
  quoted: "Your price is ready",
  paid: "Paid. We're getting it ready",
  printing: "We're printing it",
  done: "Printed and being packed",
  shipped: "It's on its way",
  delivered: "Delivered",
  declined: "We can't print this one",
  cancelled: "You cancelled this request",
};

export function PrintRequestPage({ link, showPrints }: { link: string; showPrints: boolean }) {
  const url = linkUrl(link);
  const [print, setPrint] = React.useState<Print | null>(null);
  const [settings, setSettings] = React.useState<PrintSettings | null>(null);
  const [missing, setMissing] = React.useState<"gone" | "down" | null>(null);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [fileVersion, setFileVersion] = React.useState(0);
  const [cancelling, setCancelling] = React.useState(false);

  React.useEffect(() => {
    let live = true;
    void readPrintSettings().then((next) => live && setSettings(next));
    void shopFetch(url)
      .then(async (res) => {
        if (!res.ok) {
          if (live) setMissing(isDown(res.status) ? "down" : "gone");
          return;
        }
        const body = (await res.json()) as { print: Print };
        if (live) setPrint(body.print);
      })
      .catch(() => live && setMissing("down"));
    return () => {
      live = false;
    };
  }, [url]);

  async function send(file: File) {
    if (!settings) return;
    const problem = fileProblem(file, settings);
    setError(problem);
    if (problem) return;
    setProgress(0);
    try {
      setPrint(await uploadModel(link, file, setProgress));
      setFileVersion((was) => was + 1);
    } catch {
      setError("That didn't upload. Try again.");
    } finally {
      setProgress(null);
    }
  }

  async function cancel() {
    if (!window.confirm("Cancel this request?")) return;
    setCancelling(true);
    setError(null);
    try {
      const res = await shopFetch(`${url}/cancel`, { method: "POST" });
      if (!res.ok) throw new Error("refused");
      setPrint(((await res.json()) as { print: Print }).print);
    } catch {
      setError("We couldn't cancel it. Reload and try again.");
    } finally {
      setCancelling(false);
    }
  }

  if (missing) {
    return (
      <AccountShell>
        <h1 className="text-2xl font-semibold text-foreground">We couldn&apos;t open this print</h1>
        <p className="mb-4 mt-2 text-muted-foreground">
          {missing === "down" ? troubleNow().body : showPrints ? "Open it from your 3D prints instead." : "Check the link in your email, or contact us."}
        </p>
        {missing === "down" ? (
          <Button type="button" variant="outline" onClick={() => window.location.reload()}>
            Try again
          </Button>
        ) : (
          <Button asChild variant="outline">
            {showPrints ? <Link href="/account/prints">Your 3D prints</Link> : <Link href="/contact">Contact us</Link>}
          </Button>
        )}
      </AccountShell>
    );
  }
  if (!print) {
    return (
      <AccountShell>
        <Skeleton className="h-64 w-full" />
      </AccountShell>
    );
  }

  const canUpload = print.status === "awaiting_file" || print.status === "submitted";
  const unpaid = canUpload || print.status === "quoted";
  const { spec } = print;
  const facts = [
    ["Quantity", String(spec.quantity)],
    ["Material", `${spec.colour} ${spec.material}`],
    ["Size", spec.size],
    ["Strength", spec.strength],
    ["Finish", spec.quality],
    ...(spec.purpose ? [["Used for", spec.purpose]] : []),
    ...(spec.neededBy ? [["Needed by", spec.neededBy]] : []),
    ...(spec.notes ? [["Notes", spec.notes]] : []),
  ];

  return (
    <AccountShell>
      <p className="text-sm text-muted-foreground">
        {spec.name} · {print.reference}
      </p>
      <h1 className="mt-1 text-2xl font-semibold text-foreground">{HEADLINE[print.status]}</h1>
      <PrintSteps stage={print.status} />

      {print.status === "submitted" && (
        <p className="mt-6 text-sm text-muted-foreground">We&apos;ll email you a price. Nothing is charged until you accept it.</p>
      )}
      {print.quote?.readyInDays && (print.status === "quoted" || print.status === "paid") && (
        <p className="mt-6 text-sm text-foreground">
          Ready about {print.quote.readyInDays} {print.quote.readyInDays === 1 ? "day" : "days"} after payment.
        </p>
      )}
      {print.note && (
        <p className="mt-6 whitespace-pre-line rounded-lg bg-brand-soft/50 px-4 py-3 text-sm text-foreground">{print.note}</p>
      )}

      {print.orderNumber && (
        <Button asChild variant="outline" className="mt-6">
          <Link href={`/account/orders/${encodeURIComponent(print.orderNumber)}`}>
            {print.status === "shipped" || print.status === "delivered" ? "Track delivery" : "View your order"}
          </Link>
        </Button>
      )}

      {print.status === "quoted" && <CheckoutBox link={link} />}

      {canUpload && settings && (
        <div className="mt-6">
          <FileDrop settings={settings} fileName={print.fileName} progress={progress} onFile={(file) => void send(file)} />
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-destructive-strong">
          {error}
        </p>
      )}

      {print.fileName && canPreview(print.fileName) && (
        <div className="mt-6">
          <ModelPreview
            material={spec.material}
            colour={spec.colour}
            finish={spec.quality}
            model={{
              key: String(fileVersion),
              name: print.fileName,
              load: async () => {
                const res = await shopFetch(`${url}/file`, { cache: "no-store" });
                if (!res.ok) throw new Error("model");
                return res.arrayBuffer();
              },
            }}
          />
        </div>
      )}

      <dl className="mt-6 divide-y divide-brand-line/60 text-sm">
        {facts.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-2.5">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 whitespace-pre-line break-words text-right text-foreground">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        {showPrints && (
          <Link href="/account/prints" className="text-sm font-medium text-foreground underline underline-offset-4">
            All your 3D prints
          </Link>
        )}
        {unpaid && (
          <Button type="button" variant="ghost" disabled={cancelling} onClick={() => void cancel()}>
            {cancelling ? "Cancelling…" : "Cancel request"}
          </Button>
        )}
      </div>
    </AccountShell>
  );
}
