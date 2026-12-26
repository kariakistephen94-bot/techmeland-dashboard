import { PageHeader } from "@/components/ui";
import { Finder } from "@/components/lead-finder/finder";
import { GoogleLookup } from "@/components/lead-finder/google-lookup";
import { Sources } from "@/components/lead-finder/sources";
import { DAILY_LOOKUPS, googleConfigured, lookupsLeft } from "@/modules/lead-finder/google";
import { finderState } from "@/modules/lead-finder/queries";

export const metadata = { title: "Lead Finder" };
export const dynamic = "force-dynamic";

export default async function LeadFinderPage({ searchParams }: { searchParams: Promise<{ job?: string }> }) {
  const { job } = await searchParams;
  const finder = <Finder state={finderState(job)} now={Date.now()} />;
  return (
    <>
      <PageHeader title="Lead Finder" description="Find hospitals, clinics and laboratories that may need equipment. Real listings only, checked against your CRM before you add them." />
      {googleConfigured() ? <Sources start={job ? "open" : "google"} google={<GoogleLookup left={lookupsLeft()} daily={DAILY_LOOKUPS} />} open={finder} /> : finder}
    </>
  );
}
