"use client";

import * as React from "react";
import { notFound } from "next/navigation";
import { Banknote, Check, Copy, Loader2, Package, Share2 } from "lucide-react";
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, Input, Label } from "@plaspool/ui";
import { formatStamp } from "../account/stamp";
import {
  askForPayout,
  readAffiliate,
  rememberMyDevice,
  swapForFilament,
  type AffiliateAccount,
  type AffiliateEntry,
} from "../data/affiliate-api";
import { earnExample, earnRules, earnWords, friendWords, naira } from "./words";

const count = (n: number) => n.toLocaleString("en-NG");

/**
 * An affiliate sees their link and points here. Everyone else sees the page that explains it, or no
 * page at all while the programme is off.
 */
export function AffiliateHome({ children }: { children?: React.ReactNode }) {
  const [account, setAccount] = React.useState<AffiliateAccount | null>(null);
  const [checked, setChecked] = React.useState(false);
  const [open, setOpen] = React.useState<"filament" | "payout" | null>(null);

  React.useEffect(() => {
    let live = true;
    void readAffiliate().then((next) => {
      if (!live) return;
      setAccount(next);
      setChecked(true);
      if (next) rememberMyDevice();
    });
    return () => {
      live = false;
    };
  }, []);

  const reload = () =>
    void readAffiliate().then((next) => {
      if (next) setAccount(next);
    });

  if (!account) {
    if (!children && checked) notFound();
    return <>{children}</>;
  }

  const { settings, affiliate, link, entries, payouts } = account;
  const friend = friendWords(settings);
  const waitingPayout = payouts.find((p) => p.status === "requested");
  const short = settings.minPayoutPoints - affiliate.balance;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Your affiliate points</h1>
      <p className="mt-6 text-5xl font-semibold tabular-nums text-foreground">{count(Math.max(0, affiliate.balance))}</p>
      <p className="mt-1 text-muted-foreground">
        Worth {naira(Math.max(0, affiliate.balance) * settings.pointValueMinor)}
        {affiliate.waiting > 0 ? `. ${count(affiliate.waiting)} more when orders are sent.` : ""}
      </p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" className="gap-2" disabled={affiliate.balance < 1} onClick={() => setOpen("filament")}>
          <Package aria-hidden="true" className="h-4 w-4" />
          Get filament
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="gap-2"
          disabled={short > 0 || waitingPayout !== undefined}
          onClick={() => setOpen("payout")}
        >
          <Banknote aria-hidden="true" className="h-4 w-4" />
          Ask for a payout
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {waitingPayout
          ? `We’re working on your ${naira(waitingPayout.amountMinor)} payout.`
          : short > 0
            ? `Payouts start at ${count(settings.minPayoutPoints)} points.`
            : null}
      </p>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-foreground">Your link</h2>
        <p className="text-sm text-muted-foreground">
          {settings.open
            ? [
                `You get ${earnWords(settings)}.`,
                ...earnRules(settings),
                earnExample(settings),
                friend ? `They get ${friend}.` : null,
              ]
                .filter(Boolean)
                .join(" ")
            : "The programme is paused, so new orders don’t earn right now."}
        </p>
        <p className="mt-3 break-all border-y border-brand-line py-3 font-mono text-sm text-foreground">{link}</p>
        <div className="mt-3 flex gap-3">
          <CopyButton text={link} label="Copy link" />
          <ShareButton link={link} />
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-foreground">History</h2>
        {entries.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Nothing yet. Share your link to start.</p>
        ) : (
          <ul className="mt-2 divide-y divide-brand-line">
            {entries.map((entry) => (
              <Entry key={entry.id} entry={entry} />
            ))}
          </ul>
        )}
      </section>

      <Dialog open={open !== null} onOpenChange={(next) => (next ? null : setOpen(null))}>
        <DialogContent mobile="sheet" className="max-w-md max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))] max-sm:pt-7">
          {open === "filament" ? <Filament account={account} onDone={reload} /> : null}
          {open === "payout" ? <Payout account={account} onDone={reload} /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

const ENTRY: Record<AffiliateEntry["kind"], string> = {
  sale: "Order from your link",
  voucher: "Swapped for filament",
  payout: "Payout",
  payout_return: "Payout not made, points returned",
  manual: "Changed by PlaSpool",
};

function Entry({ entry }: { entry: AffiliateEntry }) {
  const code = entry.voucherCode && !entry.voucherUsed ? entry.voucherCode : null;
  return (
    <li className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-foreground">{entry.kind === "manual" && entry.note ? entry.note : ENTRY[entry.kind]}</p>
        <p className="text-sm text-muted-foreground">
          {formatStamp(entry.createdAt)}
          {entry.state === "waiting" ? " · Waiting" : ""}
          {entry.state === "cancelled" ? " · Not counted" : ""}
          {entry.voucherUsed ? " · Used" : ""}
        </p>
        {code ? (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm text-foreground">{code}</span>
            <CopyButton text={code} label="Copy code" />
          </div>
        ) : null}
      </div>
      <span
        className={`font-semibold tabular-nums ${entry.state === "ready" ? "text-foreground" : "text-muted-foreground"} ${entry.state === "cancelled" ? "line-through" : ""}`}
      >
        {entry.points > 0 ? "+" : ""}
        {count(entry.points)}
      </span>
    </li>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <Button
      variant="outline"
      className="gap-2"
      onClick={() =>
        void navigator.clipboard.writeText(text).then(
          () => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          },
          () => undefined,
        )
      }
    >
      {copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
      {copied ? "Copied" : label}
    </Button>
  );
}

function ShareButton({ link }: { link: string }) {
  if (typeof navigator === "undefined" || !("share" in navigator)) return null;
  return (
    <Button variant="outline" className="gap-2" onClick={() => void navigator.share({ url: link }).catch(() => undefined)}>
      <Share2 aria-hidden="true" className="h-4 w-4" />
      Share
    </Button>
  );
}

interface SpendProps {
  account: AffiliateAccount;
  onDone: () => void;
}

function useSpend({ settings, affiliate }: AffiliateAccount, min: number) {
  const [text, setText] = React.useState(String(affiliate.balance));
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const points = Number(text);
  const valid = Number.isInteger(points) && points >= min && points <= affiliate.balance;
  const field = (
    <div className="space-y-2">
      <Label htmlFor="affiliate-points">Points to use</Label>
      <Input
        id="affiliate-points"
        inputMode="numeric"
        value={text}
        className="h-12 text-base"
        onChange={(e) => setText(e.target.value.replace(/\D/g, ""))}
      />
      <p className="text-sm text-muted-foreground">
        {valid
          ? `Worth ${naira(points * settings.pointValueMinor)}.`
          : `Choose from ${count(min)} to ${count(affiliate.balance)}.`}
      </p>
    </div>
  );
  return { points, valid, field, busy, setBusy, error, setError };
}

function Send({ busy, disabled, error, children }: { busy: boolean; disabled: boolean; error: string | null; children: string }) {
  return (
    <>
      {error ? (
        <p role="alert" className="text-sm text-destructive-strong">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={busy || disabled} className="h-12 w-full gap-2">
        {busy ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
        {children}
      </Button>
    </>
  );
}

function Filament({ account, onDone }: SpendProps) {
  const spend = useSpend(account, 1);
  const [made, setMade] = React.useState<{ code: string; amountMinor: number } | null>(null);

  if (made) {
    return (
      <>
        <DialogTitle className="text-xl">{naira(made.amountMinor)} off your next order</DialogTitle>
        <DialogDescription>
          Type this code at checkout. It works once, so use it on an order of {naira(made.amountMinor)} or more.
        </DialogDescription>
        <p className="border-y border-brand-line py-3 text-center font-mono text-lg text-foreground">{made.code}</p>
        <CopyButton text={made.code} label="Copy code" />
        <p className="text-center text-sm text-muted-foreground">It’s also saved in your history.</p>
      </>
    );
  }
  return (
    <>
      <DialogTitle className="text-xl">Get filament</DialogTitle>
      <DialogDescription>Turn points into a code for money off at checkout. This can’t be undone.</DialogDescription>
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (spend.busy || !spend.valid) return;
          spend.setBusy(true);
          spend.setError(null);
          const result = await swapForFilament(spend.points);
          spend.setBusy(false);
          if (result.ok) setMade(result.value);
          else spend.setError(result.message);
          onDone();
        }}
      >
        {spend.field}
        <Send busy={spend.busy} disabled={!spend.valid} error={spend.error}>
          Get my code
        </Send>
      </form>
    </>
  );
}

function Payout({ account, onDone }: SpendProps) {
  const spend = useSpend(account, account.settings.minPayoutPoints);
  const [bankName, setBankName] = React.useState("");
  const [accountNumber, setAccountNumber] = React.useState("");
  const [accountName, setAccountName] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const ready = spend.valid && bankName.trim().length > 1 && accountNumber.length === 10 && accountName.trim().length > 1;

  if (sent) {
    return (
      <>
        <DialogTitle className="text-xl">We’ve got your request</DialogTitle>
        <DialogDescription>We’ll email you when the money is sent.</DialogDescription>
      </>
    );
  }
  return (
    <>
      <DialogTitle className="text-xl">Ask for a payout</DialogTitle>
      <DialogDescription>We send it to your Nigerian bank account.</DialogDescription>
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (spend.busy || !ready) return;
          spend.setBusy(true);
          spend.setError(null);
          const result = await askForPayout({ points: spend.points, bankName, accountNumber, accountName });
          spend.setBusy(false);
          if (result.ok) setSent(true);
          else spend.setError(result.message);
          onDone();
        }}
      >
        {spend.field}
        <div className="space-y-2">
          <Label htmlFor="affiliate-bank">Bank</Label>
          <Input id="affiliate-bank" value={bankName} maxLength={80} className="h-12 text-base" onChange={(e) => setBankName(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="affiliate-number">Account number</Label>
          <Input
            id="affiliate-number"
            inputMode="numeric"
            value={accountNumber}
            maxLength={10}
            placeholder="10 digits"
            className="h-12 text-base"
            onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="affiliate-name">Account name</Label>
          <Input id="affiliate-name" value={accountName} maxLength={120} className="h-12 text-base" onChange={(e) => setAccountName(e.target.value)} />
        </div>
        <Send busy={spend.busy} disabled={!ready} error={spend.error}>
          Send request
        </Send>
      </form>
    </>
  );
}
