import type { FoundFacility, ScoreBreakdown } from "@/server/types";

/**
 * Fit score, 0–100, from what the listing actually contains. It measures how reachable and relevant a lead is,
 * not how likely it is to buy. Every point is explained in the breakdown shown next to the score.
 */
export function scoreFacility(f: FoundFacility): { score: number; breakdown: ScoreBreakdown } {
  const type = /hospital/i.test(f.type) ? 35 : /Diagnostic|Laboratory/.test(f.type) ? 32 : 25;
  const breakdown: ScoreBreakdown = [
    { label: `${f.type}: buys the kind of equipment Techmeland sells`, points: type },
    ...(f.phone ? [{ label: "Has a phone number", points: 20 }] : []),
    ...(f.website ? [{ label: "Has a website", points: 15 }] : []),
    ...(f.email ? [{ label: "Has an email address", points: 20 }] : []),
    ...(f.address ? [{ label: "Has a street address", points: 10 }] : []),
  ];
  return { score: Math.min(100, breakdown.reduce((s, b) => s + b.points, 0)), breakdown };
}
