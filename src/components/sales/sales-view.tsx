"use client";
import { Tabs } from "@/components/ui";
import { Pipeline } from "./pipeline";
import { OrdersPanel } from "./orders-panel";
import { QuotationsPanel } from "./quotations-panel";
import type { OppRow, OrderRow, QuotationRow } from "@/modules/sales/queries";

export type SalesTab = "pipeline" | "quotations" | "orders" | "invoices";

export function SalesView({ tab, opps, orders, quotes, customers, products, now }: {
  tab: SalesTab; opps: OppRow[]; orders: OrderRow[]; quotes: QuotationRow[]; customers: { id: string; name: string }[];
  products: { id: string; name: string; sku: string; price: number; stock: number }[]; now: number;
}) {
  return (
    <>
      <Tabs value={tab} className="mb-5" tabs={[
        { value: "pipeline", label: "Pipeline", count: opps.filter((o) => !["won", "lost"].includes(o.stage)).length, href: "/sales" },
        { value: "quotations", label: "Quotations", count: quotes.length, href: "/sales?tab=quotations" },
        { value: "orders", label: "Orders", count: orders.length, href: "/sales?tab=orders" },
        { value: "invoices", label: "Invoices", href: "/sales?tab=invoices" },
      ]} />
      {tab === "pipeline" && <Pipeline opps={opps} customers={customers} now={now} />}
      {tab === "quotations" && <QuotationsPanel quotes={quotes} customers={customers} products={products} />}
      {tab === "orders" && <OrdersPanel orders={orders} mode="orders" />}
      {tab === "invoices" && <OrdersPanel orders={orders} mode="invoices" />}
    </>
  );
}
