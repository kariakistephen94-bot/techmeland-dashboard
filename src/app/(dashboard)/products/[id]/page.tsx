import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/catalog/product-detail";
import { getProduct, supplierOptions } from "@/modules/catalog/queries";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const d = getProduct((await params).id);
  return { title: d?.product.name ?? "Product" };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const detail = getProduct((await params).id);
  if (!detail) notFound();
  return <ProductDetail detail={detail} suppliers={supplierOptions()} />;
}
