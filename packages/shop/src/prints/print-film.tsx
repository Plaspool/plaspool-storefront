"use client";

import * as React from "react";
import { Pause, Play } from "lucide-react";

const MEDIA = "/media/printing";

/** Always the whole picture, melting into the page's own dark at its edges. */
const FRAME =
  "absolute inset-x-0 top-0 mx-auto aspect-[3/4] max-w-[36rem] [mask-image:linear-gradient(to_bottom,black_66%,transparent)] sm:[mask-composite:intersect] sm:[mask-image:linear-gradient(to_bottom,black_66%,transparent),linear-gradient(to_right,transparent,black_20%,black_80%,transparent)] lg:left-auto lg:right-0 lg:mx-0 lg:aspect-video lg:h-full lg:max-w-none lg:[mask-image:linear-gradient(to_right,transparent,black_50%)]";

/** Our logo being printed. It plays once and rests on the finished logo. */
export function PrintFilm() {
  const film = React.useRef<HTMLVideoElement>(null);
  const [state, setState] = React.useState<"waiting" | "playing" | "resting">("waiting");

  React.useEffect(() => {
    const video = film.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const narrow = window.matchMedia("(max-width: 1023px)").matches;
    video.src = `${MEDIA}/logo-print-${narrow ? "tall" : "wide"}.mp4`;
    video.play().catch(() => setState("resting"));
  }, []);

  return (
    <>
      <div className={FRAME}>
        <picture>
          <source media="(prefers-reduced-motion: reduce) and (max-width: 1023px)" srcSet={`${MEDIA}/end-tall.webp`} />
          <source media="(prefers-reduced-motion: reduce)" srcSet={`${MEDIA}/end-wide.webp`} />
          <source media="(max-width: 1023px)" srcSet={`${MEDIA}/start-tall.webp`} />
          <img
            src={`${MEDIA}/start-wide.webp`}
            alt="A 3D printer building the PlaSpool logo"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </picture>
        <video
          ref={film}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          onPlaying={() => setState("playing")}
          onPause={() => setState("resting")}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${state === "waiting" ? "opacity-0" : "opacity-100"}`}
        />
      </div>
      {state !== "waiting" && (
        <button
          type="button"
          aria-label={state === "playing" ? "Pause the film" : "Play the film"}
          onClick={() => (state === "playing" ? film.current?.pause() : void film.current?.play())}
          className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-6 sm:top-6"
        >
          {state === "playing" ? (
            <Pause aria-hidden="true" className="h-4 w-4" />
          ) : (
            <Play aria-hidden="true" className="ml-0.5 h-4 w-4" />
          )}
        </button>
      )}
    </>
  );
}
