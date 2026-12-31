import type { AffiliateProgramme } from "../data/affiliate-api";
import { formatMinor } from "../data/format-money";

export const naira = (minor: number) => formatMinor(minor, "NGN").replace(/\.00$/, "");

export const paysBySpend = (p: AffiliateProgramme) => p.earnBy === "spend" && !!p.stepMinor && !!p.pointsPerStep;

export const earnsAnything = (p: AffiliateProgramme) => paysBySpend(p) || p.pointsPerOrder > 0;

/** "₦400 for every ₦10,000 your friends spend" */
export const earnWords = (p: AffiliateProgramme) =>
  paysBySpend(p)
    ? `${naira(p.pointsPerStep! * p.pointValueMinor)} in points for every ${naira(p.stepMinor!)} your friends spend`
    : `${naira(p.pointsPerOrder * p.pointValueMinor)} in points each time a new friend orders`;

/** The limits, as short sentences. */
export function earnRules(p: AffiliateProgramme): string[] {
  const { minOrderMinor = 0, maxPoints } = p;
  return [
    ...(minOrderMinor > 0 ? [`The order must be ${naira(minOrderMinor)} or more.`] : []),
    ...(paysBySpend(p) && maxPoints ? [`The most you get for one order is ${naira(maxPoints * p.pointValueMinor)}.`] : []),
    "Each friend counts once.",
  ];
}

/** The same sum the API does, for one round order. */
export function earnExample(p: AffiliateProgramme): string | null {
  if (!paysBySpend(p)) return null;
  const spent = Math.max(10_000_000, p.minOrderMinor ?? 0, p.stepMinor!);
  const points = Math.min(Math.floor(spent / p.stepMinor!) * p.pointsPerStep!, p.maxPoints ?? Infinity);
  return `If a friend spends ${naira(spent)}, you get ${naira(points * p.pointValueMinor)}.`;
}

/** What the friend gets, or null when there is nothing. */
export function friendWords(p: AffiliateProgramme): string | null {
  if (!p.friendPercentBps) return null;
  const from = p.friendMinOrderMinor ? ` of ${naira(p.friendMinOrderMinor)} or more` : "";
  const upTo = p.friendMaxOffMinor ? `, up to ${naira(p.friendMaxOffMinor)}` : "";
  return `${p.friendPercentBps / 100}% off their first order${from} with your link${upTo}`;
}
