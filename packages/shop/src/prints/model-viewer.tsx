"use client";

import * as React from "react";
import { Play, Rotate3d, RotateCw } from "lucide-react";
import { cn } from "@plaspool/ui";
import type { Trio } from "./looks";
import { readModel } from "./read-model";
import { SAMPLES, type SampleName } from "./samples";
import { StageScene } from "./stage-scene";

export interface MeasuredModel {
  /** In the file's own numbers, or mm when the file says what they mean. */
  size: Trio;
  knownUnits: boolean;
}

export interface ModelViewerProps {
  material: string;
  colour: string;
  /** The exact shade, when the shop has set one. */
  hex?: string;
  finish?: string;
  /** What to show. Nothing shows a printed sample instead. */
  model?: { key: string; name: string; load: () => Promise<ArrayBuffer> } | null;
  compare?: Trio | null;
  /** Offers to stand the model on another side. */
  turnable?: boolean;
  onMeasure?: (model: MeasuredModel | null) => void;
  className?: string;
}

const CHIP =
  "flex h-8 items-center gap-1.5 rounded-full bg-background/80 px-3 text-xs font-medium text-foreground backdrop-blur transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

/** A print you can turn round, in its material and colour. */
export default function ModelViewer({
  material,
  colour,
  hex,
  finish = "standard",
  model = null,
  compare = null,
  turnable = false,
  onMeasure,
  className,
}: ModelViewerProps) {
  const host = React.useRef<HTMLDivElement>(null);
  const stage = React.useRef<StageScene | null>(null);
  const [supported, setSupported] = React.useState(true);
  const [settled, setSettled] = React.useState<{ key: string; readable: boolean; knownUnits: boolean } | null>(null);
  const [sample, setSample] = React.useState<SampleName>("vase");
  const [touched, setTouched] = React.useState(false);
  const latest = React.useRef({ model, onMeasure, sample });
  React.useEffect(() => {
    latest.current = { model, onMeasure, sample };
  });

  React.useEffect(() => {
    try {
      stage.current = new StageScene(host.current!);
    } catch {
      queueMicrotask(() => setSupported(false));
    }
    return () => {
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);

  const [l, w, h] = compare ?? [0, 0, 0];
  React.useEffect(() => {
    stage.current?.update({ material, colour, hex, finish, compare: l && w && h ? [l, w, h] : null });
  }, [material, colour, hex, finish, l, w, h]);

  const key = model?.key ?? null;
  React.useEffect(() => {
    const wanted = latest.current.model;
    if (!stage.current) return;
    if (!wanted) return stage.current.showSample(latest.current.sample);
    let live = true;
    wanted
      .load()
      .then((data) => readModel(data, wanted.name))
      .then(({ object, knownUnits }) => {
        if (!live || !stage.current) return;
        const size = stage.current.show(object);
        setSettled({ key: wanted.key, readable: true, knownUnits });
        latest.current.onMeasure?.({ size, knownUnits });
      })
      .catch(() => {
        if (!live) return;
        stage.current?.showSample(latest.current.sample);
        setSettled({ key: wanted.key, readable: false, knownUnits: false });
        latest.current.onMeasure?.(null);
      });
    return () => {
      live = false;
    };
  }, [key]);

  const loading = supported && key !== null && settled?.key !== key;
  const standIn = !loading && key !== null && !settled?.readable;
  const showing = !loading && (key === null || standIn);
  const message = !supported
    ? "This browser can't show 3D. You can still carry on."
    : loading
      ? "Opening your model…"
      : standIn
        ? "We can't show this file. Here's a sample instead."
        : null;

  return (
    <div className={cn("relative h-60 overflow-hidden rounded-2xl bg-gradient-to-b from-brand-soft/40 to-brand-soft sm:h-80", className)}>
      <div
        ref={host}
        role="img"
        aria-label={`${model && !standIn ? model.name : "A printed sample"} in ${colour} ${material}`}
        onPointerDown={() => setTouched(true)}
        className={cn("absolute inset-0 cursor-grab transition-opacity duration-300 active:cursor-grabbing", loading && "opacity-30")}
      />
      {supported && (
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2 [&>*]:pointer-events-auto">
          {showing ? (
            <div role="group" aria-label="Sample" className="flex rounded-full bg-background/70 p-0.5 backdrop-blur">
              {(Object.keys(SAMPLES) as SampleName[]).map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={sample === name}
                  onClick={() => {
                    setSample(name);
                    stage.current?.showSample(name);
                  }}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                    sample === name ? "bg-brand text-brand-ink" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {SAMPLES[name].label}
                </button>
              ))}
            </div>
          ) : turnable && !loading ? (
            <button
              type="button"
              className={CHIP}
              onClick={() => {
                const size = stage.current?.turn();
                if (size) latest.current.onMeasure?.({ size, knownUnits: settled?.knownUnits ?? false });
              }}
            >
              <RotateCw aria-hidden="true" className="h-3.5 w-3.5" />
              Turn it upright
            </button>
          ) : (
            <span />
          )}
          {!loading && (
            <button type="button" className={cn(CHIP, "motion-reduce:hidden")} onClick={() => stage.current?.print()}>
              <Play aria-hidden="true" className="h-3.5 w-3.5" />
              Print it
            </button>
          )}
        </div>
      )}
      {(message ?? !touched) && (
        <p
          role={message ? "status" : undefined}
          className={cn(
            "pointer-events-none absolute bottom-3 left-1/2 flex w-max max-w-[90%] -translate-x-1/2 items-center gap-1.5 text-center text-xs text-muted-foreground",
            message && "rounded-lg bg-background/85 px-3 py-1.5 backdrop-blur",
          )}
        >
          {message ?? (
            <>
              <Rotate3d aria-hidden="true" className="h-3.5 w-3.5" />
              Drag to turn it
            </>
          )}
        </p>
      )}
    </div>
  );
}
