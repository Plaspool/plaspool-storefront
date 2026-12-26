"use client";

import * as React from "react";

/** A short scene that loops while it is on screen. */
export function StepClip({ name }: { name: string }) {
  const clip = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    const video = clip.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return video.pause();
        if (!video.src) video.src = `/media/printing/step-${name}.mp4`;
        video.muted = true;
        video.play().catch(() => undefined);
      },
      { threshold: 0.3 },
    );
    seen.observe(video);
    return () => seen.disconnect();
  }, [name]);

  return (
    <video
      ref={clip}
      loop
      muted
      playsInline
      preload="none"
      aria-hidden="true"
      poster={`/media/printing/step-${name}.webp`}
      className="aspect-[4/3] w-full rounded-2xl bg-[#f1eff8] object-cover"
    />
  );
}
