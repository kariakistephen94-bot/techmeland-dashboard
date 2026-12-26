"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send, Pause, Play, Ban } from "lucide-react";
import { Button, Card, CardHeader, CardBody, Badge, Callout, Modal, Stat, useToast } from "@/components/ui";
import { startCampaign, setCampaignState } from "@/modules/campaigns/actions";
import type { getCampaign } from "@/modules/campaigns/queries";

type Data = NonNullable<ReturnType<typeof getCampaign>>;
export function CampaignDetail({ data, eligible }: { data: Data; eligible: number }) {
  const { campaign: c, stats, messages } = data; const router = useRouter(); const toast = useToast();
  const [confirm, setConfirm] = useState<"start" | "cancel" | null>(null); const [pending, run] = useTransition();
  useEffect(() => { if (c.state !== "sending") return; const t = setInterval(() => router.refresh(), 5000); return () => clearInterval(t); }, [c.state, router]);
  const act = (fn: () => Promise<{ ok: boolean; error?: string }>) => run(async () => { const r = await fn(); setConfirm(null); if (!r.ok) toast({ tone: "danger", title: r.error ?? "Failed" }); router.refresh(); });
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2"><Badge tone={c.state === "sending" || c.state === "completed" ? "success" : c.state === "paused" ? "warning" : c.state === "cancelled" ? "danger" : "neutral"} dot>{c.state}</Badge>
        <span className="text-sm text-muted">{c.channel === "whatsapp" ? "WhatsApp" : "Email"} · {c.segment}{c.audience?.from ? ` · from ${c.channel === "whatsapp" ? "+" : ""}${c.audience.from}` : ""}</span>
        <div className="ml-auto flex gap-2">
          {c.state === "draft" && <Button variant="primary" disabled={eligible === 0} onClick={() => setConfirm("start")}><Send />Send to {eligible}</Button>}
          {c.state === "sending" && <Button loading={pending} onClick={() => act(() => setCampaignState(c.id, "pause"))}><Pause />Pause</Button>}
          {c.state === "paused" && <Button variant="primary" loading={pending} onClick={() => act(() => setCampaignState(c.id, "resume"))}><Play />Resume</Button>}
          {["sending", "paused", "draft"].includes(c.state ?? "") && <Button onClick={() => setConfirm("cancel")}><Ban />Cancel</Button>}
        </div></div>
      {c.pauseReason && c.state === "paused" && <Callout tone="warning" title="Paused">{c.pauseReason}</Callout>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Recipients" value={String(stats.recipients)} /><Stat label="Sent" value={String(stats.sent)} /><Stat label="Delivered" value={String(stats.delivered)} />
        <Stat label="Read" value={String(stats.read)} /><Stat label="Replies" value={String(stats.replies)} /><Stat label="Failed" value={String(stats.failed)} />
      </div>
      <Card><CardHeader title="Message" /><CardBody><p className="whitespace-pre-wrap text-sm text-ink">{c.body}</p></CardBody></Card>
      <Card><CardHeader title="Recipients" description={`Daily limit ${data.dailyCap} messages. Sends are spaced out on purpose.`} />
        {messages.length === 0 ? <CardBody><p className="text-sm text-muted">Nobody is queued until you confirm the send.</p></CardBody> : (
          <ul className="divide-y divide-border">{messages.map((m) => <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm sm:px-5"><span className="min-w-0 truncate text-ink">{m.who}</span><span className="shrink-0 text-muted">{m.status}{m.error ? ` · ${m.error}` : ""}</span></li>)}</ul>)}
      </Card>
      <Modal open={confirm === "start"} onClose={() => setConfirm(null)} title={`Send to ${eligible} people?`} description={`Messages go out one by one${c.audience?.from ? ` from ${c.channel === "whatsapp" ? "+" : ""}${c.audience.from}` : ""} and can't be recalled. Anyone who has opted out is skipped.`}
        footer={<><Button onClick={() => setConfirm(null)}>Back</Button><Button variant="primary" loading={pending} onClick={() => act(() => startCampaign(c.id, eligible, true))}><Send />Send campaign</Button></>}>
        <p className="whitespace-pre-wrap rounded-lg bg-primary-soft p-3 text-sm text-ink">{c.body}</p>
      </Modal>
      <Modal open={confirm === "cancel"} onClose={() => setConfirm(null)} title="Cancel this campaign?" description="Unsent messages are dropped. Messages already sent stay sent."
        footer={<><Button onClick={() => setConfirm(null)}>Keep it</Button><Button variant="danger" loading={pending} onClick={() => act(() => setCampaignState(c.id, "cancel", true))}>Cancel campaign</Button></>}><span /></Modal>
    </div>
  );
}
