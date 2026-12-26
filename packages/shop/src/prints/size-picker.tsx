"use client";

import * as React from "react";
import { Link2, Link2Off } from "lucide-react";
import { Input, cn } from "@plaspool/ui";
import type { ModelSize } from "./model-preview";

const SIDES = ["Length", "Width", "Height"] as const;
const PER_UNIT = { mm: 1, cm: 10 } as const;
type Unit = keyof typeof PER_UNIT;
type Trio = [number, number, number];

const MAX_MM = 3000;
const tidy = (n: number) => String(Math.round(n * 100) / 100);

/** A rectangle on the front of something, as fractions: left, bottom, width, height. */
type Mark = [number, number, number, number];

/** Things people can picture, as length, width and height in mm. */
const FAMILIAR: { name: string; upTo: number; size: Trio; marks: Mark[] }[] = [
  {
    name: "a bank card",
    upTo: 110,
    size: [86, 1, 54],
    marks: [[0.1, 0.48, 0.16, 0.22], [0.1, 0.24, 0.8, 0.07], [0.1, 0.1, 0.4, 0.06]],
  },
  { name: "a phone", upTo: 240, size: [72, 8, 150], marks: [[0.07, 0.04, 0.86, 0.92]] },
  {
    name: "an A4 page",
    upTo: Infinity,
    size: [210, 1, 297],
    marks: [[0.12, 0.82, 0.45, 0.05], ...[0.68, 0.58, 0.48, 0.38, 0.28].map((y): Mark => [0.12, y, 0.76, 0.025])],
  },
];

function describe(mm: Trio, familiar: (typeof FAMILIAR)[number]): string {
  const ratio = Math.max(...mm) / Math.max(...familiar.size);
  if (ratio < 0.4) return `Much smaller than ${familiar.name}`;
  if (ratio < 0.85) return `Smaller than ${familiar.name}`;
  if (ratio <= 1.15) return `About as long as ${familiar.name}`;
  if (ratio < 1.8) return `A bit longer than ${familiar.name}`;
  if (ratio < 2.5) return `About twice as long as ${familiar.name}`;
  return `About ${Math.round(ratio)} times as long as ${familiar.name}`;
}

