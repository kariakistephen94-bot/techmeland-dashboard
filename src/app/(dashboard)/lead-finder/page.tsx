import { PageHeader } from "@/components/ui";
import { Finder } from "@/components/lead-finder/finder";
import { finderState } from "@/modules/lead-finder/queries";

export const metadata = { title: "Lead Finder" };
export const dynamic = "force-dynamic";

export default async function LeadFinderPage({ searchParams }: { searchParams: Promise<{ job?: string }> }) {
  const { job } = await searchParams;
  return (
    <>
      <PageHeader title="Lead Finder" description="Find hospitals, clinics and laboratories that may need equipment. Real listings only, checked against your CRM before you add them." />
      <Finder state={finderState(job)} now={Date.now()} />
    </>
  );
}
