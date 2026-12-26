"use client";

import * as React from "react";
import { Check, Star } from "lucide-react";
import { Button, Input, Textarea, cn } from "@plaspool/ui";

import { Link } from "../components/link";
import { STAR_OFF, STAR_ON } from "../components/rating-stars";
import { ReviewSubmitError, submitReview } from "../data/reviews";
import type { SubmitError } from "../data/reviews";
import { ReviewPhotoField } from "./review-photo-field";
import { useReviewPhotoUploads } from "./use-review-photo-uploads";

/**
 * Writing a review — on a product page for a signed-in buyer, or on `/review`
 * for somebody holding a review link from the shop.
 *
 * MODERATION IS SAID OUT LOUD, BEFORE AND AFTER. Every review enters the queue
 * as `pending` and appears only once a human approves it, so the form says so
 * above the fields and the confirmation says it again. Nothing is added to the
 * list optimistically.
 *
 * The API is the validator; the rules below mirror it so a too-short body is
 * reported by the field beside it rather than by a 400 from another origin.
 *
 * ═══ THE REVIEWER IS THE SESSION OR THE LINK. THE BYLINE IS TYPED. ═══
 * Who wrote the review is never sent — there is no `authorEmail`, and the API
 * ignores one. What IS sent, when filled in, is the name printed under it.
 * This form used to send neither, and every account without a display name —
 * most of them — got `400 detail:"authorName"` rendered as "invalid". The
 * server now falls back to the first name on the customer's order; the field
 * lets them choose, and is where that 400 is reported when there is no name
 * anywhere.
 */

/** The API's own floor: "not left holding a single character by accident". */
const BODY_MIN = 10;
const BODY_MAX = 5000;
const AUTHOR_NAME_MAX = 120;

const NAME_MISSING = "Please add the name to show on your review";

/** Messages shown beside the submit button. `author-name` lives on its field. */
const MESSAGES: Record<SubmitError, string> = {
  /* NOT "check your connection" — the connection is fine. A session can expire
     between opening the page and pressing the button. */
  "signed-out": "You've been signed out. Sign in again and your review can be posted.",
  gone: "That review is no longer available.",
  "already-reviewed": "You've already reviewed this.",
  "purchase-required": "You can review this once you've bought it.",
  "review-link-invalid": "This review link has expired or isn't valid. Ask us for a new one.",
  "author-name": NAME_MISSING,
  "photo-ids": "One of your photos didn't upload properly. Remove it and try again.",
  "rate-limited":
    "That is a few reviews in a short time. Give it fifteen minutes and try again.",
  rejected:
    "We could not accept a review from this page. Nothing is wrong with what you wrote. Please try again later.",
  invalid: "Something in the review was not accepted. Check the fields and try again.",
  failed: "The review could not be sent. Check your connection and try again.",
};

const WORDS = ["", "Poor", "Not great", "It's okay", "Good", "Excellent"];

/** A radiogroup, so arrow keys move between the stars and it is one tab stop. */
function StarPicker({
  value,
  onChange,
  describedBy,
}: {
  value: number;
  onChange: (rating: number) => void;
  describedBy?: string;
}) {
  const [hovered, setHovered] = React.useState(0);
  const lit = hovered || value;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <div
        role="radiogroup"
        aria-label="Rating, out of five"
        aria-describedby={describedBy}
        className="-ml-1.5 flex items-center"
        onPointerLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const on = star <= lit;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
              tabIndex={value === star || (value === 0 && star === 1) ? 0 : -1}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setHovered(star);
              }}
              onClick={() => onChange(star)}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight" || event.key === "ArrowUp") {
                  event.preventDefault();
                  onChange(Math.min(5, (value || 0) + 1));
                } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
                  event.preventDefault();
                  onChange(Math.max(1, (value || 1) - 1));
                }
              }}
              className="rounded-full p-1.5 transition-transform active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none"
            >
              <Star
                aria-hidden="true"
                style={{ transitionDelay: on ? `${(star - 1) * 45}ms` : "0ms" }}
                className={cn(
                  "h-9 w-9 transition-all duration-200 ease-out motion-reduce:transition-none",
                  on ? STAR_ON : STAR_OFF,
                  on && hovered > 0 && "scale-110 drop-shadow-[0_0_6px_rgba(245,165,36,0.55)]",
                )}
              />
            </button>
          );
        })}
      </div>
      <span aria-hidden="true" className="min-w-20 text-sm font-medium text-foreground">
        {WORDS[lit]}
      </span>
    </div>
  );
}

export interface ReviewFormProps {
  productSlug: string;
  productName: string;
  /**
   * The token from `/review?token=…`. Present, it stands in for a session on
   * both the photo uploads and the submit — see `ReviewLinkPage`.
   */
  reviewLink?: string;
  /** Pre-fills "Name shown on your review" — the link's `firstName`. */
  defaultAuthorName?: string | null;
  /**
   * The name is required when nothing on the server could supply one — on a
   * review link whose order carries no first name. Elsewhere it is optional
   * and a blank field is omitted, letting the server fall back.
   */
  requireAuthorName?: boolean;
  /** Replaces the built-in thank-you panel; the caller renders its own. */
  onSubmitted?: () => void;
  /** A `403 already_reviewed` — the caller swaps the form for its notice. */
  onAlreadyReviewed?: () => void;
  /** Where "sign in again" goes after a `401`. */
  signInHref?: string;
  /** Hide "Write a review" and its intro, for a card that already titles it. */
  hideHeading?: boolean;
  className?: string;
}

