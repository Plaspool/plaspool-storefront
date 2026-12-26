"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { Button, Input, Skeleton, Textarea, cn } from "@plaspool/ui";
import { signInHref } from "../account/sign-in-href";
import { Field, NATIVE_SELECT_CLASSES } from "../checkout/address-field";
import { Link } from "../components/link";
import { readShopSession } from "../data/auth-api";
import type { Address } from "../data/checkout-api";
import { DeliveryAddress } from "./delivery-address";
import { FileDrop } from "./file-drop";
import { ModelPreview, canPreview, type ModelSize } from "./model-preview";
import { createPrint, fileProblem, readPrintSettings, uploadModel, type PrintSettings } from "./prints-api";

const PATH = "/3d-printing/new";

const STEPS = ["Your file", "Details", "Delivery"];
const UNSURE = "Not sure";
const COLOURS = ["Black", "White", "Grey", "Red", "Blue"];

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
    <div className="flex flex-col items-start gap-4 rounded-xl bg-brand-soft/50 p-6">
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
  const [step, setStep] = React.useState(0);
  const [material, setMaterial] = React.useState(settings.materials[0] ?? UNSURE);
  const [colour, setColour] = React.useState("");
  const [quantity, setQuantity] = React.useState("1");
  const details = React.useRef<HTMLDivElement>(null);

  function go(next: number) {
    if (next > 0 && !file) return setError("Add your 3D model first.");
    if (next > 1) {
      const wrong = [...(details.current?.querySelectorAll<HTMLInputElement>("input, select, textarea") ?? [])].find(
        (field) => !field.checkValidity(),
      );
      if (wrong) return void (step === 1 ? wrong.reportValidity() : setStep(1));
    }
    setError(null);
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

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
    if (step < STEPS.length - 1) return go(step + 1);
    if (!e.currentTarget.reportValidity()) return;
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
        material,
        colour: colour.trim(),
        quantity: Number(quantity),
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
    <form onSubmit={submit} noValidate>
      <ol className="mb-8 grid grid-cols-3 gap-2">
        {STEPS.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined}>
            <button
              type="button"
              disabled={sending || i > step}
              onClick={() => go(i)}
              className="block w-full rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-4"
            >
              <span className={cn("block h-1 rounded-full transition-colors", i <= step ? "bg-brand" : "bg-brand-soft")} />
              <span
                className={cn(
                  "mt-2 flex items-center gap-1 text-sm",
                  i === step ? "font-semibold text-foreground" : "text-muted-foreground",
                )}
              >
                {i < step && <Check aria-hidden="true" className="h-3.5 w-3.5 text-brand" />}
                {label}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div hidden={step !== 0}>
        <div className="flex flex-col gap-4">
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
        </div>
      </div>

      <div hidden={step !== 1} ref={details}>
        <div className="flex flex-col gap-6">
          <Field id="print-name" label="What is it?" required>
            <Input id="print-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="Laptop stand bracket" />
          </Field>
          <Pills name="material" label="Material" options={[...settings.materials, UNSURE]} value={material} onChange={setMaterial} />
          <div>
            <Pills name="colour-pick" label="Colour" options={COLOURS} value={colour} onChange={setColour} />
            <Input
              aria-label="Colour"
              required
              maxLength={60}
              value={colour}
              onChange={(e) => setColour(e.target.value)}
              placeholder="Or type another colour"
              className="mt-2"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            <Field id="print-size" label="Finished size" required help="We read this from your file. Change it to go bigger or smaller.">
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
            <Field id="print-quantity" label="How many" required>
              <Input
                id="print-quantity"
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={1000}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </Field>
          </div>
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-brand [&::-webkit-details-marker]:hidden">
              More options
              <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-open:rotate-180" />
            </summary>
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
        </div>
      </div>

      {step === 2 && (
        <div className="flex flex-col gap-6">
          <div className="flex items-start justify-between gap-4 rounded-xl bg-brand-soft/50 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{name}</p>
              <p className="text-sm text-muted-foreground">
                {quantity} x {colour}, {material === UNSURE ? "material not sure" : material}, {size}
              </p>
            </div>
            <button type="button" onClick={() => go(1)} className="shrink-0 text-sm font-medium text-brand underline-offset-4 hover:underline">
              Edit
            </button>
          </div>
          <DeliveryAddress onChange={setAddress} />
        </div>
      )}

      {error && (
        <p role="alert" className="mt-5 text-sm font-medium text-destructive-strong">
          {error}
        </p>
      )}
      <div className="mt-8 flex gap-3">
        {step > 0 && (
          <Button type="button" variant="ghost" className="h-12 px-5" disabled={sending} onClick={() => go(step - 1)}>
            Back
          </Button>
        )}
        <Button type="submit" tone="primary" className="h-12 flex-1 text-base" disabled={sending}>
          {sending && <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />}
          {progress !== null ? `Uploading ${progress}%` : step < STEPS.length - 1 ? "Continue" : "Ask for a price"}
        </Button>
      </div>
      <p className="mt-3 text-center text-sm text-muted-foreground">Free to ask. {settings.turnaround}</p>
    </form>
  );
}

function Pills({
  name,
  label,
  options,
  value,
  onChange,
}: {
  name: string;
  label: string;
  options: string[];
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className={cn(
              "cursor-pointer rounded-full px-4 py-2 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand has-[:focus-visible]:ring-offset-2",
              value === option ? "bg-brand text-brand-ink" : "bg-brand-soft/60 text-foreground hover:bg-brand-soft",
            )}
          >
            <input type="radio" name={name} className="sr-only" checked={value === option} onChange={() => onChange(option)} />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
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
