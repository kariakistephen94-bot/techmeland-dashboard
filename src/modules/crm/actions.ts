"use server";
import { revalidatePath } from "next/cache";
import { saved, all, find, insert, update, remove, newId, log, CURRENT_USER } from "@/server/store";
import type { Customer, Lead, LeadStatus } from "@/server/types";
import type { ActionResult } from "@/modules/catalog/actions";
import { phoneKey } from "@/modules/outbound/phone";

export type CustomerInput = { name: string; type: string; contactName: string; contactRole: string; email: string; phone: string; city: string; state: string; country: string; ownerId: string };
export type LeadInput = Omit<CustomerInput, "name" | "country"> & { company: string; country: string; website: string; source: string; productInterest: string };

const emailOk = (e: string) => !e || /^\S+@\S+\.\S+$/.test(e);

function validateCustomer(i: CustomerInput | LeadInput, nameKey: "name" | "company") {
  const f: Record<string, string> = {};
  const name = (i as Record<string, string>)[nameKey];
  if (!name?.trim()) f[nameKey] = "Enter a name.";
  if (!i.contactName.trim()) f.contactName = "Enter a contact person.";
  if (!emailOk(i.email)) f.email = "Enter a valid email address.";
  if (!i.email.trim() && !i.phone.trim()) f.phone = "Add a phone number or an email.";
  return f;
}

/** Follow-ups belong to their customer or lead, so they go when it does. */
function removeTasks(entityType: "customer" | "lead", entityId: string) {
  for (const t of all("tasks").filter((x) => x.entityType === entityType && x.entityId === entityId)) remove("tasks", t.id);
}

export async function saveCustomer(input: CustomerInput, id?: string): Promise<ActionResult<{ id: string }>> {
  const fields = validateCustomer(input, "name");
  if (all("customers").some((c) => c.id !== id && c.name.toLowerCase() === input.name.trim().toLowerCase())) fields.name = "A customer with this name already exists.";
  if (Object.keys(fields).length) return { ok: false, error: "Check the highlighted fields.", fields };
  if (id) { update("customers", id, { ...input, name: input.name.trim() }); log("customer", id, "edit", "Customer details updated"); }
  else {
    const row: Customer = { ...input, name: input.name.trim(), id: newId("c"), status: "active", tags: [], createdAt: new Date().toISOString() };
    insert("customers", row); log("customer", row.id, "created", "Customer added"); id = row.id;
  }
  revalidatePath("/customers"); revalidatePath(`/customers/${id}`);
  return saved({ ok: true, data: { id } });
}

export async function deleteCustomers(ids: string[]): Promise<ActionResult<{ deleted: number; kept: number }>> {
  let deleted = 0, kept = 0;
  for (const id of ids) {
    if (all("orders").some((o) => o.customerId === id) || all("quotations").some((q) => q.customerId === id)) { kept++; continue; }
    removeTasks("customer", id); remove("customers", id); deleted++;
  }
  revalidatePath("/customers");
  return saved({ ok: true, data: { deleted, kept } });
}

export async function assignCustomers(ids: string[], ownerId: string): Promise<ActionResult> {
  if (!find("team", ownerId)) return { ok: false, error: "Choose a team member." };
  for (const id of ids) { update("customers", id, { ownerId }); log("customer", id, "assigned", `Assigned to ${find("team", ownerId)!.name}`); }
  revalidatePath("/customers");
  return saved({ ok: true });
}

export async function addNote(entityType: "customer" | "lead", entityId: string, kind: "note" | "call" | "whatsapp" | "email" | "meeting", text: string): Promise<ActionResult> {
  if (!text.trim()) return { ok: false, error: "Write something first." };
  const titles = { note: "Note added", call: "Call logged", whatsapp: "WhatsApp message", email: "Email sent", meeting: "Meeting logged" };
  log(entityType, entityId, kind, titles[kind], text.trim());
  if (entityType === "lead") update("leads", entityId, { lastContactAt: new Date().toISOString() });
  revalidatePath(`/${entityType}s/${entityId}`);
  return saved({ ok: true });
}

