"use client";
import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Drawer, Button, Field, Input, Select, Textarea, useToast } from "@/components/ui";
import { saveProduct, type ProductInput } from "@/modules/catalog/actions";
import { CATEGORIES } from "@/modules/catalog/stock";
import { PhotoField, uploadPhoto, type Picked } from "./photo-upload";

const EMPTY: ProductInput = { name: "", sku: "", category: "", brand: "", model: "", summary: "", description: "", price: 0, cost: 0, minStock: 5, supplierId: "", warrantyMonths: 12, status: "active", specs: [] };

export function ProductDrawer({ open, onClose, initial, id, suppliers, onSaved }: {
  open: boolean; onClose: () => void; initial?: ProductInput; id?: string; suppliers: { id: string; name: string }[]; onSaved?: (id: string) => void;
}) {
  const toast = useToast();
  const [v, setV] = useState<ProductInput>(initial ?? EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [reading, setReading] = useState(false); // a photo is still being prepared
  const [pending, start] = useTransition();
  const set = <K extends keyof ProductInput>(k: K, val: ProductInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const err = (k: string) => errors[k];

  const submit = () => start(async () => {
    const res = await saveProduct(v, id);
    if (!res.ok) { setErrors(res.fields ?? {}); toast({ tone: "danger", title: "Couldn't save product", description: res.error }); return; }
    let photoError: string | null = null;
    if (!id && res.data) for (const p of photos) if ((photoError = await uploadPhoto(res.data.id, p.blob))) break;
    if (photoError) toast({ tone: "danger", title: "Product added, but not all its photos", description: `${photoError} You can add them on the product's page.` });
    else toast({ tone: "success", title: id ? "Product updated" : "Product added", description: v.name });
    setErrors({}); onClose();
    if (!id) { setV(EMPTY); setPhotos([]); }
    if (res.data) onSaved?.(res.data.id);
  });

  return (
    <Drawer open={open} onClose={onClose} title={id ? "Edit product" : "Add product"} description="Medical equipment catalogue"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={pending || reading} onClick={submit}>{id ? "Save changes" : "Add product"}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Product name" required error={err("name")} className="sm:col-span-2">{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!err("name")} value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Bedside Patient Monitor" />}</Field>
        <Field label="SKU" required={!!id} error={err("sku")} hint={id ? "Two letters and digits, e.g. PM-1111" : "Leave empty to create one"}>{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!err("sku")} value={v.sku} onChange={(e) => set("sku", e.target.value.toUpperCase())} placeholder="PM-1111" className="font-mono" />}</Field>
        <Field label="Category" required error={err("category")}>{(i, d) => (
          <Select id={i} aria-describedby={d} aria-invalid={!!err("category")} value={v.category} onChange={(e) => set("category", e.target.value)}>
            <option value="" disabled>Select a category</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Select>)}</Field>
        <Field label="Brand">{(i) => <Input id={i} value={v.brand} onChange={(e) => set("brand", e.target.value)} />}</Field>
        <Field label="Model number">{(i) => <Input id={i} value={v.model} onChange={(e) => set("model", e.target.value)} />}</Field>
        <Field label="Selling price (₦)" error={err("price")} hint="Leave empty to show “Get a price”">{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!err("price")} type="number" inputMode="numeric" min={0} value={v.price || ""} onChange={(e) => set("price", Number(e.target.value))} />}</Field>
        <Field label="Cost price (₦)" error={err("cost")}>{(i, d) => <Input id={i} aria-describedby={d} type="number" inputMode="numeric" min={0} value={v.cost || ""} onChange={(e) => set("cost", Number(e.target.value))} />}</Field>
        <Field label="Minimum stock level" error={err("minStock")}>{(i) => <Input id={i} type="number" inputMode="numeric" min={0} value={v.minStock} onChange={(e) => set("minStock", Number(e.target.value))} />}</Field>
        <Field label="Warranty (months)" error={err("warrantyMonths")}>{(i, d) => <Input id={i} aria-describedby={d} aria-invalid={!!err("warrantyMonths")} type="number" inputMode="numeric" min={0} value={v.warrantyMonths} onChange={(e) => set("warrantyMonths", Number(e.target.value))} />}</Field>
        <Field label="Supplier" error={err("supplierId")}>{(i, d) => (
          <Select id={i} aria-describedby={d} aria-invalid={!!err("supplierId")} value={v.supplierId ?? ""} onChange={(e) => set("supplierId", e.target.value)}>
            <option value="">No supplier</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>)}</Field>
        <Field label="Status">{(i) => (
          <Select id={i} value={v.status} onChange={(e) => set("status", e.target.value as ProductInput["status"])}><option value="active">Active</option><option value="discontinued">Discontinued</option></Select>)}</Field>
        <Field label="Summary" className="sm:col-span-2">{(i) => <Input id={i} value={v.summary} onChange={(e) => set("summary", e.target.value)} placeholder="One line shown in the catalogue" />}</Field>
        <Field label="Description" className="sm:col-span-2">{(i) => <Textarea id={i} value={v.description} onChange={(e) => set("description", e.target.value)} />}</Field>

        <div className="sm:col-span-2">
          <p className="mb-2 text-sm font-medium text-ink">Specifications</p>
          <div className="flex flex-col gap-2">
            {v.specs.map((s, i) => (
              <div key={i} className="flex gap-2">
                <Input aria-label="Specification name" placeholder="e.g. Display" value={s.label} onChange={(e) => set("specs", v.specs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                <Input aria-label="Specification value" placeholder="e.g. 12.1” touchscreen" value={s.value} onChange={(e) => set("specs", v.specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                <Button size="icon" variant="ghost" aria-label="Remove specification" onClick={() => set("specs", v.specs.filter((_, j) => j !== i))}><Trash2 /></Button>
              </div>
            ))}
            <Button size="sm" className="self-start" onClick={() => set("specs", [...v.specs, { label: "", value: "" }])}><Plus />Add specification</Button>
          </div>
        </div>
        <div className="sm:col-span-2">{id ? <p className="text-xs text-muted">Photos are managed on the product's page.</p> : <PhotoField photos={photos} onChange={setPhotos} onReading={setReading} />}</div>
      </div>
    </Drawer>
  );
}
