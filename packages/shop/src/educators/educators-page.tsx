import type { Metadata } from "next";
import { BadgePercent, CalendarCheck, ChevronRight, Ticket } from "lucide-react";
import { Button } from "@plaspool/ui";
import { Link } from "../components/link";
import { EducatorApply } from "./educator-apply";

export const educatorsMetadata: Metadata = {
  title: "15% off for educators",
  description:
    "Teachers, tutors and club leaders get 15% off every PlaSpool order. Apply in two minutes.",
  alternates: { canonical: "/educators" },
};

const BENEFITS = [
  { icon: BadgePercent, title: "15% off", text: "The price of your items, on every order." },
  { icon: Ticket, title: "No code", text: "It comes off by itself at checkout." },
  { icon: CalendarCheck, title: "No end date", text: "Free to join, and it doesn’t run out." },
];

const STEPS = [
  ["Apply", "Tell us where you teach."],
  ["We check it", "A person reads every application."],
  ["Shop for less", "Your 15% shows at checkout."],
];

export function EducatorsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
      <section className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div>
          <p className="text-sm font-medium text-brand">For educators</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
            You teach. We’ll take 15% off.
          </h1>
          <p className="mt-4 max-w-md text-muted-foreground">
            For school teachers, lecturers, tutors and club leaders who use 3D printing with their students.
          </p>
          <Button asChild size="lg" className="mt-6">
            <a href="#apply">Apply now</a>
          </Button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/educators/class-around-a-printer.webp"
          alt="Students working on a project beside a 3D printer"
          width={1600}
          height={1067}
          fetchPriority="high"
          className="aspect-[3/2] w-full object-cover"
        />
      </section>

      <ul className="mt-10 grid divide-y divide-brand-line border-y border-brand-line sm:mt-14 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {BENEFITS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-start gap-3 py-5 sm:px-6 sm:first:pl-0">
            <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
            <div>
              <p className="font-semibold text-foreground">{title}</p>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ul>

      <section id="apply" className="mt-10 grid scroll-mt-28 gap-8 sm:mt-14 lg:grid-cols-2 lg:gap-14">
        <div>
          <h2 className="text-xl font-semibold text-foreground sm:text-2xl">How it works</h2>
          <ol className="mt-5 space-y-5">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="flex gap-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand">
                  {i + 1}
                </span>
                <div>
                  <p className="font-semibold text-foreground">{title}</p>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link
            href="/posts/why-become-a-plaspool-educator"
            className="mt-7 inline-flex items-center gap-1 text-sm font-medium text-brand underline-offset-4 hover:underline"
          >
            Read more, with project ideas for your class
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
        <EducatorApply />
      </section>
    </div>
  );
}
