"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Download, Search, Users, Trash2, UserCog } from "lucide-react";
import { Button, Card, Input, Select, StatusBadge, Table, THead, Th, TRow, Td, Pagination, EmptyState, Checkbox, Avatar, Modal, Callout, Stat, Menu, useToast } from "@/components/ui";
import { ContactDrawer } from "./contact-form";
import { useList, downloadCsv } from "@/lib/use-list";
import { nairaShort, relative } from "@/lib/format";
import { saveCustomer, deleteCustomers, assignCustomers } from "@/modules/crm/actions";
import type { CustomerRow } from "@/modules/crm/queries";
import { FACILITY_TYPES } from "./contact-form";

export function CustomerDirectory({ customers, team, now }: { customers: CustomerRow[]; team: { id: string; name: string }[]; now: number }) {
  const router = useRouter();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [status, setStatus] = useState(""); const [type, setType] = useState(""); const [owner, setOwner] = useState("");
  const [pending, start] = useTransition();

  const list = useList(customers, {
    search: (c) => `${c.name} ${c.contactName} ${c.email} ${c.city} ${c.state} ${c.type}`,
    sorters: {
      name: (a, b) => a.name.localeCompare(b.name), purchases: (a, b) => a.totalPurchases - b.totalPurchases,
      last: (a, b) => a.lastInteraction.localeCompare(b.lastInteraction), city: (a, b) => a.city.localeCompare(b.city),
    },
    initialSort: { key: "last", dir: "desc" }, pageSize: 12,
  });
  const f = (set: (v: string) => void, key: string, fn: (v: string) => (c: CustomerRow) => boolean) => (v: string) => { set(v); list.setFilter(key, v ? fn(v) : null); };
  const pageIds = list.pageRows.map((c) => c.id);
  const allSel = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const active = customers.filter((c) => c.status === "active").length;
  const atRisk = customers.filter((c) => c.status === "at_risk").length;
  const outstanding = customers.reduce((s, c) => s + c.outstanding, 0);

  const doDelete = () => start(async () => {
    const res = await deleteCustomers(selected);
    setConfirmDelete(false);
    if (!res.ok) toast({ tone: "danger", title: "Couldn't delete", description: res.error });
    else if (res.data) toast({ tone: res.data.kept ? "info" : "success", title: `${res.data.deleted} deleted`, description: res.data.kept ? `${res.data.kept} kept because they have orders or quotations.` : undefined });
    setSelected([]); router.refresh();
  });
  const doAssign = (ownerId: string, name: string) => start(async () => {
    const r = await assignCustomers(selected, ownerId);
    if (!r.ok) { toast({ tone: "danger", title: "Couldn't assign", description: r.error }); return; }
    toast({ tone: "success", title: `Assigned to ${name}`, description: `${selected.length} customers updated` }); setSelected([]); router.refresh();
  });

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Customers" value={String(customers.length)} note={`${active} active`} />
        <Stat label="At risk" value={String(atRisk)} note="No order in 75+ days" />
        <Stat label="Outstanding" value={nairaShort(outstanding)} note="Unpaid invoice balances" />
        <Stat label="Lifetime sales" value={nairaShort(customers.reduce((s, c) => s + c.totalPurchases, 0))} note="Last 12 months" />
      </div>

      <Card className="mt-5">
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:p-4 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1 lg:max-w-sm"><Input leading={<Search />} placeholder="Search name, contact, city…" aria-label="Search customers" value={list.query} onChange={(e) => list.setQuery(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Select aria-label="Status" value={status} onChange={(e) => f(setStatus, "s", (v) => (c) => c.status === v)(e.target.value)} className="sm:w-36"><option value="">All statuses</option><option value="active">Active</option><option value="at_risk">At risk</option><option value="inactive">Inactive</option></Select>
            <Select aria-label="Type" value={type} onChange={(e) => f(setType, "t", (v) => (c) => c.type === v)(e.target.value)} className="sm:w-44"><option value="">All types</option>{FACILITY_TYPES.map((t) => <option key={t}>{t}</option>)}</Select>
            <Select aria-label="Salesperson" value={owner} onChange={(e) => f(setOwner, "o", (v) => (c) => c.ownerId === v)(e.target.value)} className="col-span-2 sm:w-44"><option value="">All salespeople</option>{team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>
          </div>
          <div className="flex items-center gap-2 lg:ml-auto">
            <Button className="hidden sm:inline-flex" onClick={() => downloadCsv("techmeland-customers.csv", ["Name", "Type", "Contact", "Email", "Phone", "City", "Country", "Status", "Owner", "Total purchases"], list.filtered.map((c) => [c.name, c.type, c.contactName, c.email, c.phone, c.city, c.country, c.status, c.ownerName, c.totalPurchases]))}><Download />Export</Button>
            <Button variant="primary" onClick={() => setAdding(true)}><Plus />Add customer</Button>
          </div>
        </div>

        {selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-primary-soft/60 px-4 py-2 sm:px-5">
            <span className="text-sm font-medium text-primary-ink">{selected.length} selected</span>
            <Menu label="Assign to" align="start" trigger={(p) => <Button size="sm" {...p}><UserCog />Assign</Button>} items={team.map((t) => ({ label: t.name, onSelect: () => doAssign(t.id, t.name) }))} />
            <Button size="sm" onClick={() => setConfirmDelete(true)}><Trash2 />Delete</Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected([])}>Clear</Button>
          </div>
        )}

        {list.total === 0 ? <EmptyState icon={<Users />} title="No customers match" description="Try a different search or clear the filters." /> : (
          <Table>
            <THead><tr>
              <Th className="w-10"><Checkbox aria-label="Select page" checked={allSel} onChange={() => setSelected(allSel ? selected.filter((s) => !pageIds.includes(s)) : [...new Set([...selected, ...pageIds])])} /></Th>
              <Th sort={list.sortFor("name")} onSort={() => list.toggleSort("name")}>Customer</Th>
              <Th sort={list.sortFor("city")} onSort={() => list.toggleSort("city")}>Location</Th><Th>Type</Th><Th>Status</Th><Th>Salesperson</Th>
              <Th align="right" sort={list.sortFor("purchases")} onSort={() => list.toggleSort("purchases")}>Purchases</Th>
              <Th sort={list.sortFor("last")} onSort={() => list.toggleSort("last")}>Last interaction</Th>
            </tr></THead>
            <tbody>
              {list.pageRows.map((c) => (
                <TRow key={c.id} selected={selected.includes(c.id)} onClick={() => router.push(`/customers/${c.id}`)}>
                  <Td className="rt-select"><span onClick={(e) => e.stopPropagation()}><Checkbox aria-label={`Select ${c.name}`} checked={selected.includes(c.id)} onChange={() => toggle(c.id)} /></span></Td>
                  <Td><div className="flex items-center gap-2.5"><Avatar name={c.name} /><div className="min-w-0"><p className="truncate font-medium">{c.name}</p><p className="truncate text-xs text-muted">{c.contactName}</p></div></div></Td>
                  <Td label="Location" className="text-ink-2">{c.city}, {c.country === "Nigeria" ? c.state : c.country}</Td>
                  <Td label="Type" className="text-ink-2">{c.type}</Td>
                  <Td label="Status"><StatusBadge status={c.status} /></Td>
                  <Td label="Salesperson" className="text-ink-2">{c.ownerName}</Td>
                  <Td label="Purchases" align="right" className="font-medium">{nairaShort(c.totalPurchases)}</Td>
                  <Td label="Last contact" className="text-muted">{relative(c.lastInteraction, now)}</Td>
                </TRow>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={list.page} pages={list.pages} total={list.total} pageSize={list.pageSize} onPage={list.setPage} noun="customers" />
      </Card>

      <ContactDrawer open={adding} onClose={() => setAdding(false)} kind="customer" team={team} onSaved={(id) => router.push(`/customers/${id}`)}
        save={(v, id) => saveCustomer({ name: v.name, type: v.type, contactName: v.contactName, contactRole: v.contactRole, email: v.email, phone: v.phone, city: v.city, state: v.state, country: v.country, ownerId: v.ownerId }, id)} />
      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title={`Delete ${selected.length} customer${selected.length === 1 ? "" : "s"}?`} description="This can't be undone."
        footer={<><Button onClick={() => setConfirmDelete(false)}>Cancel</Button><Button variant="danger" loading={pending} onClick={doDelete}>Delete</Button></>}>
        <Callout tone="warning" title="Customers with orders or quotations are kept">Their purchase history stays intact; only customers with no records are removed.</Callout>
      </Modal>
    </>
  );
}
