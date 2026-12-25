"use client";
import { useState, useTransition } from "react";
import { Modal, Button, Field, Input, Select, useToast } from "@/components/ui";
import { adjustStock } from "@/modules/catalog/actions";

export function StockModal({ open, onClose, productId, name, stock }: { open: boolean; onClose: () => void; productId: string; name: string; stock: number }) {
  const toast = useToast();
  const [type, setType] = useState<"receipt" | "adjustment" | "return">("receipt");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const n = Number(qty);
  const after = Number.isFinite(n) ? stock + (type === "adjustment" ? n : Math.abs(n)) : stock;

  const submit = () => start(async () => {
    const amount = type === "adjustment" ? n : Math.abs(n);
    const res = await adjustStock(productId, amount, type, reason);
    if (!res.ok) { setError(res.error); return; }
    toast({ tone: "success", title: "Stock updated", description: `${name}: ${stock} → ${stock + amount}` });
    setQty(""); setReason(""); setError(undefined); onClose();
  });

  return (
    <Modal open={open} onClose={onClose} title="Adjust stock" description={`${name} · ${stock} in stock now`}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={pending} disabled={!qty} onClick={submit}>Update stock</Button></>}>
      <div className="flex flex-col gap-4">
        <Field label="What happened?">{(i) => (
          <Select id={i} value={type} onChange={(e) => setType(e.target.value as typeof type)}>
            <option value="receipt">Stock received from supplier</option><option value="return">Customer return</option><option value="adjustment">Correction or write-off</option>
          </Select>)}</Field>
        <Field label={type === "adjustment" ? "Change in units" : "Units"} hint={type === "adjustment" ? "Use a minus sign to remove stock, e.g. -2" : undefined}>
          {(i) => <Input id={i} type="number" inputMode="numeric" value={qty} onChange={(e) => { setQty(e.target.value); setError(undefined); }} data-autofocus />}</Field>
        <Field label="Reason" error={error} hint="Kept in the inventory history.">{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!error} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. PO-2291" />}</Field>
        {qty && Number.isFinite(n) && <p className="rounded-sm bg-subtle px-3 py-2 text-sm text-ink-2">New stock level: <span className="num font-semibold text-ink">{after}</span></p>}
      </div>
    </Modal>
  );
}
