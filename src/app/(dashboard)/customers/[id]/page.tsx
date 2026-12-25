import { notFound } from "next/navigation";
import { CustomerProfile } from "@/components/crm/customer-profile";
import { getCustomer } from "@/modules/crm/queries";
import { teamOptions, teamMap } from "@/modules/team/queries";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: getCustomer((await params).id)?.customer.name ?? "Customer" };
}

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const detail = getCustomer((await params).id);
  if (!detail) notFound();
  const who = Object.fromEntries(Object.values(teamMap()).map((t) => [t.id, t.name]));
  const now = Date.now();
  return <CustomerProfile detail={detail} team={teamOptions()} who={who} now={now} today={new Date(now).toISOString().slice(0, 10)} />;
}
