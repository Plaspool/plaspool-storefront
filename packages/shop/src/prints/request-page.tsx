import type { Metadata } from "next";
import { RequestForm } from "./request-form";

export const printRequestMetadata: Metadata = {
  title: "Get it 3D printed",
  description:
    "Send us your 3D model and we'll print it and deliver it anywhere in Nigeria. STL, 3MF, OBJ and STEP files. Pay only after you accept the price.",
  alternates: { canonical: "/3d-printing" },
};

const STEPS = [
  ["Send your model", "Tell us the material, colour and size."],
  ["Get a price", "We check the file and email you."],
  ["Pay and receive it", "We print it and deliver it to you."],
] as const;

export function PrintRequestsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Get it 3D printed</h1>
      <p className="mt-3 text-base leading-7 text-muted-foreground">
        Send your model. Nothing is charged until you accept our price.
      </p>
      <ol className="mb-10 mt-6 grid gap-4 border-y border-brand-line py-5 sm:grid-cols-3">
        {STEPS.map(([title, body], i) => (
          <li key={title} className="flex gap-3 sm:block">
            <span className="font-mono text-sm text-muted-foreground">{i + 1}</span>
            <span>
              <span className="block text-sm font-semibold text-foreground">{title}</span>
              <span className="block text-sm text-muted-foreground">{body}</span>
            </span>
          </li>
        ))}
      </ol>
      <RequestForm />
    </div>
  );
}
