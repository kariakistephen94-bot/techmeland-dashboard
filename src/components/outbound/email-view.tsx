"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mail, Plus, Send, Unplug } from "lucide-react";
import { Button, Card, CardHeader, CardBody, Badge, Callout, Modal, useToast } from "@/components/ui";
import { disconnectEmailAction, sendTestEmail } from "@/modules/outbound/email-actions";
import type { EmailStatus } from "@/modules/outbound/email";

const OFFLINE = { ok: false as const, error: "Can't reach Techmeland right now. Refresh the page and try again." };

export function EmailView({ status, error, justConnected }: { status: EmailStatus; error?: string; justConnected: boolean }) {
  const router = useRouter(); const toast = useToast();
  const [ask, setAsk] = useState<{ id: string; address: string } | null>(null); const [testing, setTesting] = useState<string | null>(null); const [pending, run] = useTransition();
  const { accounts, max, configured } = status; const full = accounts.length >= max;
  const test = (a: { id: string; address: string }) => { setTesting(a.id); run(async () => {
    const r = await sendTestEmail(a.id).catch(() => OFFLINE); setTesting(null);
    toast(r.ok ? { tone: "success", title: "Test sent", description: `Check the inbox of ${a.address}` } : { tone: "danger", title: "Test not sent", description: r.error });
  }); };
  const disconnect = (id: string) => run(async () => { const r = await disconnectEmailAction(id, true).catch(() => OFFLINE); setAsk(null); if (!r.ok) toast({ tone: "danger", title: "Couldn't disconnect", description: r.error }); router.replace("/email"); router.refresh(); });
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      {error && <Callout tone="danger" title="Couldn't connect">{error === "not_configured" ? "Google credentials aren't set on the server yet." : error === "denied" ? "Access was not granted." : error === "state" ? "The sign-in request expired. Try again." : error}</Callout>}
      {justConnected && accounts.length > 0 && <Callout tone="success" title="Email connected">Campaigns can now send from this address.</Callout>}
      <Card>
        <CardHeader title={<span className="flex items-center gap-2"><Mail className="size-[18px]" />Gmail accounts</span>} description={`${accounts.length} of ${max} connected`}
          action={configured && accounts.length > 0 && !full && <Button size="sm" variant="primary" onClick={() => { window.location.href = "/api/email/connect"; }}><Plus />Add account</Button>} />
        <CardBody className="flex flex-col gap-4 text-sm">
          {accounts.length > 0 && (
            <ul className="-my-1 divide-y divide-border">{accounts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                <div className="flex min-w-0 flex-1 basis-56 items-center gap-2"><p className="truncate font-medium text-ink" title={a.address}>{a.address}</p><Badge tone="success" dot>Connected</Badge></div>
                <div className="flex gap-2">
                  <Button size="sm" loading={testing === a.id} disabled={pending} aria-label={`Send a test from ${a.address}`} onClick={() => test(a)}><Send />Send test</Button>
                  <Button size="sm" variant="ghost" disabled={pending} aria-label={`Disconnect ${a.address}`} onClick={() => setAsk(a)}><Unplug />Disconnect</Button>
                </div>
              </li>))}</ul>)}
          {!configured ? (<Callout tone="warning" title="Setup needed">Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and TOKEN_ENCRYPTION_KEY in .env.local (see .env.example), then add {`{APP_URL}`}/api/email/callback as an authorised redirect URI in Google Cloud. Until then email stays Not connected.</Callout>)
            : accounts.length === 0 ? (<><p className="text-ink-2">You&rsquo;ll approve a send-only permission on Google&rsquo;s own page. No password is shared with Techmeland.</p><Button variant="primary" onClick={() => { window.location.href = "/api/email/connect"; }}>Connect Google account</Button></>)
            : <p className="text-xs text-muted">Send-only: Techmeland can&rsquo;t read these inboxes, so replies arrive in Gmail. You choose the sending address for each campaign.{full && ` To add another, disconnect one first.`}</p>}
        </CardBody>
      </Card>
      <Modal open={Boolean(ask)} onClose={() => setAsk(null)} title={ask ? `Disconnect ${ask.address}?` : ""} description="Campaigns using this address pause until you connect it again. Your other accounts aren't affected."
        footer={<><Button onClick={() => setAsk(null)}>Cancel</Button><Button variant="danger" loading={pending} onClick={() => ask && disconnect(ask.id)}>Disconnect</Button></>}><span /></Modal>
    </div>
  );
}
