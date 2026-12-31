"use client";

import * as React from "react";
import { BadgeCheck, Clock, GraduationCap, Loader2, PauseCircle, Share2, UserRound } from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  Label,
  Skeleton,
  Textarea,
} from "@plaspool/ui";
import { EMPTY_PAGE, PageField, pageAnswerLink, type PageAnswer } from "../affiliates/page-field";
import { Link } from "../components/link";
import { readShopSession } from "../data/auth-api";
import { readPageLink } from "../data/page-link";
import {
  applyAsEducator,
  readEducatorProgram,
  type EducatorProgram,
  type EducatorStatus,
  type Programme,
} from "../data/educator-api";

type State =
  | { kind: "loading" }
  | { kind: "guest" }
  | { kind: "failed" }
  | { kind: "ready"; email: string | null; program: EducatorProgram };

const WORDS = {
  educator: {
    icon: <GraduationCap />,
    path: "/educators",
    title: "Become an educator",
    text: "Get 15% off every order. It takes two minutes.",
    again: "We couldn’t say yes last time. Tell us a bit more about where you teach.",
    signIn: "Your discount is saved to your account.",
    approved: "You’re a PlaSpool educator",
    paused: "Your educator discount is paused",
    closed: "We’re not taking new educators right now. Please check back soon.",
  },
  affiliate: {
    icon: <Share2 />,
    path: "/affiliates",
    title: "Become an affiliate",
    text: "Tell us where you share. It takes two minutes.",
    again: "We couldn’t say yes last time. Tell us a bit more about what you share.",
    signIn: "Your link and points are saved to your account.",
    approved: "You’re a PlaSpool affiliate",
    paused: "Your affiliate account is paused",
    closed: "We’re not taking new affiliates right now. Please check back soon.",
  },
} satisfies Record<Programme, Record<string, React.ReactNode>>;
type Words = (typeof WORDS)[Programme];

const Apply = React.createContext<{ label: string; open: () => void }>({
  label: "Apply now",
  open: () => {},
});

const LABEL: Partial<Record<EducatorStatus, string>> = {
  approved: "See your discount",
  pending: "See your application",
  suspended: "See your application",
};

async function load(programme: Programme): Promise<State> {
  const session = await readShopSession();
  if (session.kind !== "customer") return { kind: session.kind === "guest" ? "guest" : "failed" };
  const program = await readEducatorProgram(programme);
  return program ? { kind: "ready", email: session.customer.email, program } : { kind: "failed" };
}

/** Holds the application, so every button on the page opens the same one and closing it loses nothing. */
export function EducatorApply({
  programme = "educator",
  children,
}: {
  programme?: Programme;
  children: React.ReactNode;
}) {
  const [state, setState] = React.useState<State>({ kind: "loading" });
  const [open, setOpen] = React.useState(false);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [pages, setPages] = React.useState<Record<string, PageAnswer>>({});

  React.useEffect(() => {
    let live = true;
    void load(programme).then((next) => {
      if (!live) return;
      setState(next);
      if (new URLSearchParams(window.location.search).has("apply")) setOpen(true);
    });
    return () => {
      live = false;
    };
  }, [programme]);

  const status = state.kind === "ready" ? state.program.status : null;
  const value = React.useMemo(
    () => ({ label: (status && LABEL[status]) || "Apply now", open: () => setOpen(true) }),
    [status],
  );

  return (
    <Apply.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          mobile="sheet"
          className="max-w-md outline-none max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))] max-sm:pt-7"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
        >
          <Body
            words={WORDS[programme]}
            state={state}
            answers={answers}
            onAnswer={(key, answer) => setAnswers((was) => ({ ...was, [key]: answer }))}
            pages={programme === "affiliate" ? pages : null}
            onPage={(key, page) => setPages((was) => ({ ...was, [key]: page }))}
            onRetry={() => {
              setState({ kind: "loading" });
              void load(programme).then(setState);
            }}
            onDone={(next) =>
              setState((was) =>
                was.kind === "ready" ? { ...was, program: { ...was.program, status: next } } : was,
              )
            }
          />
        </DialogContent>
      </Dialog>
    </Apply.Provider>
  );
}

export function EducatorApplyButton({ className }: { className?: string }) {
  const { label, open } = React.useContext(Apply);
  return (
    <Button size="lg" className={className} onClick={open}>
      {label}
    </Button>
  );
}

interface BodyProps {
  words: Words;
  state: State;
  answers: Record<string, string>;
  onAnswer: (key: string, answer: string) => void;
  /** Null for a programme that asks for a plain address. */
  pages: Record<string, PageAnswer> | null;
  onPage: (key: string, page: PageAnswer) => void;
  onRetry: () => void;
  onDone: (status: EducatorStatus) => void;
}

