import { notFound } from "next/navigation";
import { LeadProfile } from "@/components/crm/lead-profile";
import { getLead } from "@/modules/crm/queries";
import { teamOptions, teamMap } from "@/modules/team/queries";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: getLead((await params).id)?.lead.company ?? "Lead" };
}

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const detail = getLead((await params).id);
  if (!detail) notFound();
  const who = Object.fromEntries(Object.values(teamMap()).map((t) => [t.id, t.name]));
  const now = Date.now();
  return <LeadProfile detail={detail} team={teamOptions()} who={who} now={now} today={new Date(now).toISOString().slice(0, 10)} />;
}
