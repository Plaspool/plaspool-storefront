"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@plaspool/ui";
import { BrandLogo } from "@plaspool/brand";
import { PopupCard } from "./popup-card";
import { currencyFromPathname, currencyHref } from "../data/currency-routing";
import { listMyBanners } from "../data/my-banners";
import { dismissBanner, pickBanner, suppressesPopup } from "../data/announcement-choice";
import type { PublicBanner } from "../data/marketing";

/**
 * The campaign popup.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * CLOSES SILENTLY, EVERYWHERE. A guest gets 401 → `[]`; a network failure gets
 * `[]`; a shopper who dismissed it gets no pick; a shopper on checkout gets no
 * fetch at all. The failure mode this component was designed around is a
 * promotion that does not appear, because the alternative is a modal that
 * appears over a payment form.
 *
 * CLIENT-ONLY, AND THE FIRST PAINT RENDERS NOTHING. `open` starts false and
 * `banner` starts null, so the server markup is empty on every page and the
 * dialog arrives after hydration. That is the honest order of operations —
 * visibility depends on a cookie the server render does not have here — and it
 * is also why no `suppressHydrationWarning` is needed. `AnnouncementBar` is
 * allowed to be in the first paint because it is a public, cached read; this is
 * not.
 *
 * ONE FETCH PER MOUNT, and the shell is a layout, so a mount is a page-load
 * rather than a navigation: a shopper who moves from `/store` to a product page
 * does not get the popup a second time. That is what "at most one banner per
 * page load" means for a client-side app, and the `asked` ref below is what
 * enforces it — `pathname` is in the dependency list, so without the ref every
 * navigation would ask again.
 *
 * THE ROUTE RULE CLOSES IT, AND THE ROUTE RULE IS READ ONCE. Navigating INTO
 * checkout has to dismiss an open dialog. It is not done by calling `setOpen` from
 * the effect — this repo's lint rejects a synchronous `setState` in an effect body
 * (`react-hooks/set-state-in-effect`), and rightly: the open dialog would be a
 * second copy of a fact the URL already states. `open` therefore holds only what
 * the FETCH decided, and the render takes the route rule as a second condition,
 * so one expression owns the rule and arriving at checkout closes the dialog
 * without writing a dismissal. That distinction matters: `onOpenChange` fires for
 * the shopper's own ×, `Esc` and scrim, and for nothing else — so the
 * `localStorage` key is written when they say "not again", and not when the site
 * merely moved them somewhere a modal does not belong.
 *
 * THE FRAME IS THE PRIMITIVE'S, NOT THIS FILE'S. The ×, `role="dialog"`,
 * `aria-modal`, the name taken from `DialogTitle`, focus moving IN, `Esc` and the
 * scrim are all `DialogContent` (`packages/ui/src/primitives/dialog.tsx:101-153`)
 * — which is why there is no close button here and no `onClose` prop on the card: a
 * second one would be two focus stops in the dialog, and under `mobile="sheet"` two
 * controls stacked on the same corner. It is also why dismissal rides on
 * `onOpenChange` rather than on a button handler — the `localStorage` key has to be
 * written whichever way the SHOPPER ends the dialog, and not when a route rule ends
 * it for them.
 *
 * FOCUS MOVES IN ON ITS OWN AND MOVES OUT ONLY BECAUSE THIS FILE ASKS. The
 * primitive does NOT return it: Radix returns focus to the dialog's TRIGGER, and
 * this dialog has no trigger — it opens itself. Its modal close handler prevents the
 * unmount focus event and then focuses a null ref (`@radix-ui/react-dialog`
 * `dist/index.mjs:154-157`), which cancels `FocusScope`'s own restore and leaves the
 * shopper holding `document.body` — the top of the tab order — after an interruption
 * they never asked for. Hence the two `AutoFocus` props below. The shop's three
 * other dialogs are triggerless too and carry the same hole; patching the primitive
 * would change the surfaces this task was not asked to touch, so the fix stays here
 * and the shared gap is recorded as a follow-up.
 * ═══════════════════════════════════════════════════════════════════════════
 */
