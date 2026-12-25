"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, QrCode, Pencil, Unplug, MoreHorizontal, ShieldAlert } from "lucide-react";
import { Button, Card, CardHeader, CardBody, Badge, Callout, Modal, Menu, Field, Input, useToast } from "@/components/ui";
import { addWhatsAppNumber, relinkWhatsAppNumber, removeWhatsAppNumber, renameWhatsAppNumber } from "@/modules/outbound/actions";
import type { GatewayStatus, LinkedNumber } from "@/server/gateway";
import { numberName } from "@/lib/whatsapp";

const STATE: Record<LinkedNumber["state"], { label: string; tone: "success" | "warning" | "neutral" | "danger" }> = {
  open: { label: "Connected", tone: "success" }, qr: { label: "Waiting for scan", tone: "warning" }, starting: { label: "Starting", tone: "warning" },
  connecting: { label: "Connecting", tone: "warning" }, none: { label: "Not linked", tone: "neutral" }, logged_out: { label: "Logged out", tone: "danger" }, closed: { label: "Not linked", tone: "neutral" },
};
const SHOWN = 8;
const PENDING = ["starting", "qr", "connecting"];

/** The dashboard itself may be restarting or offline. Say so in a message instead of breaking the page. */
const attempt = <T extends { ok: boolean }>(p: Promise<T>): Promise<T | { ok: false; error: string }> =>
  p.catch(() => ({ ok: false as const, error: "Can't reach Techmeland right now. Check it's running, then refresh the page and try again." }));

