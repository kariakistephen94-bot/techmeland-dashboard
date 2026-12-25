"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Users } from "lucide-react";
import { Button, Card, Drawer, EmptyState, Field, Input, Modal, Callout, Table, THead, Th, TRow, Td, useToast } from "@/components/ui";
import type { ActionResult } from "@/modules/catalog/actions";

type Values = Record<string, string>;
export type Column = { key: string; label: string; type?: "text" | "email" | "tel" | "number"; required?: boolean; placeholder?: string; hint?: string };

/** A simple list with add, edit and delete, shared by Team and Suppliers. The first column is the record's name. */
export function Directory({ rows, columns, noun, intro, save, remove }: {
  rows: (Values & { id: string })[]; columns: Column[]; noun: string; intro: string;
  save: (v: Values, id?: string) => Promise<ActionResult<{ id: string }>>; remove: (id: string) => Promise<ActionResult>;
}) {
  const router = useRouter(); const toast = useToast();
  const blank = () => Object.fromEntries(columns.map((c) => [c.key, c.type === "number" ? "0" : ""]));
  const [editing, setEditing] = useState<string | null>(null); // a row id, or "new"
  const [v, setV] = useState<Values>(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState<string | null>(null);
  const [delError, setDelError] = useState<string>();
  const [pending, start] = useTransition();
  const name = columns[0].key;
  const target = rows.find((r) => r.id === deleting);

  const open = (row?: Values & { id: string }) => { setV(row ? { ...row } : blank()); setErrors({}); setEditing(row?.id ?? "new"); };
  const submit = () => start(async () => {
    const r = await save(v, editing === "new" ? undefined : editing!);
    if (!r.ok) { setErrors(r.fields ?? {}); toast({ tone: "danger", title: `Couldn't save ${noun}`, description: r.error }); return; }
    toast({ tone: "success", title: editing === "new" ? `Added ${v[name]}` : `Updated ${v[name]}` }); setEditing(null); router.refresh();
  });
  const del = () => start(async () => {
    const r = await remove(deleting!);
    if (!r.ok) { setDelError(r.error); return; }
    toast({ tone: "success", title: "Deleted", description: target?.[name] }); setDeleting(null); setEditing(null); router.refresh();
  });

  return (
    <>
      <Card>
        <div className="flex items-center justify-between gap-3 border-b border-border p-3 sm:p-4"><p className="text-sm text-muted">{intro}</p><Button variant="primary" className="shrink-0" onClick={() => open()}><Plus />Add {noun}</Button></div>
        {rows.length === 0 ? <EmptyState icon={<Users />} title="Nothing here yet" description={`Add your first ${noun} to get started.`} /> : (
          <Table>
            <THead><tr>{columns.map((c) => <Th key={c.key}>{c.label}</Th>)}</tr></THead>
            <tbody>{rows.map((r) => (
              <TRow key={r.id} onClick={() => open(r)}>
                {columns.map((c, i) => i === 0 ? <Td key={c.key} className="font-medium">{r[c.key]}</Td> : <Td key={c.key} label={c.label} className="text-ink-2">{r[c.key] || "—"}</Td>)}
              </TRow>))}</tbody>
          </Table>)}
      </Card>

      <Drawer open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? `Add ${noun}` : `Edit ${noun}`}
        footer={<>
          {editing !== "new" && <Button variant="ghost" className="mr-auto text-danger-ink" onClick={() => { setDelError(undefined); setDeleting(editing); }}><Trash2 />Delete</Button>}
          <Button onClick={() => setEditing(null)}>Cancel</Button><Button variant="primary" loading={pending} onClick={submit}>{editing === "new" ? `Add ${noun}` : "Save changes"}</Button></>}>
        <div className="flex flex-col gap-4">
          {columns.map((c) => (
            <Field key={c.key} label={c.label} required={c.required} error={errors[c.key]} hint={c.hint}>{(i, d) => (
              <Input id={i} aria-describedby={d} aria-invalid={!!errors[c.key]} type={c.type ?? "text"} min={c.type === "number" ? 0 : undefined} placeholder={c.placeholder} value={v[c.key] ?? ""} onChange={(e) => setV((p) => ({ ...p, [c.key]: e.target.value }))} />)}</Field>))}
        </div>
      </Drawer>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title={`Delete ${target?.[name] ?? noun}?`} description="This can't be undone."
        footer={<><Button onClick={() => setDeleting(null)}>Cancel</Button><Button variant="danger" loading={pending} onClick={del}>Delete</Button></>}>
        {delError ? <Callout tone="warning" title="Can't delete">{delError}</Callout> : <p className="text-sm text-ink-2">Records already in use can&apos;t be deleted.</p>}
      </Modal>
    </>
  );
}
