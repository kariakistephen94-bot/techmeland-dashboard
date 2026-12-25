import { PageHeader } from "@/components/ui";
import { Catalogue } from "@/components/catalog/catalogue";
import { listProducts, supplierOptions } from "@/modules/catalog/queries";

export const metadata = { title: "Products & Inventory" };
export const dynamic = "force-dynamic";

export default function ProductsPage() {
  return (
    <>
      <PageHeader title="Products & Inventory" description="Medical equipment catalogue, live stock levels and supplier details." />
      <Catalogue products={listProducts()} suppliers={supplierOptions()} />
    </>
  );
}