/** Every linked number, with no limit on how many. Linking happens in a dialog that shows that number's own code. */
export function NumbersCard({ status, onStatus }: { status: GatewayStatus; onStatus: (s: GatewayStatus) => void }) {
  const router = useRouter(); const toast = useToast();
  const [dialog, setDialog] = useState<{ kind: "add" } | { kind: "scan"; id: string; isNew: boolean } | { kind: "rename" | "remove"; n: LinkedNumber } | null>(null);
  const [label, setLabel] = useState(""); const [qr, setQr] = useState<string | null>(null);
  const [pending, start] = useTransition(); const [showAll, setShowAll] = useState(false);
  const numbers = status.reachable ? status.numbers : [];
  const scanId = dialog?.kind === "scan" ? dialog.id : null;
  const scanning = numbers.find((n) => n.id === scanId);
  const busy = Boolean(scanId) || numbers.some((n) => PENDING.includes(n.state));
  const twice = numbers.filter((n, i) => n.number && numbers.findIndex((x) => x.number === n.number) !== i);
  const done = useRef(new Set<string>());

  // While something is linking or reconnecting, keep its code and state fresh. Stops once everything is settled.
  useEffect(() => {
    if (!busy) return;
    let off = false;
    const tick = async () => {
      const r = await fetch(`/api/whatsapp/qr${scanId ? `?id=${encodeURIComponent(scanId)}` : ""}`, { cache: "no-store" }).then((x) => (x.ok ? x.json() : null)).catch(() => null) as { status: GatewayStatus; qr: string | null } | null;
      if (off || !r) return;
      onStatus(r.status);
      if (!scanId) return;
      setQr(r.qr);
      const n = r.status.reachable ? r.status.numbers.find((x) => x.id === scanId) : undefined;
      if (n?.state === "open" && !done.current.has(scanId)) {
        done.current.add(scanId);
        toast({ tone: "success", title: "Number linked", description: numberName(n) }); setDialog(null); setQr(null); router.refresh();
      }
    };
    void tick();
    const t = setInterval(tick, 2000);
    return () => { off = true; clearInterval(t); };
  }, [busy, scanId, onStatus, router, toast]);

  const fail = (title: string, description: string) => toast({ tone: "danger", title, description });
  const scan = (id: string, isNew: boolean) => { done.current.delete(id); setQr(null); setDialog({ kind: "scan", id, isNew }); };
  const add = () => start(async () => { const r = await attempt(addWhatsAppNumber(label)); if (!r.ok) return fail("Couldn't start", r.error); scan(r.data!.id, true); });
  const again = (id: string, isNew: boolean) => start(async () => { const r = await attempt(relinkWhatsAppNumber(id)); if (!r.ok) return fail("Couldn't start", r.error); scan(id, isNew); });
  const rename = (n: LinkedNumber) => start(async () => { const r = await attempt(renameWhatsAppNumber(n.id, label)); if (!r.ok) return fail("Couldn't save", r.error); setDialog(null); router.refresh(); });
  const remove = (n: LinkedNumber) => start(async () => { const r = await attempt(removeWhatsAppNumber(n.id, true)); setDialog(null); if (!r.ok) return fail("Couldn't unlink", r.error); toast({ tone: "success", title: n.number ? "Number unlinked" : "Removed", description: numberName(n) }); router.refresh(); });
  // Closing the dialog before scanning a new number leaves nothing behind.
  const cancelScan = () => { const d = dialog; setDialog(null); setQr(null); if (d?.kind === "scan" && d.isNew && scanning?.state !== "open" && scanning?.state !== "connecting") start(async () => { await attempt(removeWhatsAppNumber(d.id, true)); router.refresh(); }); };

  return (
    <Card>
      <CardHeader title="Linked numbers" description={numbers.length ? `${numbers.filter((n) => n.connected).length} of ${numbers.length} connected` : "Link as many as you use"}
        action={status.reachable && <Button size="sm" variant="primary" onClick={() => { setLabel(""); setDialog({ kind: "add" }); }}><Plus />Link a number</Button>} />
      <CardBody className="flex flex-col gap-4">
        {!status.reachable ? (
          <Callout tone="danger" title={status.reason === "not_configured" ? "WhatsApp isn't set up" : "WhatsApp service not running"}>
            {status.reason === "not_configured" ? "Set GATEWAY_URL and GATEWAY_API_KEY in .env.local." : "Stop and start Techmeland again. Nothing is shown as connected until it responds."}
          </Callout>
        ) : numbers.length === 0 ? (
          <p className="text-sm text-ink-2">Link the numbers your team uses to talk to customers. You scan a code from each phone; no password is shared.</p>
        ) : (
          <ul className="-my-1 divide-y divide-border">
            {(showAll ? numbers : numbers.slice(0, SHOWN)).map((n) => {
              const s = STATE[n.state] ?? STATE.none, relink = n.state === "logged_out" || n.state === "closed" || n.state === "qr";
              return (
                <li key={n.id} className="flex items-center gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{n.label || n.name || (n.number ? <span className="num">+{n.number}</span> : "New number")}</p>
                    {(n.label || n.name) && n.number && <p className="num truncate text-xs text-muted">+{n.number}</p>}
                  </div>
                  <Badge tone={s.tone} dot>{s.label}</Badge>
                  <Menu label={`Options for ${numberName(n)}`} trigger={(p) => <Button size="icon" variant="ghost" aria-label={`Options for ${numberName(n)}`} {...p}><MoreHorizontal /></Button>}
                    items={[
                      ...(relink ? [{ label: "Show code", icon: <QrCode />, onSelect: () => again(n.id, false) }] : []),
                      { label: "Rename", icon: <Pencil />, onSelect: () => { setLabel(n.label); setDialog({ kind: "rename", n }); } },
                      { label: n.number ? "Unlink" : "Remove", icon: <Unplug />, danger: true, onSelect: () => setDialog({ kind: "remove", n }) },
                    ]} />
                </li>);
            })}
          </ul>
        )}
        {numbers.length > SHOWN && <Button size="sm" onClick={() => setShowAll(!showAll)}>{showAll ? "Show fewer" : `Show all ${numbers.length} numbers`}</Button>}
        {twice.length > 0 && <Callout tone="warning" title="Linked twice">{twice.map((n) => `+${n.number}`).join(", ")} is linked more than once. Unlink the extra one.</Callout>}
        <p className="flex items-start gap-2 text-xs text-muted"><ShieldAlert className="mt-0.5 size-3.5 shrink-0" />Unofficial linked-device connection. Keep volumes modest and only message people who expect to hear from you. WhatsApp can restrict numbers that spam, and more numbers don&rsquo;t change that.</p>
      </CardBody>

      <Modal open={dialog?.kind === "add"} onClose={() => setDialog(null)} title="Link a number" description="Have the phone with you. You'll scan a code with it next."
        footer={<><Button onClick={() => setDialog(null)}>Cancel</Button><Button variant="primary" loading={pending} onClick={add}><QrCode />Show code</Button></>}>
        <Field label="Name (optional)" hint="Helps you tell numbers apart, e.g. Sales Lagos">{(i, d) => <Input id={i} aria-describedby={d} maxLength={40} value={label} onChange={(e) => setLabel(e.target.value)} />}</Field>
      </Modal>
      <Modal open={dialog?.kind === "scan"} onClose={cancelScan} title="Scan with the phone" description="WhatsApp → Settings → Linked devices → Link a device" footer={<Button onClick={cancelScan}>Cancel</Button>}>
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-center">
          {scanning?.state === "closed" || scanning?.state === "logged_out" ? (
            <><p className="text-sm text-ink-2">This code wasn&rsquo;t scanned in time.</p><Button variant="primary" loading={pending} onClick={() => dialog?.kind === "scan" && again(dialog.id, dialog.isNew)}><QrCode />Show a new code</Button></>
          ) : qr && scanning?.state === "qr" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <><img src={qr} alt="WhatsApp pairing QR code" className="size-60 rounded-md border border-border bg-white p-2" /><p className="text-sm text-muted">The code refreshes by itself.</p></>
          ) : <p className="text-sm text-muted" role="status">{scanning?.state === "connecting" ? "Connecting…" : "Preparing the code…"}</p>}
        </div>
      </Modal>
      <Modal open={dialog?.kind === "rename"} onClose={() => setDialog(null)} title="Rename this number"
        footer={<><Button onClick={() => setDialog(null)}>Cancel</Button><Button variant="primary" loading={pending} onClick={() => dialog?.kind === "rename" && rename(dialog.n)}>Save</Button></>}>
        <Field label="Name">{(i) => <Input id={i} maxLength={40} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Sales Lagos" />}</Field>
      </Modal>
      <Modal open={dialog?.kind === "remove"} onClose={() => setDialog(null)} title={dialog?.kind === "remove" ? `Unlink ${numberName(dialog.n)}?` : ""} description="Techmeland stops sending and receiving on this number. Your other numbers aren't affected."
        footer={<><Button onClick={() => setDialog(null)}>Cancel</Button><Button variant="danger" loading={pending} onClick={() => dialog?.kind === "remove" && remove(dialog.n)}>Unlink</Button></>}>
        <p className="text-sm text-ink-2">Its message history here is kept. To use it again, scan a new code.</p>
      </Modal>
    </Card>
  );
}
