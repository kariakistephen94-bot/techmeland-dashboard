import { PageHeader } from "@/components/ui";
import { WhatsAppView } from "@/components/outbound/whatsapp-view";
import { whatsappState } from "@/modules/outbound/queries";

export const metadata = { title: "WhatsApp" };
export const dynamic = "force-dynamic";

export default async function WhatsAppPage() {
  return (
    <>
      <PageHeader title="WhatsApp" description="Link your numbers, see conversations, and message customers. Every send is confirmed first." />
      <WhatsAppView initial={await whatsappState()} now={Date.now()} />
    </>
  );
}