export function ReviewForm({
  productSlug,
  productName,
  reviewLink,
  defaultAuthorName,
  requireAuthorName = false,
  onSubmitted,
  onAlreadyReviewed,
  signInHref,
  hideHeading = false,
  className,
}: ReviewFormProps) {
  const [rating, setRating] = React.useState(0);
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [authorName, setAuthorName] = React.useState(defaultAuthorName ?? "");
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<SubmitError | null>(null);
  const [done, setDone] = React.useState<"submitted" | "already-reviewed" | null>(null);
  const [attempted, setAttempted] = React.useState(false);
  const photos = useReviewPhotoUploads(reviewLink);

  const uid = React.useId();
  const id = (part: string) => `${uid}-${part}`;

  const bodyLength = body.trim().length;
  const problems = {
    rating: rating < 1 ? "Choose a rating." : null,
    body:
      bodyLength === 0
        ? "Write a few words about it."
        : bodyLength < BODY_MIN
          ? `A little more, at least ${BODY_MIN} characters.`
          : null,
    authorName: requireAuthorName && authorName.trim().length === 0 ? NAME_MISSING : null,
    photos: photos.failed ? "Retry or remove the photo that didn't upload." : null,
  };
  const valid = Object.values(problems).every((problem) => problem === null);
  const nameError =
    (attempted && problems.authorName) || (error === "author-name" ? NAME_MISSING : null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setAttempted(true);
    setError(null);
    if (!valid || sending || photos.uploading) return;

    setSending(true);
    try {
      await submitReview({
        productSlug,
        rating,
        title,
        body,
        authorName,
        photoIds: photos.photoIds,
        reviewLink,
      });
      if (onSubmitted) onSubmitted();
      else setDone("submitted");
    } catch (err) {
      const kind = err instanceof ReviewSubmitError ? err.kind : "failed";
      if (kind === "already-reviewed") {
        if (onAlreadyReviewed) onAlreadyReviewed();
        else setDone("already-reviewed");
        return;
      }
      /* On a review link a missing purchase means the product was not on the
         order, which the page never offers — so it is the general error. */
      setError(reviewLink && kind === "purchase-required" ? "rejected" : kind);
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div
        role="status"
        className={cn(
          "flex items-start gap-3 rounded-lg bg-brand-soft p-4",
          className,
        )}
      >
        <Check aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <p className="text-sm font-semibold leading-6 text-foreground">
          {done === "submitted"
            ? "Thanks! Your review will appear once we've checked it."
            : "You've already reviewed this."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className={cn("flex flex-col gap-5", className)}>
      {hideHeading ? (
        <p id={id("moderation")} className="sr-only">
          Reviews are read before they are published.
        </p>
      ) : (
        <div>
          <h3 className="text-base font-semibold text-foreground">Rate this product</h3>
          <p id={id("moderation")} className="mt-1 text-sm text-muted-foreground">
            Tell others how {productName} printed for you.
          </p>
        </div>
      )}

      <div>
        <StarPicker value={rating} onChange={setRating} describedBy={id("moderation")} />
        {attempted && problems.rating && (
          <p className="mt-1.5 text-sm text-destructive-strong">{problems.rating}</p>
        )}
      </div>

      {rating > 0 && (
        <>
      <div>
        <label
          htmlFor={id("body")}
          className="mb-2 block text-sm font-semibold text-foreground"
        >
          Your review
        </label>
        <Textarea
          id={id("body")}
          value={body}
          rows={4}
          maxLength={BODY_MAX}
          aria-invalid={attempted && problems.body ? true : undefined}
          aria-describedby={attempted && problems.body ? id("body-error") : undefined}
          onChange={(event) => setBody(event.target.value)}
          placeholder="What went well? Anything others should know?"
        />
        {attempted && problems.body && (
          <p id={id("body-error")} className="mt-1.5 text-sm text-destructive-strong">
            {problems.body}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor={id("title")}
          className="mb-2 block text-sm font-semibold text-foreground"
        >
          Headline <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <Input
          id={id("title")}
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Sum it up in a few words"
        />
      </div>

      <ReviewPhotoField
        items={photos.items}
        remaining={photos.remaining}
        onPick={photos.add}
        onRetry={photos.retry}
        onRemove={photos.remove}
        disabled={sending}
      />
      {attempted && problems.photos && (
        <p className="-mt-3 text-sm text-destructive-strong">{problems.photos}</p>
      )}

      <div>
        <label
          htmlFor={id("author")}
          className="mb-2 block text-sm font-semibold text-foreground"
        >
          Name shown on your review{" "}
          {!requireAuthorName && (
            <span className="font-normal text-muted-foreground">(optional)</span>
          )}
        </label>
        <Input
          id={id("author")}
          value={authorName}
          maxLength={AUTHOR_NAME_MAX}
          autoComplete="given-name"
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? id("author-error") : undefined}
          onChange={(event) => {
            setAuthorName(event.target.value);
            if (error === "author-name") setError(null);
          }}
        />
        {nameError && (
          <p id={id("author-error")} className="mt-1.5 text-sm text-destructive-strong">
            {nameError}
          </p>
        )}
      </div>

      {error && error !== "author-name" && (
        <p role="alert" className="text-sm text-destructive-strong">
          {MESSAGES[error]}
          {error === "signed-out" && signInHref && (
            <>
              {" "}
              <Link href={signInHref} className="underline underline-offset-4">
                Sign in
              </Link>
            </>
          )}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <Button
          type="submit"
          tone="primary"
          disabled={sending || photos.uploading}
          className="h-11 px-6"
        >
          {sending ? "Sending…" : photos.uploading ? "Uploading photos…" : "Post review"}
        </Button>
        <span className="text-xs text-muted-foreground">We read every review before it goes up.</span>
      </div>
        </>
      )}
    </form>
  );
}
