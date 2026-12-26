"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button, Input, Skeleton, Textarea } from "@plaspool/ui";
import { signInHref } from "../account/sign-in-href";
import { Field, NATIVE_SELECT_CLASSES } from "../checkout/address-field";
import { Link } from "../components/link";
import { readShopSession } from "../data/auth-api";
import type { Address } from "../data/checkout-api";
import { DeliveryAddress } from "./delivery-address";
import { FileDrop } from "./file-drop";
import { ModelPreview, canPreview, type ModelSize } from "./model-preview";
import { createPrint, fileProblem, readPrintSettings, uploadModel, type PrintSettings } from "./prints-api";

const PATH = "/3d-printing";

const sizeText = (s: ModelSize) => `${[s.x, s.y, s.z].map((n) => Math.round(n * 10) / 10).join(" x ")} mm`;

const nameFrom = (file: string) =>
  file.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 100);

export function RequestForm() {
  const [state, setState] = React.useState<"loading" | "guest" | "ready" | "failed">("loading");
  const [settings, setSettings] = React.useState<PrintSettings | null>(null);

  React.useEffect(() => {
    let live = true;
    void Promise.all([readPrintSettings(), readShopSession()]).then(([next, session]) => {
      if (!live) return;
      setSettings(next);
      setState(!next || session.kind === "unknown" ? "failed" : session.kind === "guest" ? "guest" : "ready");
    });
    return () => {
      live = false;
    };
  }, []);

  if (state === "loading") return <Skeleton className="h-64 w-full" />;
  if (state === "failed" || !settings) {
    return (
      <Notice title="We couldn't load the form">
        <Button type="button" variant="outline" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </Notice>
    );
  }
  if (!settings.enabled) {
    return (
      <Notice title="We're not taking new 3D prints right now" body="Check back soon, or ask us about your project.">
        <Button asChild variant="outline">
          <Link href="/contact">Contact us</Link>
        </Button>
      </Notice>
    );
  }
  if (state === "guest") {
    return (
      <Notice title="Sign in to start" body="So you can follow your print and we know where to send it.">
        <Button asChild tone="primary" className="h-12 px-8">
          <Link href={signInHref(PATH)}>Sign in or create an account</Link>
        </Button>
      </Notice>
    );
  }
  return <Form settings={settings} />;
}

function Notice({ title, body, children }: { title: string; body?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 border border-brand-line p-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {body && <p className="mt-1 text-sm text-muted-foreground">{body}</p>}
      </div>
      {children}
    </div>
  );
}

function Form({ settings }: { settings: PrintSettings }) {
  const router = useRouter();
  const [file, setFile] = React.useState<File | null>(null);
  const [name, setName] = React.useState("");
  const [size, setSize] = React.useState("");
  const [sizeTyped, setSizeTyped] = React.useState(false);
  const [address, setAddress] = React.useState<Address | null>(null);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function pick(next: File) {
    const problem = fileProblem(next, settings);
    setError(problem);
    if (problem) return;
    if (!name || (file && name === nameFrom(file.name))) setName(nameFrom(next.name));
    if (!sizeTyped) setSize("");
    setFile(next);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    if (!file) return setError("Add your 3D model first.");
    if (!address) return setError("We can't deliver to that address yet.");
    const form = new FormData(e.currentTarget);
    const optional = (key: string) => {
      const value = String(form.get(key) ?? "").trim();
      return value ? { [key]: value } : {};
    };
    setSending(true);
    setError(null);
    const made = await createPrint(
      {
        name: name.trim(),
        size: size.trim(),
        material: String(form.get("material")),
        colour: String(form.get("colour")).trim(),
        quantity: Number(form.get("quantity")),
        strength: String(form.get("strength")),
        quality: String(form.get("quality")),
        ...optional("purpose"),
        ...optional("neededBy"),
        ...optional("notes"),
      },
      address,
    );
    if ("problem" in made) {
      setSending(false);
      return setError(made.problem);
    }
    setProgress(0);
    /* A failed upload still leaves a saved request, and its page offers the upload again. */
    await uploadModel(made.link, file, setProgress).catch(() => undefined);
    router.push(`/print/${made.link}`);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-10">
      <Section title="Your model">
        <FileDrop settings={settings} fileName={file?.name ?? null} progress={progress} onFile={pick} />
        {file && canPreview(file.name, file.size) && (
          <ModelPreview
            key={`${file.name}-${file.lastModified}-${file.size}`}
            name={file.name}
            load={() => file.arrayBuffer()}
            onSize={(next) => {
              if (!sizeTyped) setSize(sizeText(next));
            }}
          />
        )}
      </Section>

      <Section title="How you want it">
        <Field id="print-name" label="What is it?" required>
          <Input id="print-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="Laptop stand bracket" />
        </Field>
        <Field id="print-size" label="Finished size" required help="Read from your file as millimetres. Change it if you want it bigger or smaller.">
          <Input
            id="print-size"
            required
            maxLength={200}
            aria-describedby="print-size-help"
            value={size}
            onChange={(e) => {
              setSizeTyped(e.target.value !== "");
              setSize(e.target.value);
            }}
            placeholder="120 x 40 x 15 mm"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Choice name="material" label="Material" options={[...settings.materials, "Not sure"]} />
          <Field id="print-colour" label="Colour" required>
            <Input id="print-colour" name="colour" required maxLength={60} placeholder="Black" />
          </Field>
          <Field id="print-quantity" label="How many" required>
            <Input id="print-quantity" name="quantity" type="number" inputMode="numeric" required min={1} max={1000} defaultValue={1} />
          </Field>
        </div>
        <details className="border border-brand-line px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium text-foreground">More options</summary>
          <div className="mt-4 flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Choice name="strength" label="Strength" initial="standard" options={["light", "standard", "strong", "solid"]} />
              <Choice name="quality" label="Finish" initial="standard" options={["draft", "standard", "fine"]} />
            </div>
            <Field id="print-purpose" label="What will you use it for?">
              <Input id="print-purpose" name="purpose" maxLength={500} placeholder="Holds a 3 kg laptop, stays outdoors" />
            </Field>
            <Field id="print-neededBy" label="Needed by">
              <Input id="print-neededBy" name="neededBy" type="date" />
            </Field>
            <Field id="print-notes" label="Anything else?">
              <Textarea id="print-notes" name="notes" rows={3} maxLength={2000} />
            </Field>
          </div>
        </details>
      </Section>

      <Section title="Where it goes">
        <DeliveryAddress onChange={setAddress} />
      </Section>

      <div>
        {error && (
          <p role="alert" className="mb-3 text-sm font-medium text-destructive-strong">
            {error}
          </p>
        )}
        <Button type="submit" tone="primary" className="h-12 w-full text-base" disabled={sending}>
          {sending && <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />}
          {progress !== null ? `Uploading ${progress}%` : "Ask for a price"}
        </Button>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          Free to ask. {settings.turnaround}
        </p>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function Choice({ name, label, options, initial }: { name: string; label: string; options: string[]; initial?: string }) {
  const id = `print-${name}`;
  return (
    <Field id={id} label={label}>
      <select id={id} name={name} defaultValue={initial ?? options[0]} className={NATIVE_SELECT_CLASSES}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o[0].toUpperCase() + o.slice(1)}
          </option>
        ))}
      </select>
    </Field>
  );
}
