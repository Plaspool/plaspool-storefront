import type { Metadata } from "next";
import { ArrowRight, BadgeCheck, FileBox, Truck } from "lucide-react";
import { Link } from "../components/link";
import { redirect } from "next/navigation";
import { readLaunch } from "./launch";
import { MyPrints } from "./my-prints";
import { PrintEnquiry } from "./print-enquiry";
import { PrintFilm } from "./print-film";
import { RequestForm } from "./request-form";
import { StepClip } from "./step-clip";

const DESCRIPTION =
  "No 3D printer? Tell us what you need and we'll print it and deliver it anywhere in Nigeria.";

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
  { clip: "send", title: "Send your file", text: "Pick a material and colour." },
  { clip: "price", title: "Get a price", text: "We check it and email you." },
  { clip: "print", title: "We print it", text: "Only after you accept and pay." },
  { clip: "deliver", title: "It comes to you", text: "Delivered to your door." },
];

const PROMISES = [
  { icon: BadgeCheck, text: "Free to ask for a price" },
  { icon: FileBox, text: "STL, 3MF, OBJ or STEP" },
  { icon: Truck, text: "Delivery across Nigeria" },
];

export async function PrintRequestsPage() {
  if (!(await readLaunch()).launched) return <PrintEnquiry />;
  return (
    <>
      <section className="relative isolate flex min-h-[calc(100svh-6.5rem)] items-end overflow-hidden bg-[#f1eff8] text-[#1d1747] lg:max-h-[54rem] lg:min-h-[min(42rem,calc(100svh-6.5rem))] lg:items-center">
        <PrintFilm />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-10 pt-[98vw] sm:px-6 sm:pt-[31rem] lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <h1 className="text-[min(2.6rem,10.4vw)] font-semibold leading-[1.05] tracking-tight sm:text-5xl xl:text-7xl">
              No 3D printer? <span className="block">Use ours.</span>
            </h1>
            <p className="mt-4 max-w-md text-lg text-[#1d1747]/80">
              Send the file, choose the look and we bring it to your door.
            </p>
            <div className="mt-7 flex flex-col gap-x-6 gap-y-2 sm:flex-row sm:items-center">
              <Link
                href="/3d-printing/new"
                className="inline-flex h-13 items-center justify-center rounded-lg bg-[#241d52] px-7 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#33297f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#241d52] focus-visible:ring-offset-2"
              >
                Start a print
                <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
              </Link>
              <Link href="/account/prints" className="py-2.5 text-center text-sm font-medium text-[#1d1747] underline-offset-4 hover:underline">
                See your requests
              </Link>
            </div>
            <ul className="mt-6 hidden flex-wrap gap-x-6 gap-y-2 text-sm text-[#1d1747]/75 sm:flex">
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
        <ol className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
          {STEPS.map(({ clip, title, text }, i) => (
            <li key={title}>
              <StepClip name={clip} />
              <p className="mt-4 font-semibold text-foreground">
                <span className="mr-2 text-brand/50">{i + 1}</span>
                {title}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14 flex flex-col gap-6 rounded-2xl bg-[#241d52] p-7 text-white sm:mt-20 sm:flex-row sm:items-center sm:justify-between sm:p-10">
        <div>
          <h2 className="text-xl font-semibold sm:text-2xl">Got a file ready?</h2>
          <p className="mt-1 text-white/80">Asking takes about two minutes. You pay nothing until you say yes.</p>
        </div>
        <Link
          href="/3d-printing/new"
          className="inline-flex h-12 shrink-0 items-center justify-center rounded-lg bg-white px-7 text-base font-semibold text-[#1d1747] transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#241d52]"
        >
          Start a print
          <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
        </Link>
      </section>
      </div>
    </>
  );
}

export async function NewPrintPage() {
  if (!(await readLaunch()).launched) redirect("/3d-printing");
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