function Body({ words, state, answers, onAnswer, pages, onPage, onRetry, onDone }: BodyProps) {
  if (state.kind === "loading") {
    return (
      <>
        <Head icon={words.icon} title={words.title} text="One moment." />
        <Skeleton className="h-40 w-full" />
      </>
    );
  }
  if (state.kind === "guest") {
    return (
      <>
        <Head icon={<UserRound />} title="Sign in to apply" text={words.signIn} />
        <Button asChild className="h-12 w-full">
          <Link href={`/sign-in?next=${encodeURIComponent(`${words.path}?apply=1`)}`}>
            Sign in or create an account
          </Link>
        </Button>
      </>
    );
  }
  if (state.kind === "failed") {
    return (
      <>
        <Head icon={words.icon} title="We couldn’t load the form" text="Please try again in a moment." />
        <Button variant="outline" className="h-12 w-full" onClick={onRetry}>
          Try again
        </Button>
      </>
    );
  }

  const { program, email } = state;
  if (program.status === "approved") {
    return (
      <>
        <Head
          icon={<BadgeCheck />}
          title={words.approved}
          text={`Your discount comes off at checkout when you order with ${email ?? "this account"}.`}
        />
        <Button asChild className="h-12 w-full">
          <Link href="/store">Go to the store</Link>
        </Button>
      </>
    );
  }
  if (program.status === "pending") {
    return (
      <Head
        icon={<Clock />}
        title="We’ve got your application"
        text={`We’ll read it and email our answer to ${email ?? "you"}.`}
      />
    );
  }
  if (program.status === "suspended") {
    return (
      <>
        <Head
          icon={<PauseCircle />}
          title={words.paused}
          text="Something not right? Send us a message."
        />
        <Button asChild variant="outline" className="h-12 w-full">
          <Link href="/contact">Contact us</Link>
        </Button>
      </>
    );
  }
  if (!program.key) {
    return (
      <Head
        icon={<Clock />}
        title="Applications are closed"
        text={words.closed}
      />
    );
  }
  return (
    <ApplyForm
      words={words}
      program={program}
      programKey={program.key}
      email={email}
      answers={answers}
      onAnswer={onAnswer}
      pages={pages}
      onPage={onPage}
      onDone={onDone}
    />
  );
}

function ApplyForm({
  words,
  program,
  programKey,
  email,
  answers,
  onAnswer,
  pages,
  onPage,
  onDone,
}: Pick<BodyProps, "words" | "answers" | "onAnswer" | "pages" | "onPage" | "onDone"> & {
  program: EducatorProgram;
  programKey: string;
  email: string | null;
}) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [wrong, setWrong] = React.useState<string | null>(null);
  const again = program.status === "rejected";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const ready: Record<string, string> = {};
    for (const { key, kind, required } of program.questions) {
      const typed = (pages && kind === "link" ? pages[key]?.text : answers[key])?.trim() ?? "";
      if (kind !== "link") {
        ready[key] = typed;
        continue;
      }
      if (typed === "" && !required) continue;
      const link = pages ? pageAnswerLink(pages[key] ?? EMPTY_PAGE) : readPageLink(typed);
      if (!link) {
        setWrong(key);
        document.getElementById(`educator-${key}`)?.focus();
        return;
      }
      ready[key] = link.url;
    }
    setBusy(true);
    setError(null);
    const result = await applyAsEducator(programKey, ready);
    setBusy(false);
    if (result.ok) onDone(result.status);
    else setError(result.message);
  }

  return (
    <>
      <Head
        icon={words.icon}
        title={again ? "Apply again" : words.title}
        text={
          again
            ? words.again
            : words.text
        }
      />
      <form onSubmit={submit} className="space-y-4">
        {program.questions.map((question) => (
          <div key={question.key} className="space-y-2">
            <Label htmlFor={`educator-${question.key}`} className="block leading-snug">
              {question.label}
              {question.required ? null : (
                <span className="font-normal text-muted-foreground"> (optional)</span>
              )}
            </Label>
            {pages && question.kind === "link" ? (
              <PageField
                id={`educator-${question.key}`}
                value={pages[question.key] ?? EMPTY_PAGE}
                invalid={wrong === question.key}
                onChange={(page) => onPage(question.key, page)}
              />
            ) : pages ? (
              <Textarea
                id={`educator-${question.key}`}
                value={answers[question.key] ?? ""}
                required={question.required}
                maxLength={2000}
                className="text-base md:text-base"
                onChange={(e) => onAnswer(question.key, e.target.value)}
              />
            ) : (
              <>
                <Input
                  id={`educator-${question.key}`}
                  value={answers[question.key] ?? ""}
                  required={question.required}
                  maxLength={2000}
                  inputMode={question.kind === "link" ? "url" : undefined}
                  placeholder={question.kind === "link" ? "yourschool.com" : undefined}
                  className="h-12 text-base"
                  onChange={(e) => {
                    setWrong(null);
                    onAnswer(question.key, e.target.value);
                  }}
                />
                {wrong === question.key ? (
                  <p role="alert" className="text-sm text-destructive-strong">
                    That isn’t a web address. Try one like yourschool.com.
                  </p>
                ) : null}
              </>
            )}
          </div>
        ))}
        {error ? (
          <p role="alert" className="text-sm text-destructive-strong">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} className="h-12 w-full gap-2">
          {busy ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
          {busy ? "Sending" : "Send application"}
        </Button>
        {email ? (
          <p className="break-words text-center text-xs text-muted-foreground">Applying as {email}</p>
        ) : null}
      </form>
    </>
  );
}

function Head({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center px-4 pb-2 text-center">
      <span
        aria-hidden="true"
        className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand [&>svg]:h-6 [&>svg]:w-6"
      >
        {icon}
      </span>
      <DialogTitle className="text-xl">{title}</DialogTitle>
      <DialogDescription className="mt-1 max-w-full break-words">{text}</DialogDescription>
    </div>
  );
}
