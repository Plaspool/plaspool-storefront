"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, cn } from "@plaspool/ui";
import { BrandLogo } from "@plaspool/brand";
import { PopupCard } from "./popup-card";
import { currencyFromPathname, currencyHref } from "../data/currency-routing";
import { listMyBanners, reportBannerSeen } from "../data/my-banners";
import { countClick, countShowing, pickBanner, popupOf, suppressesPopup } from "../data/announcement-choice";
import type { PopupTemplate, PublicBanner } from "../data/marketing";

const WIDTH: Record<PopupTemplate, string> = {
  picture_left: "sm:max-w-2xl",
  picture_top: "sm:max-w-md",
  picture_full: "sm:max-w-md",
  offer: "sm:max-w-md",
  corner: "",
};

const CLOSE =
  "[&>button]:right-3 [&>button]:top-3 [&>button]:z-10 [&>button]:grid [&>button]:size-9 [&>button]:place-items-center [&>button]:rounded-full [&>button]:bg-white [&>button]:text-[#16150f] [&>button]:opacity-100 [&>button]:shadow-md";

/** One popup per visit, chosen by the rules staff set on it. */
export function AnnouncementPopup() {
  const pathname = usePathname();
  const [banners, setBanners] = useState<PublicBanner[]>([]);
  const [banner, setBanner] = useState<PublicBanner | null>(null);
  const [open, setOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const asked = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (asked.current || suppressesPopup(pathname)) return;
    asked.current = true;
    void listMyBanners("popup").then(setBanners);
  }, [pathname]);

  useEffect(() => {
    if (banner !== null || suppressesPopup(pathname)) return;
    const next = pickBanner(banners, pathname);
    if (next === null) return;
    const timer = window.setTimeout(() => {
      setBanner(next);
      setOpen(true);
      countShowing(next.id);
      if (popupOf(next).countBy === "account") reportBannerSeen(next.id, false);
    }, popupOf(next).delaySeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [banners, banner, pathname]);

  if (banner === null || !open || suppressesPopup(pathname)) return null;

  const { template, countBy } = popupOf(banner);
  const shown =
    banner.ctaUrl === null
      ? banner
      : { ...banner, ctaUrl: currencyHref(banner.ctaUrl, currencyFromPathname(pathname)) };
  const card = {
    banner: shown,
    imageFailed,
    onImageError: () => setImageFailed(true),
    onCta: () => {
      countClick(banner.id);
      if (countBy === "account") reportBannerSeen(banner.id, true);
      setOpen(false);
    },
  };

  if (template === "corner") {
    return (
      <aside
        aria-label={banner.title}
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 overflow-hidden rounded-xl border border-brand-line bg-background shadow-2xl duration-300 animate-in fade-in-0 slide-in-from-bottom-4 motion-reduce:animate-none sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[23rem]"
      >
        <PopupCard
          {...card}
          title={<p className="m-0 text-base font-semibold leading-snug">{banner.title}</p>}
          description={
            banner.body === "" ? null : <p className="m-0 text-sm text-muted-foreground">{banner.body}</p>
          }
        />
        <button
          type="button"
          aria-label="Close"
          onClick={() => setOpen(false)}
          className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-background/90 text-foreground hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <X className="size-4" />
        </button>
      </aside>
    );
  }

  const onDark = template === "offer" || (template === "picture_full" && banner.imageUrl !== null && !imageFailed);

  return (
    <Dialog open onOpenChange={setOpen}>
      <DialogContent
        mobile="sheet"
        onOpenAutoFocus={() => {
          returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const was = returnFocus.current;
          const back = was?.isConnected && was !== document.body ? was : document.getElementById("content");
          back?.focus({ preventScroll: true });
        }}
        className={cn(
          "gap-0 border-0 p-0 max-sm:gap-0 max-sm:rounded-t-2xl max-sm:px-0 max-sm:pt-0 sm:rounded-2xl",
          "data-[state=open]:motion-reduce:animate-none data-[state=closed]:motion-reduce:animate-none",
          WIDTH[template],
          CLOSE,
        )}
      >
        <PopupCard
          {...card}
          title={
            <DialogTitle
              className={cn(
                "text-2xl font-bold leading-tight",
                template === "offer" && "text-3xl sm:text-4xl",
                onDark && "text-white",
              )}
            >
              {banner.title}
            </DialogTitle>
          }
          description={
            banner.body === "" ? null : (
              <DialogDescription className={cn("text-base", onDark && "text-white/85")}>
                {banner.body}
              </DialogDescription>
            )
          }
          mark={<BrandLogo variant="mark" tone="dark" alt="" priority={false} className="mb-1 h-10 w-auto" />}
        />
      </DialogContent>
    </Dialog>
  );
}
