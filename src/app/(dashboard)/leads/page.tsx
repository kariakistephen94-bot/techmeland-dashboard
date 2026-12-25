import { PageHeader } from "@/components/ui";
import { LeadList } from "@/components/crm/lead-list";
import { listLeads } from "@/modules/crm/queries";
import { teamOptions } from "@/modules/team/queries";

export const metadata = { title: "Leads" };
export const dynamic = "force-dynamic";

export default function LeadsPage() {
  return (
    <>
      <PageHeader title="Leads" description="Prospects from every source, scored and ready to convert." />
      <LeadList leads={listLeads()} team={teamOptions()} now={Date.now()} />
    </>
  );
}
