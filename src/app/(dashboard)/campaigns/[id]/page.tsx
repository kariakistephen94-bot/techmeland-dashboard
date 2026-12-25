import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { CampaignDetail } from "@/components/campaigns/campaign-detail";
import { getCampaign } from "@/modules/campaigns/queries";
import { resolveAudience } from "@/modules/campaigns/audience";

export const dynamic = "force-dynamic";

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const d = getCampaign((await params).id);
  if (!d) notFound();
  const eligible = d.campaign.state === "draft" ? resolveAudience(d.campaign.channel, d.campaign.audience!).eligible.length : 0;
  return (<><PageHeader title={d.campaign.name} /><CampaignDetail data={d} eligible={eligible} /></>);
}
