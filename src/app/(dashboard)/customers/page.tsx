import { PageHeader } from "@/components/ui";
import { CustomerDirectory } from "@/components/crm/customer-directory";
import { listCustomers } from "@/modules/crm/queries";
import { teamOptions } from "@/modules/team/queries";

export const metadata = { title: "Customers" };
export const dynamic = "force-dynamic";

export default function CustomersPage() {
  return (
    <>
      <PageHeader title="Customers" description="Hospitals, clinics and laboratories you sell to, with every interaction in one timeline." />
      <CustomerDirectory customers={listCustomers()} team={teamOptions()} now={Date.now()} />
    </>
  );
}
