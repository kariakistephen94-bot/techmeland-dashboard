import Link from "next/link";
import { SearchX } from "lucide-react";
import { Card, EmptyState, buttonVariants } from "@/components/ui";

export default function NotFound() {
  return (
    <Card><EmptyState icon={<SearchX />} title="We couldn't find that record" description="It may have been deleted, or the link is out of date."
      action={<Link href="/overview" className={buttonVariants({ variant: "primary" })}>Back to overview</Link>} /></Card>
  );
}
