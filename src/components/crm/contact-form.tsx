"use client";
import { useState, useTransition } from "react";
import { Drawer, Button, Field, Input, Select, useToast } from "@/components/ui";
import type { ActionResult } from "@/modules/catalog/actions";
import { CATEGORIES } from "@/modules/catalog/stock";

export const FACILITY_TYPES = ["Hospital", "Clinic", "Private hospital", "Public hospital", "Specialist hospital", "Private clinic", "Medical centre", "Diagnostic centre", "Laboratory", "Specialist practice", "Distributor"];
export const COUNTRIES = ["Nigeria", "Ghana", "Kenya", "South Africa", "United Kingdom", "United States", "Other"];
export const LEAD_SOURCES = ["Lead Finder", "WhatsApp", "Website quote form", "Website contact form", "Referral", "Email campaign", "Trade show"];

export type ContactValues = {
  name: string; type: string; contactName: string; contactRole: string; email: string; phone: string; city: string; state: string; country: string;
  ownerId: string; website: string; source: string; productInterest: string;
};
const EMPTY: ContactValues = { name: "", type: "", contactName: "", contactRole: "", email: "", phone: "", city: "", state: "", country: "Nigeria", ownerId: "", website: "", source: "Referral", productInterest: CATEGORIES[0] };

/** One form for both customers and leads; `kind` switches the extra fields. */
export function ContactDrawer({ open, onClose, kind, id, initial, team, save, onSaved }: {
  open: boolean; onClose: () => void; kind: "customer" | "lead"; id?: string; initial?: Partial<ContactValues>;
  team: { id: string; name: string }[]; save: (v: ContactValues, id?: string) => Promise<ActionResult<{ id: string }>>; onSaved?: (id: string) => void;
}) {
  const toast = useToast();
  const blank = { ...EMPTY, ownerId: team[0]?.id ?? "" };
  const [v, setV] = useState<ContactValues>({ ...blank, ...initial });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const set = (k: keyof ContactValues, val: string) => setV((p) => ({ ...p, [k]: val }));
  const nameKey = "name";
  const label = kind === "customer" ? "Customer" : "Lead";

  const submit = () => start(async () => {
    const res = await save(v, id);
    if (!res.ok) { setErrors(res.fields ?? {}); toast({ tone: "danger", title: `Couldn't save ${label.toLowerCase()}`, description: res.error }); return; }
    toast({ tone: "success", title: id ? `${label} updated` : `${label} added`, description: v.name });
    setErrors({}); onClose(); if (!id) setV(blank);
    if (res.data) onSaved?.(res.data.id);
  });
  return (
    <Drawer open={open} onClose={onClose} title={id ? `Edit ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={pending} onClick={submit}>{id ? "Save changes" : `Add ${label.toLowerCase()}`}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={kind === "customer" ? "Facility name" : "Company name"} required error={errors.name ?? errors.company} className="sm:col-span-2">
          {(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!(errors.name ?? errors.company)} value={v[nameKey]} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Lakeshore Specialist Hospital" />}</Field>
        <Field label="Facility type">{(i) => (
          <Select id={i} value={v.type} onChange={(e) => set("type", e.target.value)}><option value="" disabled>Select a type</option>{FACILITY_TYPES.map((t) => <option key={t}>{t}</option>)}</Select>)}</Field>
        <Field label="Contact person" required error={errors.contactName}>{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!errors.contactName} value={v.contactName} onChange={(e) => set("contactName", e.target.value)} />}</Field>
        <Field label="Role">{(i) => <Input id={i} value={v.contactRole} onChange={(e) => set("contactRole", e.target.value)} placeholder="e.g. Procurement Manager" />}</Field>
        <Field label="Email" error={errors.email}>{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!errors.email} type="email" value={v.email} onChange={(e) => set("email", e.target.value)} />}</Field>
        <Field label="Phone / WhatsApp" error={errors.phone}>{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!errors.phone} type="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+234 …" />}</Field>
        <Field label="City">{(i) => <Input id={i} value={v.city} onChange={(e) => set("city", e.target.value)} />}</Field>
        <Field label="State / region">{(i) => <Input id={i} value={v.state} onChange={(e) => set("state", e.target.value)} />}</Field>
        <Field label="Country">{(i) => <Select id={i} value={v.country} onChange={(e) => set("country", e.target.value)}>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</Select>}</Field>
        <Field label="Assigned to">{(i) => <Select id={i} value={v.ownerId} onChange={(e) => set("ownerId", e.target.value)}>{team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>}</Field>
        {kind === "lead" && (<>
          <Field label="Website">{(i) => <Input id={i} type="url" value={v.website} onChange={(e) => set("website", e.target.value)} placeholder="https://" />}</Field>
          <Field label="Source">{(i) => <Select id={i} value={v.source} onChange={(e) => set("source", e.target.value)}>{LEAD_SOURCES.map((s) => <option key={s}>{s}</option>)}</Select>}</Field>
          <Field label="Interested in" className="sm:col-span-2">{(i) => <Select id={i} value={v.productInterest} onChange={(e) => set("productInterest", e.target.value)}><option value="">Not specified</option>{CATEGORIES.map((s) => <option key={s}>{s}</option>)}</Select>}</Field>
        </>)}
      </div>
    </Drawer>
  );
}
