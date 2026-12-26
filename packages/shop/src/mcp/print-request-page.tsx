"use client";

import * as React from "react";
import { Check, Loader2, Upload } from "lucide-react";
import { Button, Skeleton, cn } from "@plaspool/ui";
import { AccountShell } from "../account/account-shell";
import { COMMERCE_API_BASE } from "../data/config";

interface Print {
  reference: string;
  status: "awaiting_file" | "submitted" | "quoted" | "paid" | "printing" | "done" | "declined" | "cancelled";
  spec: { name: string; material: string; colour: string; quantity: number; size: string };
  fileName: string | null;
  quote: { text: string; note: string | null } | null;
}

const ACCEPT = [".stl", ".3mf", ".obj", ".step", ".stp"];
const MAX_BYTES = 95 * 1024 * 1024;

const HEADLINE: Record<Print["status"], string> = {
  awaiting_file: "Add your 3D model",
  submitted: "We have your file",
  quoted: "Your price is ready",
  paid: "Paid. We're getting it ready",
  printing: "We're printing it",
  done: "Your print is done",
  declined: "We can't print this one",
  cancelled: "This request was cancelled",
};

/* XHR rather than fetch, because only XHR reports upload progress. */
function upload(url: string, file: File, onProgress: (percent: number) => void): Promise<Print> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", `${url}/file?name=${encodeURIComponent(file.name)}`);
    xhr.setRequestHeader("content-type", "application/octet-stream");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new Error("network"));
    xhr.onload = () => {
      if (xhr.status !== 200) return reject(new Error("refused"));
      resolve((JSON.parse(xhr.responseText) as { print: Print }).print);
    };
    xhr.send(file);
  });
}

export function PrintRequestPage({ link }: { link: string }) {
  const url = `${COMMERCE_API_BASE}/api/prints/link/${encodeURIComponent(link)}`;
  const [print, setPrint] = React.useState<Print | null>(null);
  const [missing, setMissing] = React.useState(false);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [paying, setPaying] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let live = true;
    void fetch(url)
      .then(async (res) => {
        if (!res.ok) throw new Error("missing");
        const body = (await res.json()) as { print: Print };
        if (live) setPrint(body.print);
      })
      .catch(() => live && setMissing(true));
    return () => {
      live = false;
    };
  }, [url]);

  async function send(file: File | undefined) {
    if (!file || progress !== null) return;
    if (!ACCEPT.some((type) => file.name.toLowerCase().endsWith(type))) {
      return setError(`Use one of these: ${ACCEPT.join(", ")}.`);
    }
    if (file.size === 0 || file.size > MAX_BYTES) return setError("The file has to be under 95 MB.");
    setError(null);
    setProgress(0);
    try {
      setPrint(await upload(url, file, setProgress));
    } catch {
      setError("That didn't upload. Try again.");
    } finally {
      setProgress(null);
    }
  }

  async function pay() {
    setPaying(true);
    setError(null);
    try {
      const res = await fetch(`${url}/pay`, { method: "POST" });
      if (!res.ok) throw new Error("refused");
      window.location.assign(((await res.json()) as { url: string }).url);
    } catch {
      setPaying(false);
      setError("We couldn't open the payment page. Try again, or contact us.");
    }
  }

  if (missing) {
    return (
      <AccountShell>
        <h1 className="text-2xl font-semibold text-foreground">This link has expired</h1>
        <p className="mt-2 text-muted-foreground">Open the newest link we sent, or ask your assistant for a new one.</p>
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
  const { spec } = print;

  return (
    <AccountShell>
      <p className="text-sm text-muted-foreground">{print.reference}</p>
      <h1 className="mt-1 text-2xl font-semibold text-foreground">{HEADLINE[print.status]}</h1>
      <p className="mt-2 text-muted-foreground">
        {spec.quantity} x {spec.name}, {spec.colour} {spec.material}, {spec.size}
      </p>

      {canUpload && (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void send(e.dataTransfer.files[0]);
          }}
          className={cn(
            "mt-6 flex min-h-44 cursor-pointer flex-col items-center justify-center gap-2 border border-dashed px-4 py-8 text-center transition-colors focus-within:ring-2 focus-within:ring-foreground focus-within:ring-offset-2",
            dragging ? "border-foreground bg-brand-soft/40" : "border-brand-line hover:border-foreground",
          )}
        >
          <input
            type="file"
            accept={ACCEPT.join(",")}
            className="sr-only"
            disabled={progress !== null}
            onChange={(e) => {
              void send(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {progress !== null ? (
            <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin" />
          ) : print.fileName ? (
            <Check aria-hidden="true" className="h-6 w-6" />
          ) : (
            <Upload aria-hidden="true" className="h-6 w-6" />
          )}
          <span aria-live="polite" className="max-w-full truncate font-medium text-foreground">
            {progress !== null ? `Uploading ${progress}%` : (print.fileName ?? "Choose a file or drop it here")}
          </span>
          <span className="text-xs text-muted-foreground">
            {print.fileName ? "Choose another to replace it" : "STL, 3MF, OBJ or STEP, up to 95 MB"}
          </span>
        </label>
      )}

      {print.status === "submitted" && (
        <p className="mt-4 text-sm text-muted-foreground">We&apos;ll email you a price. Nothing is charged until you accept it.</p>
      )}

      {print.quote && (
        <div className="mt-6 border border-brand-line p-4">
          <p className="text-2xl font-semibold text-foreground">{print.quote.text}</p>
          {print.status === "quoted" && <p className="text-sm text-muted-foreground">Plus delivery</p>}
          {print.quote.note && <p className="mt-2 whitespace-pre-line text-sm text-foreground">{print.quote.note}</p>}
          {print.status === "quoted" && (
            <Button type="button" tone="primary" className="mt-4 h-12 w-full text-base" disabled={paying} onClick={() => void pay()}>
              {paying && <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />}
              Accept and pay
            </Button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </AccountShell>
  );
}
