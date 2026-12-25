"use client";
import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button, Card, EmptyState } from "@/components/ui";

/** Keeps the shell (sidebar, nav, Medi) alive when a page crashes, and offers a retry. */
export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <Card>
      <EmptyState icon={<AlertTriangle />} title="This page hit a problem"
        description="The rest of Techmeland still works. Try again, and if it keeps happening, reload the app."
        action={<><Button variant="primary" onClick={reset}>Try again</Button><Button onClick={() => location.reload()}>Reload</Button></>} />
      {error.digest && <p className="pb-6 text-center font-mono text-2xs text-faint">Ref {error.digest}</p>}
    </Card>
  );
}
