"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mail, Unplug } from "lucide-react";
import { Button, Card, CardHeader, CardBody, Badge, Callout, Modal } from "@/components/ui";
import { disconnectEmailAction } from "@/modules/outbound/email-actions";

export function EmailView({ status, error, justConnected }: { status: { connected: boolean; address?: string; configured: boolean }; error?: string; justConnected: boolean }) {
  const router = useRouter(); const [ask, setAsk] = useState(false); const [pending, run] = useTransition();
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      {error && <Callout tone="danger" title="Couldn't connect">{error === "not_configured" ? "Google credentials aren't set on the server yet." : error === "denied" ? "Access was not granted." : error === "state" ? "The sign-in request expired. Try again." : error}</Callout>}
      {justConnected && status.connected && <Callout tone="success" title="Email connected">Campaigns can now send from this address.</Callout>}
      <Card>
        <CardHeader title={<span className="flex items-center gap-2"><Mail className="size-[18px]" />Gmail</span>} description="Send campaign email from your own Google account" action={<Badge tone={status.connected ? "success" : "neutral"} dot>{status.connected ? "Connected" : "Not connected"}</Badge>} />
        <CardBody className="flex flex-col gap-3 text-sm">
          {status.connected ? (<><p className="text-ink-2">Sending as <span className="font-medium text-ink">{status.address}</span>. Only the send permission was granted; Techmeland can't read your inbox.</p><Button onClick={() => setAsk(true)}><Unplug />Disconnect</Button></>)
            : status.configured ? (<><p className="text-ink-2">You'll approve a send-only permission on Google's own page. No password is shared with Techmeland.</p><Button variant="primary" onClick={() => { window.location.href = "/api/email/connect"; }}>Connect Google account</Button></>)
            : (<Callout tone="warning" title="Setup needed">Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and TOKEN_ENCRYPTION_KEY in .env.local (see .env.example), then add {`{APP_URL}`}/api/email/callback as an authorised redirect URI in Google Cloud. Until then email stays Not connected.</Callout>)}
        </CardBody>
      </Card>
      <Modal open={ask} onClose={() => setAsk(false)} title="Disconnect email?" description="Stored tokens are deleted and email campaigns can't send until you reconnect."
        footer={<><Button onClick={() => setAsk(false)}>Cancel</Button><Button variant="danger" loading={pending} onClick={() => run(async () => { await disconnectEmailAction(true); setAsk(false); router.refresh(); })}>Disconnect</Button></>}><span /></Modal>
    </div>
  );
}
