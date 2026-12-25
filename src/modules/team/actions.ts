"use server";
import { revalidatePath } from "next/cache";
import { all, find, insert, update, remove, newId, saved, CURRENT_USER } from "@/server/store";
import type { ActionResult } from "@/modules/catalog/actions";

export type MemberInput = { name: string; role: string; email: string };

export async function saveMember(input: MemberInput, id?: string): Promise<ActionResult<{ id: string }>> {
  const v = { name: input.name.trim(), role: input.role.trim(), email: input.email.trim() };
  const fields: Record<string, string> = {};
  if (!v.name) fields.name = "Enter a name.";
  else if (all("team").some((t) => t.id !== id && t.name.toLowerCase() === v.name.toLowerCase())) fields.name = "Someone with this name is already on the team.";
  if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) fields.email = "Enter a valid email address.";
  if (Object.keys(fields).length) return { ok: false, error: "Check the highlighted fields.", fields };
  if (id) {
    if (!find("team", id)) return { ok: false, error: "Team member not found." };
    update("team", id, v);
  } else { id = newId("u"); insert("team", { id, ...v }); }
  revalidatePath("/team");
  return saved({ ok: true, data: { id } });
}

export async function deleteMember(id: string): Promise<ActionResult> {
  if (id === CURRENT_USER) return { ok: false, error: "The owner can't be deleted. Everything you do is recorded under this name." };
  const n = (["customers", "leads", "opportunities", "quotations", "orders", "tasks"] as const).reduce((s, k) => s + (all(k) as { ownerId: string }[]).filter((r) => r.ownerId === id).length, 0);
  if (n) return { ok: false, error: `${n} record${n === 1 ? " is" : "s are"} assigned to this person. Reassign their customers and leads first; orders and quotations keep their name.` };
  remove("team", id);
  revalidatePath("/team");
  return saved({ ok: true });
}
