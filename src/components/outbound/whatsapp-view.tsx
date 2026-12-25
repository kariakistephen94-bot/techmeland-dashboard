"use client";
import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send, MessageCircle, Check, CheckCheck, AlertCircle, Clock, ArrowLeft } from "lucide-react";
import { WhatsAppIcon } from "@/components/brand/channel-icons";
import { Button, Card, CardHeader, Badge, Callout, EmptyState, Modal, Field, Select, Textarea, Stat, useToast } from "@/components/ui";
import { NumbersCard } from "./whatsapp-numbers";
import { sendWhatsAppMessage } from "@/modules/outbound/actions";
import { numberName } from "@/lib/whatsapp";
import type { WhatsAppState } from "@/modules/outbound/queries";
import type { GatewayStatus, LinkedNumber } from "@/server/gateway";
import { dateTime, relative } from "@/lib/format";
import { cn } from "@/lib/utils";

function Tick({ status }: { status: string }) {
  if (status === "read") return <CheckCheck className="size-3.5 text-primary" aria-label="Read" />;
  if (status === "delivered") return <CheckCheck className="size-3.5 text-muted" aria-label="Delivered" />;
  if (status === "sent") return <Check className="size-3.5 text-muted" aria-label="Sent" />;
  if (status === "failed") return <AlertCircle className="size-3.5 text-danger" aria-label="Failed" />;
  return <Clock className="size-3.5 text-muted" aria-label="Queued" />;
}

export function WhatsAppView({ initial, now }: { initial: WhatsAppState; now: number }) {
  const router = useRouter(); const toast = useToast();
  const [live, setLive] = useState<{ from: GatewayStatus; status: GatewayStatus }>({ from: initial.status, status: initial.status });
  // Fresh server data (after a refresh) wins over what was polled before it.
  const status = live.from === initial.status ? live.status : initial.status;
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const numbers = status.reachable ? status.numbers : [];
  const ready = numbers.filter((n) => n.connected && n.number);
  const names = new Map(numbers.filter((n) => n.number).map((n) => [n.number!, n.label || `+${n.number}`]));
  const onStatus = useCallback((s: GatewayStatus) => setLive({ from: initial.status, status: s }), [initial.status]);

  const open = initial.conversations.find((c) => c.key === openKey);
  const lines = new Set(initial.conversations.flatMap((c) => c.messages.map((m) => m.subject).filter(Boolean)));
  const showLine = lines.size > 1 || ready.length > 1; // with a single number, saying which one adds nothing
  const via = (line?: string | null) => (showLine && line ? names.get(line) ?? `+${line}` : null);

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="min-w-0">
          <CardHeader title={<span className="flex items-center gap-2"><WhatsAppIcon brand className="size-[18px]" />Conversations</span>} description="Messages sent and received through your linked numbers"
            action={<Button variant="primary" onClick={() => setComposing(true)} disabled={!ready.length}><Send />New message</Button>} />
          {initial.conversations.length === 0 ? (
            <EmptyState icon={<MessageCircle />} title="No messages yet" description={ready.length ? "Send your first message to a customer or lead." : "Link a phone first, then your conversations appear here. Nothing is shown until real messages exist."} />
          ) : open ? (
            <div>
              <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 sm:px-5">
                <Button size="icon" variant="ghost" aria-label="Back to conversations" onClick={() => setOpenKey(null)}><ArrowLeft /></Button>
                <p className="min-w-0 truncate font-medium text-ink">{open.title}</p>
              </div>
              <ul className="flex max-h-[520px] flex-col gap-2 overflow-y-auto bg-subtle/50 p-4">
                {open.messages.map((m) => (
                  <li key={m.id} className={cn("max-w-[85%] rounded-lg px-3 py-2 text-sm", m.direction === "out" ? "self-end bg-primary-soft text-ink" : "self-start border border-border bg-surface text-ink")}>
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                    <p className="mt-1 flex items-center justify-end gap-1 text-2xs text-muted">{via(m.subject) && <span className="truncate">{m.direction === "out" ? "from" : "to"} {via(m.subject)} ·</span>}{dateTime(m.createdAt)}{m.direction === "out" && <Tick status={m.status} />}</p>
                    {m.error && <p className="mt-1 text-2xs text-danger-ink">{m.error}</p>}
                  </li>))}
              </ul>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {initial.conversations.map((c) => (
                <li key={c.key}><button type="button" onClick={() => setOpenKey(c.key)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-subtle sm:px-5">
                  <div className="min-w-0"><p className="truncate font-medium text-ink">{c.title}{via(c.line) && <span className="font-normal text-muted"> · {via(c.line)}</span>}</p><p className="truncate text-sm text-muted">{c.last.direction === "out" ? "You: " : ""}{c.last.text}</p></div>
                  <div className="flex shrink-0 flex-col items-end gap-1"><span className="text-xs text-muted">{relative(c.last.createdAt, now)}</span>{c.unreplied ? <Badge tone="warning" dot>Reply</Badge> : <Tick status={c.last.status} />}</div>
                </button></li>))}
            </ul>
          )}
        </Card>

        <div className="flex flex-col gap-5">
          <NumbersCard status={status} onStatus={onStatus} />
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Sent" value={String(initial.stats.sent)} /><Stat label="Delivered" value={String(initial.stats.delivered)} />
            <Stat label="Read" value={String(initial.stats.read)} /><Stat label="Replies" value={String(initial.stats.replies)} />
            <Stat label="Failed" value={String(initial.stats.failed)} /><Stat label="Opted out" value={String(initial.optOuts)} />
          </div>
          <p className="text-xs text-muted">Delivered and Read only count when WhatsApp confirms them. A message that was never confirmed stays at Sent.</p>
        </div>
      </div>

      <Composer open={composing} onClose={() => setComposing(false)} recipients={initial.recipients} numbers={ready} lines={Object.fromEntries(initial.conversations.map((c) => [c.key, c.line]))} />
    </>
  );
}

