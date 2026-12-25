import { PageHeader } from "@/components/ui";
import { TeamDirectory } from "@/components/directory/team-directory";
import { team } from "@/modules/team/queries";

export const metadata = { title: "Team" };
export const dynamic = "force-dynamic";

export default function TeamPage() {
  return (<><PageHeader title="Team" description="The people customers, leads and deals can be assigned to." /><TeamDirectory team={team()} /></>);
}
