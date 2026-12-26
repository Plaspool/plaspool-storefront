import type { ReactNode } from "react";
import { Button, cn } from "@plaspool/ui";
import type { PublicBanner } from "../data/marketing";
import { popupImageSrc, popupOf } from "../data/announcement-choice";

const END = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });

/** The five popup designs staff pick from. The admin draws the same five in `PopupPreview`. */
export function PopupCard({
  banner,
  title,
  description,
  mark,
  imageFailed = false,
  onImageError,
  onCta,
}: {
  banner: PublicBanner;
  title: ReactNode;
  description: ReactNode;
  mark?: ReactNode;
  imageFailed?: boolean;
  onImageError?: () => void;
  onCta?: () => void;
}) {
  const { template } = popupOf(banner);
  const src = template === "offer" || imageFailed ? null : popupImageSrc(banner.imageUrl);
  const onDark = template === "offer" || (template === "picture_full" && src !== null);
  const corner = template === "corner";
  const centred = template === "offer" || (template === "picture_top" && src !== null);

  const picture =
    src === null ? null : (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        loading="eager"
        decoding="async"
        onError={onImageError}
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover"
      />
    );

  return (
    <div
      className={cn(
        "relative grid overflow-hidden",
        template === "picture_left" && src !== null && "sm:min-h-[22rem] sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]",
        template === "picture_full" && src !== null && "min-h-[26rem]",
        template === "offer" && "bg-[radial-gradient(circle_at_85%_0%,#5a52a8,hsl(var(--brand-accent))_62%)]",
        corner && src !== null && "grid-cols-[6rem_minmax(0,1fr)]",
      )}
    >
      {picture !== null && (
        <div
          className={cn(
            "relative bg-brand-soft",
            template === "picture_left" && "aspect-[16/9] sm:aspect-auto",
            template === "picture_top" && "aspect-[16/9]",
            template === "picture_full" && "!absolute inset-0",
          )}
        >
          {picture}
          {template === "picture_full" && (
            <div className="absolute inset-0 bg-gradient-to-t from-[#0f0c2d]/95 via-[#0f0c2d]/55 to-transparent" />
          )}
        </div>
      )}
      <div
        className={cn(
          "relative flex flex-col items-start justify-center gap-3 p-6 sm:p-8",
          "max-sm:pb-[calc(1.5rem+env(safe-area-inset-bottom))]",
          template === "picture_full" && src !== null && "justify-end",
          template === "offer" && "px-6 py-12 sm:px-10 sm:py-14",
          centred && "items-center text-center",
          corner && "gap-1.5 p-4 pr-10 sm:p-4 sm:pr-10 max-sm:pb-4",
          onDark && "text-white",
        )}
      >
        {template === "offer" && mark}
        {banner.endsAt != null && (
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-semibold",
              onDark ? "bg-white/15 text-white" : "bg-brand-soft text-brand-accent",
            )}
          >
            Ends {END.format(banner.endsAt)}
          </span>
        )}
        {title}
        {description}
        {banner.ctaText !== null && banner.ctaUrl !== null && (
          <Button
            asChild
            tone={onDark ? undefined : "primary"}
            className={cn(
              !corner && "mt-2 w-full sm:w-auto sm:min-w-40",
              corner && "mt-1.5 h-9 px-3 text-sm",
              onDark && "bg-white text-[#1f1b52] hover:bg-white/90",
            )}
          >
            <a href={banner.ctaUrl} onClick={onCta}>
              {banner.ctaText}
            </a>
          </Button>
        )}
      </div>
    </div>
  );
}