export function AnnouncementPopup() {
  const pathname = usePathname();
  const [banner, setBanner] = useState<PublicBanner | null>(null);
  const [open, setOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const asked = useRef(false);
  /* What the shopper had focused when the campaign interrupted them. */
  const returnFocus = useRef<HTMLElement | null>(null);

  /* Still on the page? Re-armed at the TOP of the effect rather than set only in
   * its body, because Next runs React Strict Mode by default and this app does not
   * turn it off, and Strict Mode runs every effect, cleans it up, and runs it again
   * on mount. A flag that only the cleanup wrote would be left false by that
   * simulated unmount, and the popup would then never appear in `npm run dev` — a
   * campaign nobody can review locally is a campaign nobody ships. */
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    // Nothing is asked on a suppressed route, and nothing has to be closed here:
    // the render below reads the same predicate and refuses to show it.
    if (suppressesPopup(pathname)) return;
    if (asked.current) return;
    asked.current = true;

    void listMyBanners("popup").then((rows) => {
      // `mounted`, NOT an effect-scoped flag cancelled by a pathname change: this
      // promise is the only answer the mount will ever get, since `asked` refuses a
      // second fetch, so discarding it on navigation would mean no popup for the
      // rest of the visit. The route rule is the render's job — a reply that lands
      // while the shopper is in checkout sets state that `visible` refuses to show.
      // `listMyBanners` never rejects, so there is no rejection branch to write and
      // no error state to render.
      if (!mounted.current || rows.length === 0) return;
      const picked = pickBanner(rows);
      if (picked !== null) {
        setBanner(picked);
        setOpen(true);
      }
    });
  }, [pathname]);

  if (banner === null) return null;

  /* What the fetch decided, and whether this route may show it. Both halves are
   *  needed: `open` alone would let a dialog fetched on `/store` reappear over the
   *  payment form the moment the shopper navigates there.
   *
   *  The two consequences, taken on purpose: leaving a suppressed route by Back can
   *  show it again, because nobody ever closed it; and an offer whose reply landed
   *  while the shopper was already in checkout waits instead of being thrown away,
   *  then shows when they leave. Bounded either way — `asked` allows one fetch per
   *  mount, and it is the same banner, never a second one. */
  const visible = open && !suppressesPopup(pathname);

  /* The shop's own `<Link>` does two things a plain `<a>` does not: it does not
     prefetch, and it keeps a shopper inside the currency tree they are browsing
     (`components/link.tsx:100-107`). This card cannot use that `Link` — it reads
     `usePathname()`, and `PopupCard` stays renderable without a router — so the
     second half is done HERE, where a pathname already exists. A campaign CTA
     pointing at `/store/…` must not quietly drop a dollar-tree shopper into
     naira. `currencyHref` leaves an absolute or non-catalogue href exactly as it
     found it, which is what matters: the column accepts `https?://` as readily as
     `/`, and a rewrite of either would be the popup inventing a route.
     The id survives the copy, so dismissal still names the banner that showed. */
  const shown =
    banner.ctaUrl === null
      ? banner
      : { ...banner, ctaUrl: currencyHref(banner.ctaUrl, currencyFromPathname(pathname)) };

  const close = () => {
    setOpen(false);
    dismissBanner(banner.id);
  };

  // The frame's own entrance is `data-[state=open]:animate-in` — class PLUS
  // attribute, specificity 0-2-0 — so the bare `motion-reduce:animate-none` of
  // `skeleton.tsx:36` (0-1-0) cannot overrule it: a media query adds no
  // specificity. Stacking the variant puts both at 0-2-0 and lets the reduced-motion
  // block win on order. Editing the primitive instead would fix three other dialogs
  // nobody asked about here, so the opt-out stays local. Whether the cascade really
  // resolves this way is a browser question, and Task 15's checklist settles it.
  return (
    <Dialog
      open={visible}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      {/* The campaign's own words ARE the dialog's accessible name and
          description: `PopupCard` takes them as slots so the primitives live
          here, inside `Dialog`, where Radix needs them, and the card stays
          renderable as a string without a browser. No `sr-only` duplicate, no
          missing title warning.

          The `mark` below it is decoration beside its own heading — `alt=""`, and
          `priority={false}` because `logo.tsx:27-36` says a decorative copy must
          not be what the browser blocks on. The artwork underneath it is the LCP. */}
      {/* THE BOTTOM INSET IS THE CALLER'S, not the frame's — see the note on
          `SHEET_ON_MOBILE` (`dialog.tsx:76-79`). Below `sm` this dialog is flush
          with the bottom screen edge, and the frame's own `p-6` leaves a flat 24px
          there: on an iPhone the home-indicator strip is ~34pt, so the campaign's
          only button would sit under the system swipe-up gesture. That is the exact
          defect `return-form.tsx:149-150` exists for, and this is spelled the same
          value rather than IMPORTED from it because a chrome component must not
          drag the return form's client bundle onto every page of the shop for one
          class string (`CONFIRMATION_BOTTOM_INSET` there is spelled out too). The
          `sm:` half restates the frame's own `p-6`, so nothing above `sm` moves. */}
      <DialogContent
        mobile="sheet"
        /* Reads the outgoing focus without preventing the event, so Radix still
           moves it into the dialog. It runs before `FocusScope` focuses anything,
           which is what makes `document.activeElement` the right answer here —
           usually `document.body`, since the page has only just loaded. */
        onOpenAutoFocus={() => {
          returnFocus.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          // Prevented so Radix's null-trigger branch never runs. Back to the control
          // the shopper was on if it is still in the document — `document.body` does
          // not count, it is what holds focus when nothing did, and focusing it is a
          // no-op that leaves them at the top of the tab order — otherwise to the
          // route group's own `<main id="content">`, the same place the skip link
          // sends a keyboard user.
          event.preventDefault();
          const remembered = returnFocus.current;
          const back =
            remembered !== null && remembered.isConnected && remembered !== document.body
              ? remembered
              : document.getElementById("content");
          back?.focus({ preventScroll: true });
        }}
        className="pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-6 data-[state=open]:motion-reduce:animate-none data-[state=closed]:motion-reduce:animate-none"
      >
        <PopupCard
          banner={shown}
          title={<DialogTitle>{banner.title}</DialogTitle>}
          description={
            banner.body === "" ? null : <DialogDescription>{banner.body}</DialogDescription>
          }
          mark={
            <BrandLogo
              variant="mark"
              tone="light"
              alt=""
              priority={false}
              className="h-8 w-auto"
            />
          }
          imageFailed={imageFailed}
          onImageError={() => setImageFailed(true)}
        />
      </DialogContent>
    </Dialog>
  );
}
