"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button, Checkbox, Input, useToast } from "@/components/ui";
import { addTask, toggleTask } from "@/modules/crm/actions";
import { dateShort } from "@/lib/format";
import type { Task } from "@/server/types";
import { cn } from "@/lib/utils";

export function TaskList({ tasks, entityType, entityId, today }: { tasks: Task[]; entityType: "customer" | "lead"; entityId: string; today: string }) {
  const router = useRouter(); const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState(""); const [due, setDue] = useState(today); const [error, setError] = useState<string>();
  const [, start] = useTransition();
  const submit = () => start(async () => {
    const res = await addTask(entityType, entityId, title, due);
    if (!res.ok) { setError(res.error); return; }
    setTitle(""); setAdding(false); setError(undefined); toast({ tone: "success", title: "Follow-up scheduled" }); router.refresh();
  });
  return (
    <div>
      {tasks.length === 0 && !adding && <p className="text-sm text-muted">No follow-ups scheduled.</p>}
      <ul className="flex flex-col gap-1">
        {tasks.map((t) => {
          const overdue = !t.done && t.dueAt.slice(0, 10) < today;
          return (
            <li key={t.id} className="flex items-start gap-2.5 rounded-sm py-1.5">
              <Checkbox aria-label={`Mark "${t.title}" ${t.done ? "not done" : "done"}`} checked={t.done} onChange={() => start(async () => { const r = await toggleTask(t.id); if (!r.ok) toast({ tone: "danger", title: "Couldn't save", description: r.error }); router.refresh(); })} className="mt-0.5" />
              <div className="min-w-0 flex-1"><p className={cn("text-sm", t.done ? "text-muted line-through" : "text-ink")}>{t.title}</p>
                <p className={cn("text-xs", overdue ? "font-medium text-danger-ink" : "text-muted")}>{overdue ? "Overdue · " : "Due "}{dateShort(t.dueAt)}</p></div>
            </li>);
        })}
      </ul>
      {adding ? (
        <div className="mt-2 flex flex-col gap-2">
          <Input aria-label="Follow-up" placeholder="e.g. Send revised quote" value={title} onChange={(e) => { setTitle(e.target.value); setError(undefined); }} aria-invalid={!!error} data-autofocus />
          <div className="flex gap-2"><Input aria-label="Due date" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
            <Button variant="primary" onClick={submit}>Add</Button><Button variant="ghost" onClick={() => { setAdding(false); setError(undefined); }}>Cancel</Button></div>
          {error && <p className="text-xs text-danger-ink">{error}</p>}
        </div>
      ) : <Button size="sm" className="mt-2" onClick={() => setAdding(true)}><Plus />Add follow-up</Button>}
    </div>
  );
}
