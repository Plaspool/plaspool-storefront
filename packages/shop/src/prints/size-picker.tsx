"use client";

import * as React from "react";
import { Link2, Link2Off } from "lucide-react";
import { Input, cn } from "@plaspool/ui";
import { SIDE_COLOURS, describeSize, type Trio } from "./looks";

const SIDES = ["Length", "Width", "Height"] as const;
const PER_UNIT = { mm: 1, cm: 10 } as const;
type Unit = keyof typeof PER_UNIT;

const MAX_MM = 3000;
const tidy = (n: number) => String(Math.round(n * 100) / 100);

/** Asks for a size in numbers. Reports it in mm, or null until all three sides are there. */
export function SizePicker({ fromFile, onChange }: { fromFile: Trio | null; onChange: (size: Trio | null) => void }) {
  const original = fromFile;
  const [unit, setUnit] = React.useState<Unit>("mm");
  const [typed, setTyped] = React.useState<[string, string, string]>(
    original ? (original.map((n) => tidy(Math.round(n * 10) / 10)) as [string, string, string]) : ["", "", ""],
  );
  const [locked, setLocked] = React.useState(original !== null);

  const mm = typed.map((t) => (Number(t) || 0) * PER_UNIT[unit]) as Trio;
  const complete = mm.every((n) => n > 0);

  const [l, w, h] = mm;
  const report = React.useRef(onChange);
  React.useEffect(() => {
    report.current = onChange;
  });
  React.useEffect(() => report.current(complete ? [l, w, h] : null), [complete, l, w, h]);

  function set(side: number, value: string) {
    const next = Number(value);
    if (locked && original && original[side]! > 0 && next > 0) {
      const scale = (next * PER_UNIT[unit]) / original[side]!;
      setTyped(original.map((n, i) => (i === side ? value : tidy((n * scale) / PER_UNIT[unit]))) as typeof typed);
      return;
    }
    setTyped((was) => was.map((t, i) => (i === side ? value : t)) as typeof typed);
  }

  function switchTo(next: Unit) {
    setTyped((was) => was.map((t) => (t ? tidy((Number(t) * PER_UNIT[unit]) / PER_UNIT[next]) : "")) as typeof typed);
    setUnit(next);
  }

  function toggleLock() {
    if (!locked && original) {
      const scale = mm[0] > 0 && original[0] > 0 ? mm[0] / original[0] : 1;
      setTyped(original.map((n) => tidy((n * scale) / PER_UNIT[unit])) as typeof typed);
    }
    setLocked((was) => !was);
  }

  const resized =
    original !== null && complete && original.some((n, i) => Math.abs(n - mm[i]!) > Math.max(0.1, n * 0.005));

  return (
    <fieldset className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-4">
        <legend className="float-left text-sm text-muted-foreground">Finished size</legend>
        <div role="group" aria-label="Units" className="flex rounded-full bg-brand-soft/60 p-0.5 text-xs font-medium">
          {(Object.keys(PER_UNIT) as Unit[]).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={unit === option}
              onClick={() => unit !== option && switchTo(option)}
              className={cn(
                "rounded-full px-3 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                unit === option ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <p aria-live="polite" className="text-lg font-semibold text-foreground">
        {complete ? describeSize(mm) : "How big should it be?"}
      </p>

      <div className="mt-3 grid grid-cols-3 gap-3">
        {SIDES.map((side, i) => (
          <div key={side}>
            <label htmlFor={`print-size-${i}`} className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: SIDE_COLOURS[i] }} />
              {side}
            </label>
            <div className="relative">
              <Input
                id={`print-size-${i}`}
                type="number"
                inputMode="decimal"
                required
                step="any"
                min={1 / PER_UNIT[unit]}
                max={MAX_MM / PER_UNIT[unit]}
                value={typed[i]}
                onChange={(e) => set(i, e.target.value)}
                className="pr-10 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
                {unit}
              </span>
            </div>
          </div>
        ))}
      </div>

      {original && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
          <button
            type="button"
            aria-pressed={locked}
            onClick={toggleLock}
            className="flex items-center gap-2 py-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            {locked ? <Link2 aria-hidden="true" className="h-4 w-4 text-brand" /> : <Link2Off aria-hidden="true" className="h-4 w-4" />}
            {locked ? "Keeps its shape" : "Sides change freely"}
          </button>
          {resized ? (
            <button
              type="button"
              onClick={() => setTyped(original.map((n) => tidy(Math.round((n / PER_UNIT[unit]) * 100) / 100)) as typeof typed)}
              className="py-1 font-medium text-brand underline-offset-4 hover:underline"
            >
              Back to file size
            </button>
          ) : (
            <span className="py-1 text-muted-foreground">Read from your file</span>
          )}
        </div>
      )}
    </fieldset>
  );
}
