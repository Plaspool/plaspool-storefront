"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { Button, Input, Skeleton, Textarea, cn } from "@plaspool/ui";
import { signInHref } from "../account/sign-in-href";
import { Field, NATIVE_SELECT_CLASSES } from "../checkout/address-field";
import { Link } from "../components/link";
import { troubleNow } from "../data/http";
import { readShopSession } from "../data/auth-api";
import type { Address } from "../data/checkout-api";
import { DeliveryAddress } from "./delivery-address";
import { FileDrop } from "./file-drop";
import { ABOUT_MATERIAL, type Trio } from "./looks";
import { ModelPreview, canPreview, type MeasuredModel } from "./model-preview";
import { SizePicker } from "./size-picker";
import { createPrint, fileProblem, readPrintSettings, uploadModel, type PrintSettings } from "./prints-api";

const PATH = "/3d-printing/new";

const STEPS = [
  { name: "Material", ask: "What should we print it in?" },
  { name: "Colour", ask: "Pick a colour" },
  { name: "Model", ask: "Add your 3D model" },
  { name: "Size", ask: "Check the size" },
  { name: "Details", ask: "A few details" },
  { name: "Delivery", ask: "Where should we bring it?" },
];
const [MATERIAL, COLOUR, MODEL, SIZE, DELIVERY] = [0, 1, 2, 3, 5];
const UNSURE = "Not sure";

const FINISHES = [
  { value: "draft", label: "Draft", about: "Lines show" },
  { value: "standard", label: "Standard", about: "Neat" },
  { value: "fine", label: "Fine", about: "Smoothest" },
];

/** mm in one of what the file was made in. */
const MADE_IN = { millimetres: 1, centimetres: 10, inches: 25.4, metres: 1000 };
type MadeIn = keyof typeof MADE_IN;

const sizeText = (mm: Trio) => `${mm.map((n) => Math.round(n * 10) / 10).join(" x ")} mm`;

