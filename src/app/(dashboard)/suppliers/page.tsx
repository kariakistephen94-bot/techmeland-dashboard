import { PageHeader } from "@/components/ui";
import { SupplierDirectory } from "@/components/directory/supplier-directory";
import { all } from "@/server/store";

export const metadata = { title: "Suppliers" };
export const dynamic = "force-dynamic";

export default function SuppliersPage() {
  return (<><PageHeader title="Suppliers" description="Who you buy equipment from, with contacts and lead times." /><SupplierDirectory suppliers={all("suppliers")} /></>);
}
