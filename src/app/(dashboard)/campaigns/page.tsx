import { PageHeader } from "@/components/ui";
import { CampaignsView } from "@/components/campaigns/campaigns-view";
import { listCampaigns } from "@/modules/campaigns/queries";
import { emailStatus } from "@/modules/outbound/email";
import { connectedNumbers, gatewayStatus } from "@/server/gateway";

export const metadata = { title: "Campaigns" };
export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  return (<><PageHeader title="Campaigns" description="Message a defined audience. Opt-outs are honoured and every send needs your confirmation." /><CampaignsView rows={listCampaigns()} numbers={connectedNumbers(await gatewayStatus())} emails={emailStatus().accounts.map((a) => a.address)} now={Date.now()} /></>);
}
