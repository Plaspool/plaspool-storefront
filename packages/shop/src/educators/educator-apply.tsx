"use client";

import * as React from "react";
import { BadgeCheck, Clock, Loader2 } from "lucide-react";
import { Button, Input, Label, Skeleton } from "@plaspool/ui";
import { Link } from "../components/link";
import { readShopSession } from "../data/auth-api";
import {
  applyAsEducator,
  readEducatorProgram,
  type EducatorProgram,
  type EducatorStatus,
} from "../data/educator-api";

type State =
  | { kind: "loading" }
  | { kind: "guest" }
  | { kind: "failed" }
  | { kind: "ready"; email: string | null; program: EducatorProgram };

export function EducatorApply() {
  const [state, setState] = React.useState<State>({ kind: "loading" });

  React.useEffect(() => {
    let live = true;
    void (async () => {
      const session = await readShopSession();
      if (session.kind !== "customer") {
        if (live) setState({ kind: session.kind === "guest" ? "guest" : "failed" });
        return;
      }
      const program = await readEducatorProgram();
      if (!live) return;
      setState(program ? { kind: "ready", email: session.customer.email, program } : { kind: "failed" });
    })();
    return () => {
      live = false;
    };
  }, []);

  if (state.kind === "loading") return <Skeleton className="h-56 w-full" />;

  if (state.kind === "guest") {
    return (
      <Panel title="Sign in to apply" text="Your discount is tied to your account, so we need to know it’s you.">
        <Button asChild className="mt-5 w-full sm:w-auto">
          <Link href={`/sign-in?next=${encodeURIComponent("/educators")}`}>Sign in or create an account</Link>
        </Button>
      </Panel>
    );
  }

  if (state.kind === "failed") {
    return (
      <Panel title="We couldn’t load the form" text="Please try again in a moment.">
        <Button variant="outline" className="mt-5" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </Panel>
    );
  }

  const { program, email } = state;
  const settle = (status: EducatorStatus) =>
    setState({ kind: "ready", email, program: { ...program, status } });

  if (program.status === "approved") {
    return (
      <Panel
        icon={<BadgeCheck aria-hidden="true" className="h-6 w-6" />}
        title="You’re a PlaSpool educator"
        text={`Your discount comes off by itself at checkout when you order with ${email ?? "this account"}.`}
      >
        <Button asChild className="mt-5">
          <Link href="/store">Go to the store</Link>
        </Button>
      </Panel>
    );
  }
  if (program.status === "pending") {
    return (
      <Panel
        icon={<Clock aria-hidden="true" className="h-6 w-6" />}
        title="We’ve got your application"
        text="We’re reading it. Come back to this page to see your answer."
      />
    );
  }
  if (program.status === "suspended") {
    return (
      <Panel title="Your educator discount is paused" text="Something not right? Send us a message.">
        <Button asChild variant="outline" className="mt-5">
          <Link href="/contact">Contact us</Link>
        </Button>
      </Panel>
    );
  }
  if (!program.key) {
    return <Panel title="Applications are closed" text="We’re not taking new educators right now. Please check back soon." />;
  }
  return <ApplyForm program={program} programKey={program.key} email={email} onDone={settle} />;
}

function ApplyForm({
  program,
  programKey,
  email,
  onDone,
}: {
  program: EducatorProgram;
  programKey: string;
  email: string | null;
  onDone: (status: EducatorStatus) => void;
}) {
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await applyAsEducator(programKey, answers);
    setBusy(false);
    if (result.ok) onDone(result.status);
    else setError(result.message);
  }

  return (
    <Panel
      title={program.status === "rejected" ? "Apply again" : "Apply now"}
      text={
        program.status === "rejected"
          ? "We couldn’t say yes last time. Tell us a bit more about where you teach."
          : `Applying as ${email ?? "your account"}.`
      }
    >
      <form onSubmit={submit} className="mt-5 space-y-4">
        {program.questions.map((question) => (
          <div key={question.key} className="space-y-1.5">
            <Label htmlFor={`educator-${question.key}`}>
              {question.label}
              {question.required ? null : (
                <span className="font-normal text-muted-foreground"> (optional)</span>
              )}
            </Label>
            <Input
              id={`educator-${question.key}`}
              value={answers[question.key] ?? ""}
              required={question.required}
              maxLength={2000}
              inputMode={question.kind === "link" ? "url" : undefined}
              placeholder={question.kind === "link" ? "https://" : undefined}
              onChange={(e) => setAnswers((was) => ({ ...was, [question.key]: e.target.value }))}
            />
          </div>
        ))}
        {error ? (
          <p role="alert" className="text-sm text-destructive-strong">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} className="w-full gap-2 sm:w-auto">
          {busy ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
          {busy ? "Sending" : "Send application"}
        </Button>
      </form>
    </Panel>
  );
}

function Panel({
  icon,
  title,
  text,
  children,
}: {
  icon?: React.ReactNode;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="border border-brand-line bg-background p-5 sm:p-7">
      {icon ? <div className="mb-3 text-brand">{icon}</div> : null}
      <h2 className="text-xl font-semibold text-foreground">{title}</h2>
      <p className="mt-1 break-words text-sm text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}
