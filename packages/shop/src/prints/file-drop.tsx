"use client";

import * as React from "react";
import { Check, Loader2, Upload } from "lucide-react";
import { cn } from "@plaspool/ui";
import type { PrintSettings } from "./prints-api";

export function FileDrop({
  settings,
  fileName,
  progress = null,
  onFile,
}: {
  settings: PrintSettings;
  fileName: string | null;
  /** Percent sent, or null when nothing is uploading. */
  progress?: number | null;
  onFile: (file: File) => void;
}) {
  const [dragging, setDragging] = React.useState(false);
  const busy = progress !== null;
  const take = (file: File | undefined) => {
    if (file && !busy) onFile(file);
  };
  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        take(e.dataTransfer.files[0]);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed px-4 text-center transition-colors focus-within:ring-2 focus-within:ring-foreground focus-within:ring-offset-2",
        fileName && !busy ? "min-h-24 py-4" : "min-h-44 py-8",
        dragging ? "border-foreground bg-brand-soft/40" : "border-brand-line hover:border-foreground",
      )}
    >
      <input
        type="file"
        accept={settings.fileTypes.map((t) => `.${t}`).join(",")}
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {busy ? (
        <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin" />
      ) : fileName ? (
        <Check aria-hidden="true" className="h-6 w-6" />
      ) : (
        <Upload aria-hidden="true" className="h-6 w-6" />
      )}
      <span aria-live="polite" className="max-w-full truncate font-medium text-foreground">
        {busy ? `Uploading ${progress}%` : (fileName ?? "Choose a file or drop it here")}
      </span>
      <span className="text-xs text-muted-foreground">
        {fileName ? "Choose another to replace it" : `STL, 3MF, OBJ or STEP, up to ${settings.maxFileMb} MB`}
      </span>
    </label>
  );
}
