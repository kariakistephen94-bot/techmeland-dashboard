"use client";
import { Directory } from "./directory";
import { saveMember, deleteMember } from "@/modules/team/actions";
import type { TeamMember } from "@/server/types";

export function TeamDirectory({ team }: { team: TeamMember[] }) {
  return <Directory rows={team} noun="team member" intro="Assign customers, leads and deals to these people. Only the owner can sign in for now."
    columns={[{ key: "name", label: "Name", required: true }, { key: "role", label: "Role", placeholder: "e.g. Sales Executive" }, { key: "email", label: "Email", type: "email" }]}
    save={(v, id) => saveMember({ name: v.name, role: v.role, email: v.email }, id)} remove={deleteMember} />;
}
