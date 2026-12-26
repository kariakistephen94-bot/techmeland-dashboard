"use client";
import { useMemo, useState } from "react";
import {
  Plus, Download, Search, Trash2, Pencil, MoreHorizontal, Building2, Inbox, Filter, Copy, FlaskConical,
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, BarChart, Bar, Cell, LabelList } from "recharts";
import {
  Button, Badge, StatusDot, Card, CardHeader, CardBody, CardFooter, Field, Input, Textarea, Select, Checkbox, Switch,
  Table, THead, Th, TRow, Td, Skeleton, EmptyState, Callout, Progress, Avatar, Kbd, PageHeader, Tooltip, Segmented,
  Modal, Drawer, Menu, useToast, Stat,
} from "@/components/ui";
import { Mascot, MASCOT_LABEL, type MascotState } from "@/components/assistant/mascot";
import { Swatch } from "./swatches";
import { WhatsAppIcon, EmailIcon } from "@/components/brand/channel-icons";
import { cn } from "@/lib/utils";

/* ---------- Sample data: used ONLY on this page to demonstrate components. Never shown as business data. ---------- */
const SAMPLE_CUSTOMERS = [
  { name: "Lakeshore Specialist Hospital", contact: "Adaeze Okafor", city: "Lagos", type: "Private hospital", status: "Active", value: 48250000 },
  { name: "Crestview Diagnostics", contact: "Tunde Bello", city: "Abuja", type: "Diagnostic lab", status: "Negotiation", value: 12600000 },
  { name: "Harbour Family Clinic", contact: "Ngozi Eze", city: "Port Harcourt", type: "Private clinic", status: "Lead", value: 0 },
  { name: "Northgate Medical Centre", contact: "Ibrahim Musa", city: "Kano", type: "Medical centre", status: "Overdue", value: 7400000 },
  { name: "Accra Care Partners", contact: "Kwame Mensah", city: "Accra", type: "Distributor", status: "Active", value: 31800000 },
];
const SAMPLE_REVENUE = [
  { m: "Jul", v: 18.2 }, { m: "Aug", v: 21.4 }, { m: "Sep", v: 19.1 }, { m: "Oct", v: 26.8 }, { m: "Nov", v: 24.3 }, { m: "Dec", v: 29.6 },
];
const SAMPLE_CATEGORIES = [
  { c: "Patient monitoring", v: 34 }, { c: "Diagnostic", v: 27 }, { c: "Imaging", v: 16 },
  { c: "Laboratory", v: 11 }, { c: "Surgical", v: 8 }, { c: "Other", v: 4 },
];
const statusTone = { Active: "success", Negotiation: "plum", Lead: "neutral", Overdue: "danger" } as const;
const naira = (n: number) => (n ? `₦${(n / 1_000_000).toFixed(1)}M` : "—");

function Section({ id, title, description, children }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-border pt-8 first:border-0 first:pt-0">
      <div className="mb-5">
        <h2 className="text-xl font-semibold text-ink">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}
const Sample = () => <Badge tone="warning" className="ml-2 align-middle"><FlaskConical className="size-3" />Sample data</Badge>;

