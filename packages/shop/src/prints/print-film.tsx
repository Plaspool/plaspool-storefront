"use client";

import * as React from "react";

const MEDIA = "/media/printing";

/** Always the whole picture, melting into the page's own dark at its edges. */
const FRAME =
  "absolute inset-x-0 top-0 mx-auto aspect-[3/4] max-w-[36rem] [mask-image:linear-gradient(to_bottom,black_66%,transparent)] sm:[mask-composite:intersect] sm:[mask-image:linear-gradient(to_bottom,black_66%,transparent),linear-gradient(to_right,transparent,black_20%,black_80%,transparent)] lg:left-auto lg:right-0 lg:mx-0 lg:aspect-video lg:h-full lg:max-w-none lg:[mask-image:linear-gradient(to_right,transparent_4%,rgb(0_0_0/0.3)_36%,black_54%)]";

/** Our logo being printed. It plays once and rests on the finished logo. */
export function PrintFilm() {
  const film = React.useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = React.useState(false);

  React.useEffect(() => {
    const video = film.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const narrow = window.matchMedia("(max-width: 1023px)").matches;
    video.src = `${MEDIA}/logo-print-${narrow ? "tall" : "wide"}.mp4`;
    video.muted = true;
    video.play().catch(() => undefined);
  }, []);

  return (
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
        autoPlay
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        onPlaying={() => setPlaying(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${playing ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
