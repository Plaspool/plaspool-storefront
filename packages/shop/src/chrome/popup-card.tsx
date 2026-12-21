import type { ReactNode } from "react";
import { Button, cn } from "@plaspool/ui";
import type { PublicBanner } from "../data/marketing";
import { popupImageSrc } from "../data/announcement-choice";

/**
 * `fetchpriority` through a typed constant rather than in the markup, for the
 * reason `product-photo.tsx:60-71` gives: the DOM property is camelCase, the
 * ATTRIBUTE is all-lowercase, and React's typings do not carry it. Unlike the
 * product photo, this is not a prop. The popup has exactly one picture and it is
 * the largest thing on screen whenever this renders, so the answer is a constant
 * and there is nothing for a call site to decide.
 */
const PRIORITY_ATTRS: Record<string, string> = { fetchpriority: "high" };

/**
 * The approved campaign layout: illustration left, copy right, one action.
 *
 * Presentational on purpose — no state, no fetch, no hooks — which is what lets
 * `announcement-popup.tsx` own every decision and keeps this file renderable
 * without a router, a browser or a cart provider. It renders whatever banner it is
 * handed and nothing about whether that banner should have been shown.
 *
 * `title`, `description` and `mark` are SLOTS, and each is a seam for a
 * different reason. The first two are the Radix seam: `DialogContent` requires a
 * `DialogTitle` child for the dialog's accessible name, but the primitive cannot
 * be rendered outside a `Dialog`, so this component takes the two already
 * wrapped and the caller supplies them.
 *
 * `return-modal.tsx:327-337` solves the same problem the other way — an
 * `sr-only` head above a visible heading that belongs to a child component — and
 * that shape does not fit here, because the popup's visible heading IS the
 * campaign title: an `sr-only` copy of it would be read twice. A caller that only
 * wants the markup passes plain elements; the dialog passes the primitives.
 *
 * The third seam is a package boundary. `BrandLogo` renders `next/image`, and
 * `next/image` reads a config context this component never has, so importing it
 * here would tie a presentational card to the Next runtime for one small PNG. The
 * caller is already across the client boundary, so the caller passes the mark in
 * — which is also what lets the mark survive as the panel's content when the
 * photograph does not (see `imageFailed`).
 *
 * NO EMAIL FIELD (spec §10). The mockup had one, and the capture form is out of
 * scope for this feature: the campaign's ask is the CTA, and a form the server
 * cannot yet receive is a promise the site breaks.
 *
 * `mobile="sheet"` is set by the caller, not here: the bottom-sheet reseat is
 * `DialogContent`'s own `max-sm:` override set, and this component's job ends at
 * what is inside the frame.
 */
export function PopupCard({
  banner,
  title,
  description,
  mark,
  imageFailed = false,
  onImageError,
}: {
  banner: PublicBanner;
  title: ReactNode;
  description: ReactNode;
  /** The brand mark over the artwork, and the artwork's replacement when the
   *  artwork is gone. A prop rather than an import for the reason in the header. */
  mark?: ReactNode;
  /** The picture failed to load. Only a client caller can know that, which is
   *  why it is a prop here and a `useState` in `announcement-popup.tsx`. */
  imageFailed?: boolean;
  onImageError?: () => void;
}) {
  const src = popupImageSrc(banner.imageUrl);
  return (
    <div className={cn("grid gap-5", src !== null && "sm:grid-cols-[minmax(0,3fr)_minmax(0,4fr)]")}>
      {src !== null && (
        <div
          className={cn(
            "relative overflow-hidden rounded-lg bg-brand-soft",
            src !== null && !imageFailed && "max-sm:aspect-[16/9]",
            imageFailed && "min-h-24",
          )}
        >
          {/* SPEC §8, THIRD ROW. This column is a `bg-brand-soft` panel FIRST and
              a picture second: when the object behind the URL is gone the `<img>`
              goes and the panel stays, because a grid item stretches to its row
              and the row's height comes from the copy. So the campaign degrades
              back to the brand panel the artwork was drawn on instead of putting
              a browser's broken-image glyph over an offer, and the copy never
              moves.

              BELOW `sm` THAT ARGUMENT RUNS OUT, because the artwork is a row of
              its own and nothing else gives it height: with the `<img>` gone, the
              only child left is the absolutely positioned mark, so the panel
              collapses to nothing and `overflow-hidden` clips even that. Hence the
              floor — `min-h-24` clears the `h-8` mark and its `top-3` offset, so the
              fallback reads as a brand panel rather than as a seam. Applied only on
              failure: a working image must keep deciding its own height.

              AND IT IS FLATTENED TO 16/9 BELOW `sm` rather than left at the 3:4 the
              artwork is authored at, because a sheet has a height budget: 3:4 at the
              sheet's ~358px inner width is ~477px of picture, which pushes the one
              button the campaign exists for below the fold INSIDE a scrolling panel.
              The same flattening is what `marketing.css`'s `.bnrpreview__stage--phone
              .bnrpreview__figure` does, and that is the point of doing it identically
              here: `object-cover` shows the marketer the exact centre band a phone
              shopper will get, so what is approved in the preview is what ships. The
              aspect is dropped on failure — a 16/9 band of empty `--brand-soft` reads
              as a hole, where the 96px panel reads as a plate. */}
          {!imageFailed && (
            /* A PLAIN `<img>`, for the reason `product-photo.tsx:92-99` gives at
               length: `next.config.ts` sets `images.unoptimized: true` because
               Workers has no sharp, so `next/image` would buy nothing and cost a
               wrapper. Eager + sync + high, because this is the dialog's LCP and
               nothing below the fold. */
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt=""
              width={600}
              height={800}
              loading="eager"
              decoding="sync"
              onError={onImageError}
              {...PRIORITY_ATTRS}
              className="block h-full w-full object-cover"
            />
          )}
          {mark !== undefined && <div className="absolute left-3 top-3">{mark}</div>}
        </div>
      )}
      <div className="grid content-start gap-4">
        {title}
        {description}
        {banner.ctaText !== null && banner.ctaUrl !== null && (
          /* Plain `<a>` rather than `../components/link`: that wrapper calls
             `usePathname()`, so it cannot render without a router — and the card
             stays renderable to a string precisely so its markup can be read
             without a browser. The cost is a full document navigation instead of a
             client-side transition, acceptable for a campaign destination that is
             not already loaded. The currency half of what that `Link` does is
             recovered by the caller, which HAS a pathname — see
             `announcement-popup.tsx`. */
          <Button asChild tone="primary" className="w-full sm:w-auto">
            <a href={banner.ctaUrl}>{banner.ctaText}</a>
          </Button>
        )}
      </div>
    </div>
  );
}
