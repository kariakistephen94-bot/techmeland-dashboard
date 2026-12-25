import { PageHeader } from "@/components/ui";
import { SalesView, type SalesTab } from "@/components/sales/sales-view";
import { listOpportunities, listOrders, listQuotations, customerOptions } from "@/modules/sales/queries";
import { productOptions } from "@/modules/catalog/queries";

export const metadata = { title: "Sales" };
export const dynamic = "force-dynamic";

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const t = (await searchParams).tab;
  const tab: SalesTab = t === "quotations" || t === "orders" || t === "invoices" ? t : "pipeline";
  return (
    <>
      <PageHeader title="Sales" description="From first conversation to paid invoice: pipeline, quotations, orders and invoices." />
      <SalesView tab={tab} opps={listOpportunities()} orders={listOrders()} quotes={listQuotations()} customers={customerOptions()} products={productOptions()} now={Date.now()} />
    </>
  );
}