/** Asks for a size in numbers. Reports it as "80 x 40 x 50 mm", or "" until all three are there. */
export function SizePicker({ fromFile, onChange }: { fromFile: ModelSize | null; onChange: (size: string) => void }) {
  const original: Trio | null = fromFile ? [fromFile.x, fromFile.y, fromFile.z] : null;
  const [unit, setUnit] = React.useState<Unit>("mm");
  const [typed, setTyped] = React.useState<[string, string, string]>(
    original ? (original.map((n) => tidy(Math.round(n * 10) / 10)) as [string, string, string]) : ["", "", ""],
  );
  const [locked, setLocked] = React.useState(original !== null);
  const [active, setActive] = React.useState<number | null>(null);

  const mm = typed.map((t) => (Number(t) || 0) * PER_UNIT[unit]) as Trio;
  const complete = mm.every((n) => n > 0);
  const text = complete ? `${mm.map((n) => tidy(Math.round(n * 10) / 10)).join(" x ")} mm` : "";

  const report = React.useRef(onChange);
  React.useEffect(() => {
    report.current = onChange;
  });
  React.useEffect(() => report.current(text), [text]);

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
        <legend className="float-left text-sm font-medium text-foreground">Finished size</legend>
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

      <SizeDrawing mm={complete ? mm : null} active={active} />

      <div className="mt-3 grid grid-cols-3 gap-3">
        {SIDES.map((side, i) => (
          <div key={side}>
            <label htmlFor={`print-size-${i}`} className="mb-1 block text-xs text-muted-foreground">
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
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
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

const COS = Math.cos(Math.PI / 6);
const VIEW = { w: 340, h: 180, pad: 22, gap: 30 };

const spread = ([l, w, h]: Trio) => ({ w: (l + w) * COS, h: (l + w) / 2 + h });

/** The print and a familiar object, both drawn at the same scale. */
function SizeDrawing({ mm, active }: { mm: Trio | null; active: number | null }) {
  if (!mm) {
    return (
      <div className="grid h-40 place-items-center rounded-xl bg-brand-soft/40 px-6 text-center text-sm text-muted-foreground">
        Fill in the three sides to see how big it is.
      </div>
    );
  }
  const longest = Math.max(...mm);
  const familiar = FAMILIAR.find((f) => longest <= f.upTo)!;
  const mine = spread(mm);
  const theirs = spread(familiar.size);
  const scale = Math.min(
    (VIEW.w - VIEW.pad * 2 - VIEW.gap) / (mine.w + theirs.w),
    (VIEW.h - VIEW.pad * 2) / Math.max(mine.h, theirs.h),
  );
  const total = (mine.w + theirs.w) * scale + VIEW.gap;
  const left = (VIEW.w - total) / 2;
  const floor = VIEW.h - VIEW.pad;
  const caption = describe(mm, familiar);

  return (
    <figure className="rounded-xl bg-brand-soft/40 px-4 pb-4 pt-2">
      <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} role="img" aria-label={caption} className="mx-auto block w-full max-w-sm">
        <Block size={mm} scale={scale} x={left} floor={floor} active={active} />
        <Block size={familiar.size} scale={scale} x={left + mine.w * scale + VIEW.gap} floor={floor} marks={familiar.marks} />
      </svg>
      <figcaption className="text-center text-sm font-medium text-foreground">{caption}</figcaption>
    </figure>
  );
}

/** A box seen from its corner. `x` is its left edge, `floor` its lowest point. */
function Block({
  size: [l, w, h],
  scale,
  x,
  floor,
  active = null,
  marks,
}: {
  size: Trio;
  scale: number;
  x: number;
  floor: number;
  active?: number | null;
  marks?: Mark[];
}) {
  const at = (a: number, b: number, c: number): [number, number] => [
    x + (a + (w - b)) * COS * scale,
    floor - ((l - a + (w - b)) / 2 + c) * scale,
  ];
  const path = (...points: [number, number][]) => `M${points.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}Z`;
  /* Sides seen: the front (length by height), the right end (width by height) and the top. */
  const front = path(at(0, w, 0), at(l, w, 0), at(l, w, h), at(0, w, h));
  const end = path(at(l, w, 0), at(l, 0, 0), at(l, 0, h), at(l, w, h));
  const top = path(at(0, w, h), at(l, w, h), at(l, 0, h), at(0, 0, h));

  if (marks) {
    return (
      <g strokeLinejoin="round">
        <g className="fill-background stroke-muted-foreground" strokeWidth="1.25">
          <path d={end} />
          <path d={top} />
          <path d={front} />
        </g>
        {marks.map(([a, c, across, up]) => (
          <path
            key={`${a} ${c}`}
            className="fill-brand-line"
            d={path(at(a * l, w, c * h), at((a + across) * l, w, c * h), at((a + across) * l, w, (c + up) * h), at(a * l, w, (c + up) * h))}
          />
        ))}
      </g>
    );
  }
  const edges: [[number, number], [number, number]][] = [
    [at(0, w, 0), at(l, w, 0)],
    [at(l, w, 0), at(l, 0, 0)],
    [at(0, w, 0), at(0, w, h)],
  ];
  return (
    <g strokeLinejoin="round">
      <path d={front} fill="#8f88c4" />
      <path d={end} fill="#231c50" />
      <path d={top} fill="#cbc6e6" />
      {edges.map(([from, to], i) => (
        <g key={SIDES[i]}>
          {active === i && (
            <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke="#f58a24" strokeWidth="4" strokeLinecap="round" />
          )}
          <text
            x={(from[0] + to[0]) / 2 + (i === 1 ? 8 : -8)}
            y={(from[1] + to[1]) / 2 + (i === 2 ? 4 : 12)}
            textAnchor={i === 1 ? "start" : "end"}
            className={cn("text-[11px] font-semibold", active === i ? "fill-[#c25e00]" : "fill-muted-foreground")}
          >
            {SIDES[i]![0]}
          </text>
        </g>
      ))}
    </g>
  );
}
