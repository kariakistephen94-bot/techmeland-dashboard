"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { StickyNote, Phone, Users } from "lucide-react";
import { WhatsAppIcon, EmailIcon } from "@/components/brand/channel-icons";
import { Button, Textarea, useToast } from "@/components/ui";
import { addNote } from "@/modules/crm/actions";
import { cn } from "@/lib/utils";

const KINDS = [
  { v: "note", label: "Note", Icon: StickyNote }, { v: "call", label: "Call", Icon: Phone }, { v: "whatsapp", label: "WhatsApp", Icon: WhatsAppIcon },
  { v: "email", label: "Email", Icon: EmailIcon }, { v: "meeting", label: "Meeting", Icon: Users },
] as const;

/** Logs an interaction against the record. Sending real WhatsApp/email arrives in Phase 4; this records what happened. */
export function NoteComposer({ entityType, entityId }: { entityType: "customer" | "lead"; entityId: string }) {
  const router = useRouter(); const toast = useToast();
  const [kind, setKind] = useState<(typeof KINDS)[number]["v"]>("note");
  const [text, setText] = useState(""); const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const submit = () => start(async () => {
    const res = await addNote(entityType, entityId, kind, text);
    if (!res.ok) { setError(res.error); return; }
    setText(""); setError(undefined); toast({ tone: "success", title: "Added to timeline" }); router.refresh();
  });
  return (
    <div className="rounded-md border border-border bg-subtle/50 p-3">
      <div className="mb-2 flex flex-wrap gap-1" role="radiogroup" aria-label="Interaction type">
        {KINDS.map(({ v, label, Icon }) => (
          <button key={v} type="button" role="radio" aria-checked={kind === v} onClick={() => setKind(v)}
            className={cn("flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium", kind === v ? "border-primary/40 bg-primary-soft text-primary-ink" : "border-border bg-surface text-ink-2 hover:bg-subtle")}>
            <Icon className="size-3.5" />{label}
          </button>))}
      </div>
      <Textarea value={text} onChange={(e) => { setText(e.target.value); setError(undefined); }} placeholder="What happened? e.g. Called procurement, they want a revised quote." aria-label="Interaction details" aria-invalid={!!error} className="min-h-[64px] bg-surface" />
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className={cn("text-xs", error ? "text-danger-ink" : "text-muted")}>{error ?? "Logged on the timeline with today's date."}</p>
        <Button size="sm" variant="primary" loading={pending} onClick={submit}>Add to timeline</Button>
      </div>
    </div>
  );
}
