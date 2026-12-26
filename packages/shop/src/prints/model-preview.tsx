"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@plaspool/ui";

/* Browser only, so the 3D library never lands in the Worker bundle. */
const Viewer = dynamic(() => import("./model-viewer"), {
  ssr: false,
  loading: () => <Skeleton className="h-72 w-full sm:h-80" />,
});

export type { ModelSize } from "./model-viewer";

const MAX_BYTES = 60 * 1024 * 1024;

export const canPreview = (name: string, bytes = 0) => /\.(stl|3mf|obj)$/i.test(name) && bytes <= MAX_BYTES;

export const ModelPreview = Viewer;
