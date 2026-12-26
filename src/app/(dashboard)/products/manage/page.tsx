import { PageHeader } from "@/components/ui";
import { ManageProducts } from "@/components/catalog/manage-products";
import { listProducts } from "@/modules/catalog/queries";

export const metadata = { title: "Edit many products" };
export const dynamic = "force-dynamic";

export default function ManageProductsPage() {
  return (
    <>
      <PageHeader title="Edit many products" description="Add, price and update products together. Active products show on the website within about 5 minutes of saving." />
      <ManageProducts products={listProducts()} />
    </>
  );
}
