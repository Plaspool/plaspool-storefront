import type { Metadata } from "next";
import { Banknote, Package, Tag } from "lucide-react";
import type { AffiliateProgramme } from "../data/affiliate-api";
import { formatMinor } from "../data/format-money";
import { getAffiliateProgramme } from "../data/marketing";
import { EducatorApply, EducatorApplyButton } from "../educators/educator-apply";
import { AffiliateHome } from "./affiliate-home";

/** Whether the shop shows the programme. Turned off in the admin, it is hidden everywhere. */
export async function affiliatesOpen(): Promise<boolean> {
  return (await getAffiliateProgramme())?.open === true;
}

export async function affiliatesMetadata(): Promise<Metadata> {
  if ((await getAffiliateProgramme())?.open === false) return { title: "Affiliates", robots: { index: false } };
  return {
    title: "Affiliates",
    description: "Share PlaSpool, earn points on every order, and swap them for filament or cash.",
    alternates: { canonical: "/affiliates" },
  };
}

const naira = (minor: number) => formatMinor(minor, "NGN").replace(/\.00$/, "");

/** "each paid order of ₦20,000 or more" */
const earningOrder = ({ minOrderMinor = 0 }: AffiliateProgramme) =>
  `each paid order${minOrderMinor > 0 ? ` of ${naira(minOrderMinor)} or more` : ""}`;

/** The offer in one line, or null while nobody can join. */
export async function affiliateOffer(): Promise<string | null> {
  const programme = await getAffiliateProgramme();
  if (!programme?.open || programme.pointsPerOrder < 1) return null;
  return `Get ${naira(programme.pointsPerOrder * programme.pointValueMinor)} in points for ${earningOrder(programme)} from your link.`;
}

/** "5% off, or 10% off orders of ₦300,000 or more." */
function discountWords({ tiers, minItems }: AffiliateProgramme): string | null {
  if (tiers.length === 0) return null;
  const parts = tiers.map((t) => `${t.percentBps / 100}% off${t.fromMinor > 0 ? ` orders of ${naira(t.fromMinor)} or more` : ""}`);
  const all = parts.length > 1 ? `${parts.slice(0, -1).join(", ")}, or ${parts.at(-1)}` : parts[0];
  return minItems > 1 ? `Buy ${minItems} or more filaments and get ${all}.` : `Get ${all}.`;
}

export async function AffiliatesPage() {
  const programme = await getAffiliateProgramme();
  if (programme?.open === false) {
    return (
      <div className="mx-auto min-h-[60vh] max-w-4xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
        <AffiliateHome />
      </div>
    );
  }
  const discount = programme ? discountWords(programme) : null;
  const benefits = [
    {
      icon: Package,
      title: programme ? `${programme.pointsPerOrder} points an order` : "Points on every order",
      text: programme
        ? `Get ${naira(programme.pointsPerOrder * programme.pointValueMinor)} in points for ${earningOrder(programme)} from your link.`
        : "You earn each time someone buys from your link.",
    },
    { icon: Banknote, title: "Filament or cash", text: "Swap your points for filament, or ask us to pay you." },
    ...(discount ? [{ icon: Tag, title: "Money off for you", text: discount }] : []),
  ];

  return (
    <EducatorApply programme="affiliate">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
        <AffiliateHome>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Share PlaSpool. Earn filament.
          </h1>
          <p className="mt-4 max-w-lg text-muted-foreground">
            For makers, creators and community leaders with people who print.
          </p>
          <EducatorApplyButton className="mt-6 w-full sm:w-auto" />

          <ul className="mt-10 divide-y divide-brand-line border-y border-brand-line">
            {benefits.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-4 py-5">
                <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                <div>
                  <p className="font-semibold text-foreground">{title}</p>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>

          <h2 className="mt-10 text-xl font-semibold text-foreground sm:text-2xl">How it works</h2>
          <ol className="mt-5 grid gap-5 sm:grid-cols-3 sm:gap-8">
            {[
              ["Apply", "Tell us where you share."],
              ["Get your link", "We check it, then your link is on this page."],
              ["Share and earn", "Points are ready once the order is sent."],
            ].map(([title, text], i) => (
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
        </AffiliateHome>
      </div>
    </EducatorApply>
  );
}
