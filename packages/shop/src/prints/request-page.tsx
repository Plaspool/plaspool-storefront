import type { Metadata } from "next";
import { ArrowRight, BadgeCheck, FileBox, Truck } from "lucide-react";
import { Button } from "@plaspool/ui";
import { Link } from "../components/link";
import { MyPrints } from "./my-prints";
import { PrintFilm } from "./print-film";
import { RequestForm } from "./request-form";
import { DeliverArt, PriceArt, PrinterArt, SendArt } from "./step-art";

const DESCRIPTION =
  "No 3D printer? Send us your model and we'll print it and deliver it anywhere in Nigeria. STL, 3MF, OBJ and STEP files. Pay only after you accept the price.";

export const printRequestMetadata: Metadata = {
  title: "Get it 3D printed",
  description: DESCRIPTION,
  alternates: { canonical: "/3d-printing" },
};

export const newPrintMetadata: Metadata = {
  title: "Start a 3D print",
  description: DESCRIPTION,
  alternates: { canonical: "/3d-printing/new" },
};

const STEPS = [
  { art: SendArt, title: "Send your file", text: "Pick a material and colour." },
  { art: PriceArt, title: "Get a price", text: "We check it and email you." },
  { art: PrinterArt, title: "We print it", text: "Only after you accept and pay." },
  { art: DeliverArt, title: "It comes to you", text: "Delivered to your door." },
];

const PROMISES = [
  { icon: BadgeCheck, text: "Free to ask for a price" },
  { icon: FileBox, text: "STL, 3MF, OBJ or STEP" },
  { icon: Truck, text: "Delivery across Nigeria" },
];

function Start({ className }: { className?: string }) {
  return (
    <Button asChild tone="primary" className={`h-12 px-7 text-base ${className ?? ""}`}>
      <Link href="/3d-printing/new">
        Start a print
        <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
      </Link>
    </Button>
  );
}

export function PrintRequestsPage() {
  return (
    <>
      <section className="relative isolate flex min-h-[calc(100svh-6.5rem)] items-end overflow-hidden bg-[#100c30] text-white lg:max-h-[54rem] lg:min-h-[min(42rem,calc(100svh-6.5rem))] lg:items-center">
        <PrintFilm />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-10 pt-[90vw] sm:px-6 sm:pt-[31rem] lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <h1 className="text-[min(2.6rem,10.4vw)] font-semibold leading-[1.05] tracking-tight sm:text-5xl xl:text-7xl">
              No 3D printer? <span className="block">Use ours.</span>
            </h1>
            <p className="mt-4 max-w-md text-lg text-white/80">
              Send the file, choose the look and we bring it to your door.
            </p>
            <div className="mt-7 flex flex-col gap-x-6 gap-y-2 sm:flex-row sm:items-center">
              <Link
                href="/3d-printing/new"
                className="inline-flex h-13 items-center justify-center rounded-lg bg-white px-7 py-3.5 text-base font-semibold text-[#1d1747] transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f0b2c]"
              >
                Start a print
                <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
              </Link>
              <Link href="/account/prints" className="py-2.5 text-center text-sm font-medium text-white underline-offset-4 hover:underline">
                See your requests
              </Link>
            </div>
            <ul className="mt-6 hidden flex-wrap gap-x-6 gap-y-2 text-sm text-white/75 sm:flex">
              {PROMISES.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2">
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
      <MyPrints />

      <section aria-labelledby="how-prints-work" className="mt-14 sm:mt-20">
        <h2 id="how-prints-work" className="text-xl font-semibold text-foreground sm:text-2xl">
          How it works
        </h2>
        <ol className="mt-8 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {STEPS.map(({ art: Art, title, text }, i) => (
            <li key={title}>
              <Art />
              <p className="mt-4 font-semibold text-foreground">
                <span className="mr-2 text-brand/50">{i + 1}</span>
                {title}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14 flex flex-col gap-6 rounded-2xl bg-brand-soft/60 p-7 sm:mt-20 sm:flex-row sm:items-center sm:justify-between sm:p-10">
        <div>
          <h2 className="text-xl font-semibold text-foreground sm:text-2xl">Got a file ready?</h2>
          <p className="mt-1 text-muted-foreground">Asking takes about two minutes. You pay nothing until you say yes.</p>
        </div>
        <Start className="shrink-0" />
      </section>
      </div>
    </>
  );
}

export function NewPrintPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pb-24 sm:pt-12">
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Start a print</h1>
        <Link href="/account/prints" className="shrink-0 text-sm font-medium text-brand underline-offset-4 hover:underline">
          Your requests
        </Link>
      </div>
      <RequestForm />
    </div>
  );
}