export async function addTask(entityType: "customer" | "lead", entityId: string, title: string, dueAt: string): Promise<ActionResult> {
  if (!title.trim()) return { ok: false, error: "Describe the follow-up." };
  if (!dueAt) return { ok: false, error: "Pick a due date." };
  insert("tasks", { id: newId("k"), title: title.trim(), entityType, entityId, dueAt, ownerId: CURRENT_USER, done: false, createdAt: new Date().toISOString() });
  revalidatePath(`/${entityType}s/${entityId}`); revalidatePath("/overview");
  return saved({ ok: true });
}
export async function toggleTask(id: string): Promise<ActionResult> {
  const t = find("tasks", id); if (!t) return { ok: false, error: "Task not found." };
  update("tasks", id, { done: !t.done });
  revalidatePath(`/${t.entityType}s/${t.entityId}`); revalidatePath("/overview");
  return saved({ ok: true });
}

export async function saveLead(input: LeadInput, id?: string): Promise<ActionResult<{ id: string }>> {
  const fields = validateCustomer(input, "company");
  if (all("leads").some((l) => l.id !== id && l.company.toLowerCase() === input.company.trim().toLowerCase())) fields.company = "This company is already in your leads.";
  if (Object.keys(fields).length) return { ok: false, error: "Check the highlighted fields.", fields };
  if (id) { update("leads", id, { ...input, company: input.company.trim() }); log("lead", id, "edit", "Lead details updated"); }
  else {
    const row: Lead = { ...input, company: input.company.trim(), id: newId("l"), status: "new", score: 40, verified: false, createdAt: new Date().toISOString(), lastContactAt: null };
    insert("leads", row); log("lead", row.id, "created", `Lead added from ${input.source}`); id = row.id;
  }
  revalidatePath("/leads");
  return saved({ ok: true, data: { id } });
}

export async function setLeadStatus(ids: string[], status: LeadStatus): Promise<ActionResult> {
  for (const id of ids) { update("leads", id, { status }); log("lead", id, "stage", `Marked ${status}`); }
  revalidatePath("/leads");
  return saved({ ok: true });
}

export async function deleteLeads(ids: string[]): Promise<ActionResult> {
  for (const id of ids) { removeTasks("lead", id); remove("leads", id); }
  revalidatePath("/leads");
  return saved({ ok: true });
}

/** The customer a lead already is, if any: same name or same phone number. */
function existingCustomer(l: Lead) {
  const name = l.company.trim().toLowerCase(), phone = phoneKey(l.phone);
  return all("customers").find((c) => c.name.trim().toLowerCase() === name) ?? (phone.length >= 7 ? all("customers").find((c) => phoneKey(c.phone) === phone) : undefined);
}

/**
 * Converts leads to customers. History moves with them: the customer timeline reads the lead's activity via fromLeadId.
 * A lead that is already a customer is linked to that record (whose details are left alone) instead of creating a second one.
 */
export async function convertLeads(ids: string[]): Promise<ActionResult<{ customerIds: string[]; linked: number; skipped: number }>> {
  const customerIds: string[] = []; let skipped = 0, linked = 0;
  for (const id of ids) {
    const l = find("leads", id);
    if (!l || l.status === "converted") { skipped++; continue; }
    const match = existingCustomer(l);
    const c: Customer = match ?? {
      id: newId("c"), name: l.company, type: l.type, contactName: l.contactName, contactRole: l.contactRole, email: l.email, phone: l.phone,
      city: l.city, state: l.state, country: l.country, status: "active", ownerId: l.ownerId, tags: [], createdAt: new Date().toISOString(), fromLeadId: l.id,
    };
    if (!match) insert("customers", c);
    else { linked++; if (!match.fromLeadId) update("customers", match.id, { fromLeadId: l.id }); }
    update("leads", id, { status: "converted", convertedCustomerId: c.id });
    for (const o of all("opportunities").filter((x) => x.leadId === id)) update("opportunities", o.id, { customerId: c.id });
    log("lead", id, "converted", match ? `Linked to existing customer ${match.name}` : "Converted to customer");
    log("customer", c.id, "created", match ? `Lead ${l.company} linked` : "Converted from lead", `Source: ${l.source}. ${c.fromLeadId && c.fromLeadId !== l.id ? "Earlier activity is on the lead's own page." : "Earlier activity stays on this timeline."}`);
    customerIds.push(c.id);
  }
  revalidatePath("/leads"); revalidatePath("/customers"); revalidatePath("/sales");
  return saved({ ok: true, data: { customerIds, linked, skipped } });
}