/** Whether it fits no matter how it is stood. */
function tooBig(size: Trio, limit: Trio): boolean {
  const [a, b] = [size, limit].map((sides) => [...sides].sort((x, y) => x - y)) as [Trio, Trio];
  return a.some((side, i) => side > b[i]! + 0.5);
}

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
      <Notice title="We couldn't load the form" body={troubleNow().body}>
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
  const [size, setSize] = React.useState<Trio | null>(null);
  const [measured, setMeasured] = React.useState<MeasuredModel | null>(null);
  const [madeIn, setMadeIn] = React.useState<MadeIn | null>(null);
  const [finish, setFinish] = React.useState("standard");
  const [address, setAddress] = React.useState<Address | null>(null);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const materials = [...settings.materials, ...(settings.notSure ? [UNSURE] : [])];
  /* With one material there is nothing to choose. */
  const steps = STEPS.map((_, i) => i).filter((i) => i !== MATERIAL || materials.length > 1);
  const [step, setStep] = React.useState(steps[0]!);
  const [material, setMaterial] = React.useState(materials[0] ?? UNSURE);
  const coloursFor = (name: string) => settings.colours.filter((c) => !settings.without[name]?.includes(c.name));
  const colours = coloursFor(material);
  const only = (name: string) => (!settings.otherColours && coloursFor(name).length === 1 ? coloursFor(name)[0]!.name : "");
  const [colour, setColour] = React.useState(() => only(material));
  const known = colours.find((c) => c.name.toLowerCase() === colour.trim().toLowerCase());
  const missing = !known && settings.colours.some((c) => c.name.toLowerCase() === colour.trim().toLowerCase());
  const [quantity, setQuantity] = React.useState("1");
  const form = React.useRef<HTMLFormElement>(null);

  function go(next: number) {
    for (let at = step; at < next; at++) {
      if (at === COLOUR && !colour.trim()) return setError("Pick a colour first.");
      if (at === COLOUR && missing) return setError(`We don't have ${colour.trim()} in ${material} right now. Pick another.`);
      if (at === MODEL && !file) return setError("Add your 3D model first.");
      const wrong = [...(form.current?.querySelectorAll<HTMLInputElement>(`[data-step="${at}"] :is(input, select, textarea)`) ?? [])].find(
        (field) => !field.checkValidity(),
      );
      if (wrong) return void wrong.reportValidity();
    }
    setError(null);
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function pickMaterial(next: string) {
    setMaterial(next);
    const listed = settings.colours.some((c) => c.name === colour);
    if (!colour || (listed && !coloursFor(next).some((c) => c.name === colour))) setColour(only(next));
  }

  function pick(next: File) {
    const problem = fileProblem(next, settings);
    setError(problem);
    if (problem) return;
    if (!name || (file && name === nameFrom(file.name))) setName(nameFrom(next.name));
    setMeasured(null);
    setMadeIn(null);
    setFile(next);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    if (step < STEPS.length - 1) return go(step + 1);
    if (!e.currentTarget.reportValidity()) return;
    if (!file) return setError("Add your 3D model first.");
    if (!size) return setStep(SIZE);
    if (!address) return setError("We can't deliver to that address yet.");
    const typed = new FormData(e.currentTarget);
    const optional = (key: string) => {
      const value = String(typed.get(key) ?? "").trim();
      return value ? { [key]: value } : {};
    };
    setSending(true);
    setError(null);
    const made = await createPrint(
      {
        name: name.trim(),
        size: sizeText(size),
        material,
        colour: colour.trim(),
        quantity: Number(quantity),
        strength: String(typed.get("strength")),
        quality: finish,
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

  const perUnit = MADE_IN[madeIn ?? "millimetres"];
  const modelSize = React.useMemo(
    () => (measured ? (measured.size.map((n) => n * perUnit) as Trio) : null),
    [measured, perUnit],
  );
  const viewable = file && canPreview(file.name, file.size) ? file : null;
  const last = step === STEPS.length - 1;

  return (
    <form ref={form} onSubmit={submit} noValidate>
      <ol className="mb-6 flex gap-1.5 sm:mb-8 sm:gap-2">
        {steps.map((i) => ({ i, label: STEPS[i]!.name })).map(({ i, label }) => (
          <li key={label} className="flex-1" aria-current={i === step ? "step" : undefined}>
            <button
              type="button"
              aria-label={label}
              disabled={sending || i > step}
              onClick={() => go(i)}
              className="block w-full rounded py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              <span className={cn("block h-1 rounded-full transition-colors", i <= step ? "bg-brand" : "bg-brand-soft")} />
              <span
                className={cn(
                  "mt-2 hidden items-center gap-1 text-sm sm:flex",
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

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
        <div className={cn("min-w-0", step > SIZE && "hidden lg:block")}>
          <div className="lg:sticky lg:top-24">
            <ModelPreview
              material={material}
              colour={colour}
              hex={known?.hex}
              model={viewable && { key: `${viewable.name}-${viewable.lastModified}-${viewable.size}`, name: viewable.name, load: () => viewable.arrayBuffer() }}
              finish={finish}
              compare={step === SIZE ? size : null}
              turnable={step === MODEL}
              onMeasure={setMeasured}
              className="lg:h-[28rem]"
            />
            <p className="mt-3 hidden text-center text-sm text-muted-foreground lg:block">
              {[colour, material === UNSURE ? "" : material].filter(Boolean).join(" ")}
              {file && size ? `, ${sizeText(size)}` : ""}
            </p>
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-sm text-muted-foreground sm:hidden">
            Step {steps.indexOf(step) + 1} of {steps.length}
          </p>
          <h2 className="mb-5 text-xl font-semibold text-foreground">{STEPS[step]!.ask}</h2>

          <div data-step={0} hidden={step !== 0}>
            <fieldset className="grid grid-cols-2 gap-2">
              <legend className="sr-only">Material</legend>
              {materials.map((option) => (
                <label
                  key={option}
                  className={cn(
                    "cursor-pointer rounded-xl px-4 py-3 ring-inset transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground",
                    material === option ? "bg-brand text-brand-ink" : "bg-brand-soft/50 text-foreground hover:bg-brand-soft",
                  )}
                >
                  <input type="radio" name="material" className="sr-only" checked={material === option} onChange={() => pickMaterial(option)} />
                  <span className="block font-semibold">{option}</span>
                  <span className={cn("mt-0.5 block text-xs leading-5", material === option ? "text-brand-ink/80" : "text-muted-foreground")}>
                    {option === UNSURE ? "We'll choose what suits it." : ABOUT_MATERIAL[option]}
                  </span>
                </label>
              ))}
            </fieldset>
          </div>

          <div data-step={COLOUR} hidden={step !== COLOUR}>
            <fieldset className="grid grid-cols-4 gap-y-4 sm:grid-cols-6 lg:grid-cols-4">
              <legend className="sr-only">Colour</legend>
              {colours.map(({ name: option, hex }) => (
                <label key={option} className="flex cursor-pointer flex-col items-center gap-1.5 text-xs text-foreground">
                  <input type="radio" name="colour-pick" className="peer sr-only" checked={colour === option} onChange={() => setColour(option)} />
                  <span
                    aria-hidden="true"
                    style={{ background: option === "Clear" ? "linear-gradient(135deg,#fff 35%,#cfdbe4 50%,#fff 65%)" : hex }}
                    className="h-11 w-11 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)] ring-offset-2 ring-offset-background transition-transform hover:scale-105 peer-checked:ring-2 peer-checked:ring-brand peer-focus-visible:ring-2 peer-focus-visible:ring-foreground"
                  />
                  <span className={colour === option ? "font-semibold" : ""}>{option}</span>
                </label>
              ))}
            </fieldset>
            {settings.otherColours && (
              <Input
                aria-label="Another colour"
                maxLength={60}
                value={colours.some((c) => c.name === colour) ? "" : colour}
                onChange={(e) => setColour(e.target.value)}
                placeholder={colours.length ? "Or type one, like navy blue" : "Type a colour, like navy blue"}
                className={colours.length ? "mt-6" : ""}
              />
            )}
            <fieldset className="mt-6">
              <legend className="mb-2 text-sm font-medium text-foreground">How smooth?</legend>
              <div className="grid grid-cols-3 gap-2">
                {FINISHES.map(({ value, label, about }) => (
                  <label
                    key={value}
                    className={cn(
                      "cursor-pointer rounded-xl px-3 py-2.5 ring-inset transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground",
                      finish === value ? "bg-brand text-brand-ink" : "bg-brand-soft/50 text-foreground hover:bg-brand-soft",
                    )}
                  >
                    <input type="radio" name="finish" className="sr-only" checked={finish === value} onChange={() => setFinish(value)} />
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className={cn("block text-xs", finish === value ? "text-brand-ink/80" : "text-muted-foreground")}>{about}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div data-step={MODEL} hidden={step !== MODEL}>
            <FileDrop settings={settings} fileName={file?.name ?? null} progress={progress} onFile={pick} />
          </div>

          <div data-step={SIZE} hidden={step !== SIZE}>
            {measured && !measured.knownUnits && (
              <UnitCheck size={measured.size} value={madeIn} onChange={setMadeIn} />
            )}
            <SizePicker key={modelSize ? modelSize.join(" ") : "typed"} fromFile={modelSize} onChange={setSize} />
            {size && settings.maxSize && tooBig(size, settings.maxSize) && (
              <p className="mt-4 text-sm text-muted-foreground">
                That&apos;s bigger than our printer ({sizeText(settings.maxSize)}). We may print it in parts.
              </p>
            )}
          </div>

          <div data-step={4} hidden={step !== 4}>
            <div className="flex flex-col gap-5">
              <Field id="print-name" label="What is it?" required>
                <Input id="print-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="Laptop stand bracket" />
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
                  className="max-w-32"
                />
              </Field>
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-brand [&::-webkit-details-marker]:hidden">
                  More options
                  <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-open:rotate-180" />
                </summary>
                <div className="mt-4 flex flex-col gap-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Choice name="strength" label="Strength" initial="standard" options={["light", "standard", "strong", "solid"]} />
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

          {step === DELIVERY && (
            <div className="flex flex-col gap-6">
              <div className="rounded-xl bg-brand-soft/50 px-4 py-3">
                <p className="truncate text-sm font-semibold text-foreground">{name}</p>
                <p className="text-sm text-muted-foreground">
                  {quantity} x {colour}, {material === UNSURE ? "material not sure" : material}
                  {size ? `, ${sizeText(size)}` : ""}
                </p>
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
            {step !== steps[0] && (
              <Button type="button" variant="ghost" className="h-12 px-5" disabled={sending} onClick={() => go(step - 1)}>
                Back
              </Button>
            )}
            <Button type="submit" tone="primary" className="h-12 flex-1 text-base" disabled={sending}>
              {sending && <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />}
              {progress !== null ? `Uploading ${progress}%` : last ? "Ask for a price" : "Continue"}
            </Button>
          </div>
          <p className="mt-3 text-center text-sm text-muted-foreground">Free to ask. {settings.turnaround}</p>
        </div>
      </div>
    </form>
  );
}

/** STL and OBJ files hold numbers without units, so a size that looks wrong is worth a question. */
function UnitCheck({ size, value, onChange }: { size: Trio; value: MadeIn | null; onChange: (next: MadeIn) => void }) {
  const longest = Math.max(...size);
  const guess: MadeIn | null = longest < 1 ? "metres" : longest < 12 ? "inches" : null;
  const huge = longest > 1000;
  if (!guess && !huge && !value) return null;
  const asking = value === null;
  return (
    <div className="mb-6 rounded-xl bg-brand-soft/60 p-4">
      <p className="text-sm font-semibold text-foreground">
        {!asking ? `Your model is in ${value}` : guess ? `This looks tiny. Is it in ${guess}?` : "This is over a metre long. Is that right?"}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {(Object.keys(MADE_IN) as MadeIn[]).map((option) => {
          const picked = asking ? option === guess : option === value;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={option === value}
              onClick={() => onChange(option)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                picked ? "bg-brand text-brand-ink" : "bg-background text-foreground hover:bg-brand-soft",
              )}
            >
              {asking && option === guess ? `Yes, ${option}` : option[0]!.toUpperCase() + option.slice(1)}
            </button>
          );
        })}
      </div>
    </div>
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