export function Showcase() {
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [sw, setSw] = useState(true);
  const [range, setRange] = useState<"7d" | "30d" | "90d">("30d");
  const [voice, setVoice] = useState<MascotState>("speaking");
  const [sort, setSort] = useState<{ k: "name" | "value"; d: "asc" | "desc" }>({ k: "value", d: "desc" });
  const [selected, setSelected] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [email, setEmail] = useState("");
  const emailErr = email && !/^\S+@\S+\.\S+$/.test(email) ? "Enter a valid business email." : undefined;

  const rows = useMemo(() => {
    const f = SAMPLE_CUSTOMERS.filter((c) => `${c.name} ${c.contact} ${c.city}`.toLowerCase().includes(q.toLowerCase()));
    return [...f].sort((a, b) => {
      const r = sort.k === "name" ? a.name.localeCompare(b.name) : a.value - b.value;
      return sort.d === "asc" ? r : -r;
    });
  }, [q, sort]);
  const toggleSort = (k: "name" | "value") => setSort((s) => ({ k, d: s.k === k && s.d === "desc" ? "asc" : "desc" }));
  const allSel = rows.length > 0 && rows.every((r) => selected.includes(r.name));

  return (
    <>
      <PageHeader eyebrow="Foundation" title="Design system"
        description="Techmel green: the tokens and components every Techmeland screen is built from. Green from surgical scrubs, plum for intelligence, warm linen neutrals — no blue."
        actions={<Button onClick={() => { navigator.clipboard?.writeText(location.href); toast({ tone: "success", title: "Link copied" }); }}><Copy />Copy link</Button>} />

      <nav aria-label="Sections" className="-mx-4 mb-8 flex gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {["Colour", "Typography", "Shape", "Buttons", "Forms", "Status", "Cards", "Tables", "Charts", "Overlays", "Feedback", "Assistant"].map((s) => (
          <a key={s} href={`#${s.toLowerCase()}`} className="shrink-0 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-2 hover:border-border-strong hover:text-ink">{s}</a>
        ))}
      </nav>

      <div className="flex flex-col gap-10">
        <Section id="colour" title="Colour" description="Green carries the brand and every primary action. Plum marks AI and informational states, replacing the usual blue. Neutrals are tinted warm-green so white surfaces feel clean, not sterile.">
          <p className="eyebrow mb-3">Brand</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <Swatch name="primary" role="Actions, active nav, focus" large />
            <Swatch name="primary-hover" role="Pressed / hover" large />
            <Swatch name="primary-soft" role="Selected rows, soft buttons" large />
            <Swatch name="plum" role="AI, info, assistant speaking" large />
            <Swatch name="plum-soft" role="AI surfaces" large />
          </div>
          <p className="eyebrow mb-3 mt-8">Neutrals &amp; text</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
            <Swatch name="canvas" role="App background" /><Swatch name="surface" role="Cards, panels" />
            <Swatch name="subtle" role="Hover, table head" /><Swatch name="border" role="Hairlines" />
            <Swatch name="ink" role="Headings, body" /><Swatch name="ink-2" role="Secondary text" />
            <Swatch name="muted" role="Labels, meta" /><Swatch name="faint" role="Placeholder only" />
          </div>
          <p className="eyebrow mb-3 mt-8">Status — always paired with an icon or label</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Swatch name="success" role="Paid, delivered, in stock" /><Swatch name="warning" role="Pending, low stock" />
            <Swatch name="danger" role="Overdue, failed, destructive" /><Swatch name="plum" role="Info, AI suggestion" />
          </div>
          <p className="eyebrow mb-3 mt-8">Chart series — fixed order, validated for colour-blind separation</p>
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
            {(["series-1", "series-2", "series-3", "series-4", "series-5", "series-6"] as const).map((s, i) => (
              <Swatch key={s} name={s} role={["Green", "Ochre", "Rose", "Olive", "Plum", "Clay"][i]} />
            ))}
          </div>
        </Section>

        <Section id="typography" title="Typography" description="Geist for interface text and Geist Mono for SKUs and IDs. A compact scale: 14px body, 13px dense UI, tabular figures in every number column.">
          <Card>
            <CardBody className="flex flex-col divide-y divide-border p-0 sm:p-0">
              {[
                ["3xl · 30/36", "text-3xl font-semibold", "₦184.2M revenue"],
                ["2xl · 24/30", "text-2xl font-semibold", "Page title"],
                ["xl · 20/28", "text-xl font-semibold", "Section heading"],
                ["base · 14/20 semibold", "text-base font-semibold", "Card title"],
                ["base · 14/20", "text-base", "Body text for descriptions and forms."],
                ["sm · 13/18", "text-sm text-ink-2", "Dense UI text in tables and menus."],
                ["xs · 12/16", "text-xs text-muted", "Captions, helper text, timestamps."],
                ["2xs · eyebrow", "eyebrow", "Section label"],
                ["mono · 13", "font-mono text-sm", "SKU-PM-4410 · ORD-2026-0193"],
              ].map(([meta, cls, txt]) => (
                <div key={meta} className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-baseline sm:gap-6 sm:px-5">
                  <span className="w-44 shrink-0 font-mono text-2xs text-faint">{meta}</span>
                  <span className={cn(cls, "min-w-0 truncate")}>{txt}</span>
                </div>
              ))}
            </CardBody>
          </Card>
        </Section>

        <Section id="shape" title="Shape, spacing & elevation" description="4px spacing grid. Radii stay small (6px controls, 10px cards) for a precise, clinical feel. Shadows are used sparingly: cards sit on hairlines, only overlays float.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[["xs · 4px", "rounded-xs", "Badges, kbd"], ["sm · 6px", "rounded-sm", "Buttons, inputs"], ["lg · 10px", "rounded-lg", "Cards"], ["xl · 14px", "rounded-xl", "Modals, sheets"]].map(([n, r, u]) => (
              <div key={n} className="flex items-center gap-3">
                <div className={cn("size-14 border-2 border-primary bg-primary-soft", r)} />
                <div><p className="text-sm font-medium">{n}</p><p className="text-xs text-muted">{u}</p></div>
              </div>
            ))}
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[["shadow-xs", "Cards, buttons"], ["shadow-sm", "Raised cards"], ["shadow-md", "Menus, popovers"], ["shadow-lg", "Modals, assistant"]].map(([s, u]) => (
              <div key={s} className={cn("rounded-lg border border-border bg-surface p-4", s)}>
                <p className="font-mono text-xs text-ink">{s}</p><p className="text-xs text-muted">{u}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section id="buttons" title="Buttons" description="One primary action per view. Buttons are 40px tall on phones for touch and 32px on desktop for density.">
          <Card><CardBody className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary"><Plus />New customer</Button>
              <Button><Download />Export</Button>
              <Button variant="soft">Add to campaign</Button>
              <Button variant="ghost"><Filter />Filters</Button>
              <Button variant="danger"><Trash2 />Delete</Button>
              <Button variant="link">View all</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="lg">Large</Button>
              <Button variant="primary">Medium</Button>
              <Button variant="primary" size="sm">Small</Button>
              <Button variant="primary" loading>Saving</Button>
              <Button disabled>Disabled</Button>
              <Tooltip label="Edit"><Button size="icon" aria-label="Edit"><Pencil /></Button></Tooltip>
              <Tooltip label="More actions"><Button size="icon" variant="ghost" aria-label="More"><MoreHorizontal /></Button></Tooltip>
            </div>
          </CardBody></Card>
        </Section>

        <Section id="forms" title="Forms" description="Labels above fields, helper text below, errors in plain language. Inputs render at 16px on phones so iOS never zooms.">
          <Card>
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Field label="Facility name" required>{(id, d) => <Input id={id} aria-describedby={d} placeholder="e.g. Lakeshore Specialist Hospital" />}</Field>
              <Field label="Business email" error={emailErr} hint="Used for quotations and invoices.">
                {(id, d) => <Input id={id} type="email" aria-describedby={d} aria-invalid={!!emailErr} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="procurement@hospital.ng" />}
              </Field>
              <Field label="Facility type">{(id) => (
                <Select id={id} defaultValue=""><option value="" disabled>Select a type</option><option>Private hospital</option><option>Diagnostic laboratory</option><option>Private clinic</option><option>Distributor</option></Select>
              )}</Field>
              <Field label="Search">{(id) => <Input id={id} leading={<Search />} placeholder="Search equipment…" />}</Field>
              <Field label="Notes" className="sm:col-span-2">{(id) => <Textarea id={id} placeholder="Procurement timeline, budget, decision makers…" />}</Field>
              <div className="flex flex-wrap items-center gap-6 sm:col-span-2">
                <Checkbox label="Opted in to WhatsApp" defaultChecked />
                <label className="flex items-center gap-2.5 text-sm"><Switch checked={sw} onChange={setSw} label="Low-stock alerts" />Low-stock alerts</label>
                <Segmented label="Range" value={range} onChange={setRange} options={[{ value: "7d", label: "7D" }, { value: "30d", label: "30D" }, { value: "90d", label: "90D" }]} />
              </div>
            </CardBody>
            <CardFooter><span>All fields can be edited later.</span><div className="flex gap-2"><Button>Cancel</Button><Button variant="primary" onClick={() => toast({ tone: "success", title: "Customer saved", description: "Lakeshore Specialist Hospital was added to the CRM." })}>Save</Button></div></CardFooter>
          </Card>
        </Section>

        <Section id="status" title="Status" description="Badges carry a word, not just a colour. Live dots pulse only when a connection is confirmed live.">
          <Card><CardBody className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2">
              <Badge tone="success" dot>Paid</Badge><Badge tone="warning" dot>Partially paid</Badge><Badge tone="danger" dot>Overdue</Badge>
              <Badge tone="plum" dot>Proposal sent</Badge><Badge tone="primary">Qualified</Badge><Badge>Draft</Badge><Badge tone="outline">Imported</Badge>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              <StatusDot tone="success" pulse label="WhatsApp connected" /><StatusDot tone="warning" label="Reconnecting" />
              <StatusDot tone="danger" label="Session expired" /><StatusDot label="Not configured" />
            </div>
          </CardBody></Card>
        </Section>

        <Section id="cards" title="Cards & KPIs" description="KPI tiles show an em dash, never a guess, when there is no data. Arrows are coloured by whether the change is good, not by direction.">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Revenue this month" value="₦29.6M" delta={12.4} icon={<Building2 />} />
            <Stat label="Outstanding payments" value="₦7.4M" delta={8.1} goodWhen="down" />
            <Stat label="Active leads" value="214" delta={0} />
            <Stat label="Low-stock products" value={null} note="Awaiting inventory data" />
          </div>
          <p className="mt-2 text-xs text-muted">Values above are sample data.</p>
        </Section>

        <Section id="tables" title="Tables" description="Sortable, selectable and searchable. Under 768px each row becomes a labelled card — no sideways scrolling.">
          <Card>
            <CardHeader title={<>Customers<Sample /></>} description={`${rows.length} of ${SAMPLE_CUSTOMERS.length}`}
              action={selected.length > 0 && <Button size="sm" variant="soft" onClick={() => toast({ tone: "info", title: `${selected.length} selected`, description: "Bulk actions open here." })}>{selected.length} selected</Button>} />
            <div className="px-4 pb-3 sm:px-5"><Input leading={<Search />} placeholder="Search customers…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" /></div>
            {rows.length === 0 ? (
              <EmptyState icon={<Search />} title="No matches" description={`Nothing matches “${q}”.`} action={<Button size="sm" onClick={() => setQ("")}>Clear search</Button>} />
            ) : (
              <Table>
                <THead><tr>
                  <Th className="w-10"><Checkbox aria-label="Select all" checked={allSel} onChange={() => setSelected(allSel ? [] : rows.map((r) => r.name))} /></Th>
                  <Th sort={sort.k === "name" ? sort.d : null} onSort={() => toggleSort("name")}>Customer</Th>
                  <Th>Location</Th><Th>Type</Th><Th>Status</Th>
                  <Th align="right" sort={sort.k === "value" ? sort.d : null} onSort={() => toggleSort("value")}>Lifetime value</Th>
                </tr></THead>
                <tbody>
                  {rows.map((r) => (
                    <TRow key={r.name} selected={selected.includes(r.name)}>
                      <Td className="rt-select"><Checkbox aria-label={`Select ${r.name}`} checked={selected.includes(r.name)} onChange={() => setSelected((s) => s.includes(r.name) ? s.filter((x) => x !== r.name) : [...s, r.name])} /></Td>
                      <Td><div className="flex items-center gap-2.5"><Avatar name={r.name} /><div className="min-w-0"><p className="truncate font-medium">{r.name}</p><p className="truncate text-xs text-muted">{r.contact}</p></div></div></Td>
                      <Td label="Location" className="text-ink-2">{r.city}</Td>
                      <Td label="Type" className="text-ink-2">{r.type}</Td>
                      <Td label="Status"><Badge tone={statusTone[r.status as keyof typeof statusTone]} dot>{r.status}</Badge></Td>
                      <Td label="Lifetime value" align="right" className="font-medium">{naira(r.value)}</Td>
                    </TRow>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </Section>

        <Section id="charts" title="Charts" description="Thin marks, recessive grid, hover tooltips. One series needs no legend; categories are labelled directly. Colours follow the fixed series order.">
          <div className="grid gap-5 xl:grid-cols-5">
            <Card className="xl:col-span-3">
              <CardHeader title={<>Revenue by month<Sample /></>} description="₦ millions, paid invoices" action={<Segmented label="Range" value={range} onChange={setRange} options={[{ value: "7d", label: "7D" }, { value: "30d", label: "30D" }, { value: "90d", label: "90D" }]} />} />
              <CardBody className="h-64 pl-1 sm:pl-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={SAMPLE_REVENUE} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs><linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(var(--series-1))" stopOpacity={0.18} /><stop offset="100%" stopColor="hsl(var(--series-1))" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid vertical={false} stroke="hsl(var(--grid))" />
                    <XAxis dataKey="m" tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted))", fontSize: 12 }} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted))", fontSize: 12 }} width={52} tickFormatter={(v) => `₦${v}M`} />
                    <RTooltip cursor={{ stroke: "hsl(var(--border-strong))" }} contentStyle={{ background: "hsl(var(--surface))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12, boxShadow: "0 6px 16px -4px rgb(19 32 27 / .1)" }}
                      labelStyle={{ color: "hsl(var(--muted))" }} itemStyle={{ color: "hsl(var(--ink))" }} formatter={(v: number) => [`₦${v}M`, "Revenue"]} />
                    <Area type="monotone" dataKey="v" stroke="hsl(var(--series-1))" strokeWidth={2} fill="url(#rev)" activeDot={{ r: 4, strokeWidth: 2, stroke: "hsl(var(--surface))" }} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>
            <Card className="xl:col-span-2">
              <CardHeader title={<>Sales by category<Sample /></>} description="Share of revenue, %" />
              <CardBody className="h-64 pl-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={SAMPLE_CATEGORIES} layout="vertical" margin={{ top: 0, right: 36, left: 0, bottom: 0 }} barCategoryGap={6}>
                    <XAxis type="number" hide domain={[0, 40]} />
                    <YAxis type="category" dataKey="c" tickLine={false} axisLine={false} width={118} tick={{ fill: "hsl(var(--ink-2))", fontSize: 12 }} />
                    <RTooltip cursor={{ fill: "hsl(var(--subtle))" }} contentStyle={{ background: "hsl(var(--surface))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} formatter={(v: number) => [`${v}%`, "Share"]} />
                    <Bar dataKey="v" radius={[0, 4, 4, 0]}>
                      {SAMPLE_CATEGORIES.map((_, i) => <Cell key={i} fill={i === 5 ? "hsl(var(--border-strong))" : `hsl(var(--series-${i + 1}))`} />)}
                      <LabelList dataKey="v" position="right" formatter={(v: number) => `${v}%`} style={{ fill: "hsl(var(--ink-2))", fontSize: 12 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>
          </div>
        </Section>

        <Section id="overlays" title="Overlays" description="Modals become bottom sheets on phones; drawers go full-width. Focus is trapped inside and returns to the trigger on close.">
          <Card><CardBody className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setModal(true)}>Open modal</Button>
            <Button onClick={() => setDrawer(true)}>Open drawer</Button>
            <Menu label="Row actions" align="start" trigger={(p) => <Button {...p}>Open menu<MoreHorizontal /></Button>}
              items={[
                { label: "Edit", icon: <Pencil />, hint: "E", onSelect: () => toast({ tone: "info", title: "Edit selected" }) },
                { label: "Send WhatsApp", icon: <WhatsAppIcon />, onSelect: () => toast({ tone: "info", title: "WhatsApp composer opens here" }) },
                { label: "Send email", icon: <EmailIcon />, onSelect: () => toast({ tone: "info", title: "Email composer opens here" }) },
                "separator",
                { label: "Delete", icon: <Trash2 />, danger: true, onSelect: () => setModal(true) },
              ]} />
            <Button onClick={() => toast({ tone: "success", title: "Quotation sent", description: "QT-0193 was emailed to procurement." })}>Success toast</Button>
            <Button onClick={() => toast({ tone: "danger", title: "Message failed", description: "WhatsApp session disconnected. Reconnect and retry." })}>Error toast</Button>
            <span className="flex items-center gap-1.5 text-xs text-muted">Search anywhere <Kbd>⌘</Kbd><Kbd>K</Kbd></span>
          </CardBody></Card>
          <Modal open={modal} onClose={() => setModal(false)} title="Delete customer?" description="Lakeshore Specialist Hospital and its 14 notes will be removed. Orders and invoices are kept for your records."
            footer={<><Button onClick={() => setModal(false)}>Cancel</Button><Button variant="danger" onClick={() => { setModal(false); toast({ tone: "success", title: "Customer deleted" }); }}>Delete customer</Button></>}>
            <Callout tone="warning" title="This cannot be undone">Type-to-confirm is used for bulk deletes of more than 10 records.</Callout>
          </Modal>
          <Drawer open={drawer} onClose={() => setDrawer(false)} title="Crestview Diagnostics" description="Diagnostic lab · Abuja"
            footer={<><Button onClick={() => setDrawer(false)}>Close</Button><Button variant="primary">Create quotation</Button></>}>
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3"><Avatar name="Tunde Bello" size={40} /><div><p className="font-medium">Tunde Bello</p><p className="text-sm text-muted">Head of procurement</p></div></div>
              <Callout tone="info" title="AI suggestion">No contact in 12 days while in Negotiation. Suggest a follow-up on the haematology analyser quote.</Callout>
              <p className="text-xs text-muted">Sample record for demonstration.</p>
            </div>
          </Drawer>
        </Section>

        <Section id="feedback" title="Feedback states" description="Every list has an empty, loading and error state designed up front.">
          <div className="grid gap-5 lg:grid-cols-3">
            <Card><EmptyState icon={<Inbox />} title="No conversations yet" description="Replies to WhatsApp campaigns land here." action={<Button size="sm" variant="primary">Connect WhatsApp</Button>} /></Card>
            <Card><CardBody className="flex flex-col gap-3" aria-busy>
              <div className="flex items-center gap-3"><Skeleton className="size-8 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3 w-2/3" /><Skeleton className="h-3 w-1/3" /></div></div>
              <div className="flex items-center gap-3"><Skeleton className="size-8 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/2" /><Skeleton className="h-3 w-1/4" /></div></div>
              <Skeleton className="h-24 w-full" />
            </CardBody></Card>
            <Card><CardBody className="flex flex-col gap-3">
              <Callout tone="danger" title="Couldn't load campaigns" action={<Button size="sm">Retry</Button>}>The server didn't respond.</Callout>
              <div><div className="mb-1.5 flex justify-between text-xs"><span className="text-ink-2">Lead discovery job</span><span className="num text-muted">62%</span></div><Progress value={62} label="Lead discovery progress" /></div>
              <div><div className="mb-1.5 flex justify-between text-xs"><span className="text-ink-2">Stock: ECG monitors</span><span className="num text-warning-ink">4 left</span></div><Progress value={18} tone="warning" label="Stock level" /></div>
            </CardBody></Card>
          </div>
        </Section>

        <Section id="assistant" title="Medi, the assistant" description="A green capsule robot with stethoscope earpieces and a clinical-cross antenna. The cross glows green while Medi listens and plum while it speaks — the two directions of the conversation never look the same.">
          <Card><CardBody className="flex flex-col items-center gap-6 py-8">
            <Mascot state={voice} size={160} level={0.6} />
            <p className="text-sm font-medium text-ink-2" aria-live="polite">{MASCOT_LABEL[voice]}</p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {(Object.keys(MASCOT_LABEL) as MascotState[]).map((s) => (
                <button key={s} type="button" onClick={() => setVoice(s)} aria-pressed={voice === s}
                  className={cn("h-8 rounded-full border px-3 text-xs font-medium", voice === s ? "border-primary/40 bg-primary-soft text-primary-ink" : "border-border text-ink-2 hover:bg-subtle")}>
                  {MASCOT_LABEL[s]}
                </button>
              ))}
            </div>
          </CardBody></Card>
        </Section>
      </div>
    </>
  );
}