function Composer({ open, onClose, recipients, numbers, lines }: { open: boolean; onClose: () => void; recipients: WhatsAppState["recipients"]; numbers: LinkedNumber[]; lines: Record<string, string | null> }) {
  const router = useRouter(); const toast = useToast();
  const [who, setWho] = useState(""); const [text, setText] = useState(""); const [step, setStep] = useState<"write" | "confirm">("write");
  const [error, setError] = useState<string>(); const [pending, start] = useTransition();
  const [picked, setPicked] = useState("");
  const r = recipients.find((x) => `${x.type}:${x.id}` === who);
  // Default to the number this contact already talks to; with several numbers and no history, you choose.
  const usable = (n?: string | null) => numbers.find((x) => x.number === n);
  const sender = usable(picked) ?? usable(lines[who]) ?? (numbers.length === 1 ? numbers[0] : undefined);
  const reset = () => { setWho(""); setPicked(""); setText(""); setStep("write"); setError(undefined); };
  const send = () => start(async () => {
    const res = await sendWhatsAppMessage({ contactType: r!.type, contactId: r!.id, text, from: sender!.number!, confirmed: true });
    if (!res.ok) { setError(res.error); setStep("write"); return; }
    toast({ tone: "success", title: "Message sent", description: r!.name }); reset(); onClose(); router.refresh();
  });
  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title={step === "write" ? "New WhatsApp message" : "Send this message?"} description={step === "confirm" ? "It goes out immediately and can't be recalled." : undefined}
      footer={step === "write" ? <><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!r || !sender || !text.trim() || r.optedOut} onClick={() => setStep("confirm")}>Review</Button></>
        : <><Button onClick={() => setStep("write")}>Back</Button><Button variant="primary" loading={pending} onClick={send}><Send />Send now</Button></>}>
      {step === "write" ? (
        <div className="flex flex-col gap-4">
          <Field label="To">{(i) => <Select id={i} value={who} onChange={(e) => { setWho(e.target.value); setPicked(""); setError(undefined); }}><option value="" disabled>Choose a customer or lead</option>{recipients.map((x) => <option key={`${x.type}:${x.id}`} value={`${x.type}:${x.id}`}>{x.name} ({x.type}){x.optedOut ? " · opted out" : ""}</option>)}</Select>}</Field>
          {r?.optedOut && <Callout tone="warning" title="Opted out">This contact asked not to be messaged. They can't be selected.</Callout>}
          {numbers.length > 1 && <Field label="Send from" hint={!picked && lines[who] && usable(lines[who]) ? "The number this contact already talks to." : undefined}>{(i, d) => <Select id={i} aria-describedby={d} value={sender?.number ?? ""} onChange={(e) => { setPicked(e.target.value); setError(undefined); }}><option value="" disabled>Choose a number</option>{numbers.map((n) => <option key={n.id} value={n.number}>{numberName(n)}</option>)}</Select>}</Field>}
          <Field label="Message" error={error} hint={`${text.length}/1500`}>{(i, d) => <Textarea id={i} aria-describedby={d} aria-invalid={!!error} value={text} onChange={(e) => { setText(e.target.value); setError(undefined); }} placeholder="Write the message exactly as the customer should read it" />}</Field>
        </div>
      ) : (
        <div className="flex flex-col gap-3 text-sm">
          <p className="text-ink-2">To <span className="font-medium text-ink">{r?.name}</span> · <span className="num">+{r?.to}</span></p>
          <p className="text-ink-2">From <span className="font-medium text-ink">{sender && numberName(sender)}</span></p>
          <p className="whitespace-pre-wrap rounded-lg bg-primary-soft p-3 text-ink">{text}</p>
        </div>
      )}
    </Modal>
  );
}
