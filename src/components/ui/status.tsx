import { Badge, type Tone } from "./badge";
import { titleCase } from "@/lib/format";

/** One place that maps every status in the app to a tone, so the same word always looks the same. */
const TONES: Record<string, Tone> = {
  active: "success", at_risk: "warning", inactive: "neutral",
  new: "neutral", contacted: "plum", qualified: "primary", unqualified: "neutral", converted: "success",
  proposal: "plum", negotiation: "warning", won: "success", lost: "danger",
  processing: "warning", shipped: "plum", delivered: "success", cancelled: "neutral",
  paid: "success", partial: "warning", pending: "neutral", overdue: "danger", void: "neutral",
  draft: "neutral", sent: "plum", accepted: "success", declined: "danger", expired: "neutral",
  in_stock: "success", low_stock: "warning", out_of_stock: "danger", discontinued: "neutral",
  completed: "neutral", paused: "warning",
};
const LABELS: Record<string, string> = { at_risk: "At risk", partial: "Partially paid", in_stock: "In stock", low_stock: "Low stock", out_of_stock: "Out of stock" };

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={TONES[status] ?? "neutral"} dot>{LABELS[status] ?? titleCase(status)}</Badge>;
}
export const statusLabel = (s: string) => LABELS[s] ?? titleCase(s);
