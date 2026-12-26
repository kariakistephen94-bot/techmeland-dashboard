import { PageHeader } from "@/components/ui";
import { EmailView } from "@/components/outbound/email-view";
import { emailStatus } from "@/modules/outbound/email";

export const metadata = { title: "Email" };
export const dynamic = "force-dynamic";

export default async function EmailPage({ searchParams }: { searchParams: Promise<{ error?: string; connected?: string }> }) {
  const q = await searchParams;
  return (<><PageHeader title="Email" description="Connect the Google accounts your campaigns send from." /><EmailView status={emailStatus()} error={q.error} justConnected={q.connected === "1"} /></>);
}
