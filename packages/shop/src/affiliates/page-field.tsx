"use client";

import * as React from "react";
import { Check, ExternalLink } from "lucide-react";
import { cn, Input } from "@plaspool/ui";
import { readPageLink, type PageLink, type Site } from "../data/page-link";
import { SiteIcon } from "./site-icon";

type Choice = Extract<Site, "tiktok" | "instagram" | "youtube" | "facebook" | "x" | "website">;

const CHOICES: { site: Choice; name: string; base?: string }[] = [
  { site: "tiktok", name: "TikTok", base: "https://www.tiktok.com/@" },
  { site: "instagram", name: "Instagram", base: "https://www.instagram.com/" },
  { site: "youtube", name: "YouTube", base: "https://www.youtube.com/@" },
  { site: "facebook", name: "Facebook", base: "https://www.facebook.com/" },
  { site: "x", name: "X", base: "https://x.com/" },
  { site: "website", name: "Other link" },
];

export interface PageAnswer {
  site: Choice;
  text: string;
}

export const EMPTY_PAGE: PageAnswer = { site: "tiktok", text: "" };

/** Takes a username or a whole address. */
export function pageAnswerLink({ site, text }: PageAnswer): PageLink | null {
  const typed = text.trim();
  const base = CHOICES.find((c) => c.site === site)?.base;
  if (base && /^@?[\w.-]+$/.test(typed)) return readPageLink(base + typed.replace(/^@/, ""));
  return readPageLink(typed);
}

/** Pasting a YouTube link while TikTok is picked moves the choice to YouTube. */
function settle(site: Choice, text: string): Choice {
  const link = text.includes("/") ? readPageLink(text) : null;
  if (!link) return site;
  return CHOICES.find((c) => c.site === link.site)?.site ?? "website";
}

export function PageField({
  id,
  value,
  invalid,
  onChange,
}: {
  id: string;
  value: PageAnswer;
  invalid: boolean;
  onChange: (next: PageAnswer) => void;
}) {
  const name = CHOICES.find((c) => c.site === value.site)!.name;
  const other = value.site === "website";
  const link = pageAnswerLink(value);
  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Where you share most" className="grid grid-cols-3 gap-2">
        {CHOICES.map((c) => (
          <label
            key={c.site}
            className={cn(
              "flex h-16 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border text-xs has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand",
              c.site === value.site
                ? "border-brand bg-brand-soft font-semibold text-brand"
                : "border-brand-line text-muted-foreground",
            )}
          >
            <input
              type="radio"
              name={`${id}-site`}
              className="sr-only"
              checked={c.site === value.site}
              onChange={() => onChange({ ...value, site: c.site })}
            />
            <SiteIcon site={c.site} className="h-5 w-5" />
            {c.name}
          </label>
        ))}
      </div>
      <Input
        id={id}
        aria-label={other ? "Your link" : `Your ${name} username or link`}
        aria-invalid={invalid}
        aria-describedby={`${id}-help`}
        value={value.text}
        maxLength={500}
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        inputMode={other ? "url" : undefined}
        placeholder={other ? "Paste your link" : `${name} username or link`}
        className="h-12 text-base"
        onChange={(e) => onChange({ site: settle(value.site, e.target.value), text: e.target.value })}
      />
      <div id={`${id}-help`} aria-live="polite">
        {link ? (
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 items-center gap-2 text-sm text-foreground"
          >
            <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-brand" />
            <span className="min-w-0 truncate">
              {link.siteName}: <strong>{link.who}</strong>
            </span>
            <span className="ml-auto flex shrink-0 items-center gap-1 text-muted-foreground underline underline-offset-4">
              Check it
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </span>
          </a>
        ) : invalid ? (
          <p role="alert" className="text-sm text-destructive-strong">
            {other ? "Paste the full link, like yoursite.com." : `Type your ${name} username, or paste your link.`}
          </p>
        ) : null}
      </div>
    </div>
  );
}
