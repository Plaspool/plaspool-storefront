"use client";

import * as React from "react";
import { Rotate3d } from "lucide-react";
import { cn } from "@plaspool/ui";
import type { Trio } from "./looks";
import { StageScene } from "./stage-scene";

export interface ModelViewerProps {
  material: string;
  colour: string;
  /** What to show. Nothing shows a printed sample instead. */
  model?: { key: string; name: string; load: () => Promise<ArrayBuffer> } | null;
  compare?: Trio | null;
  /** The model's size in mm. Files carry no reliable unit, so mm is assumed. */
  onSize?: (size: Trio) => void;
  className?: string;
}

/** A print you can turn round, in its material and colour. */
export default function ModelViewer({ material, colour, model = null, compare = null, onSize, className }: ModelViewerProps) {
  const host = React.useRef<HTMLDivElement>(null);
  const stage = React.useRef<StageScene | null>(null);
  const [supported, setSupported] = React.useState(true);
  const [settled, setSettled] = React.useState<{ key: string; readable: boolean } | null>(null);
  const [touched, setTouched] = React.useState(false);
  const latest = React.useRef({ model, onSize });
  React.useEffect(() => {
    latest.current = { model, onSize };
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

  const key = model?.key ?? null;
  React.useEffect(() => {
    const wanted = latest.current.model;
    if (!stage.current) return;
    if (!wanted) {
      stage.current.showSample();
      return;
    }
    let live = true;
    wanted
      .load()
      .then((data) => {
        if (!live || !stage.current) return;
        const size = stage.current.show(data, wanted.name);
        setSettled({ key: wanted.key, readable: true });
        latest.current.onSize?.(size);
      })
      .catch(() => {
        if (!live) return;
        stage.current?.showSample();
        setSettled({ key: wanted.key, readable: false });
      });
    return () => {
      live = false;
    };
  }, [key]);

  const [l, w, h] = compare ?? [0, 0, 0];
  React.useEffect(() => {
    stage.current?.update({ material, colour, compare: l && w && h ? [l, w, h] : null });
  }, [material, colour, l, w, h]);

  const message = !supported
    ? "This browser can't show 3D. You can still carry on."
    : key && settled?.key !== key
      ? "Loading the model…"
      : key && !settled?.readable
        ? "We can't preview this one. Your file is fine."
        : null;

  return (
    <div
      role="img"
      aria-label={`${model?.name ?? "A printed sample"} in ${colour} ${material}`}
      onPointerDown={() => setTouched(true)}
      className={cn("relative h-60 overflow-hidden rounded-2xl bg-gradient-to-b from-brand-soft/40 to-brand-soft sm:h-80", className)}
    >
      <div ref={host} className="absolute inset-0 cursor-grab active:cursor-grabbing" />
      {(message ?? !touched) && (
        <p className="pointer-events-none absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5 px-6 text-center text-xs text-muted-foreground">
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
