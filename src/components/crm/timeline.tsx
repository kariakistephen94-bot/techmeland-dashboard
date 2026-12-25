import { MessageCircle, Mail, Phone, StickyNote, Users, ShoppingCart, Banknote, UserPlus, ArrowRightLeft, Pencil, PackagePlus, Sparkles, CheckCircle2, Inbox } from "lucide-react";
import { WhatsAppIcon, EmailIcon } from "@/components/brand/channel-icons";
import { dateTime } from "@/lib/format";
import type { Activity } from "@/server/types";
import { cn } from "@/lib/utils";

const ICONS: Record<string, { Icon: React.ComponentType<{ className?: string }>; tone: string }> = {
  whatsapp: { Icon: WhatsAppIcon, tone: "bg-success-soft text-success-ink" }, email: { Icon: EmailIcon, tone: "bg-plum-soft text-plum-ink" },
  call: { Icon: Phone, tone: "bg-primary-soft text-primary-ink" }, note: { Icon: StickyNote, tone: "bg-warning-soft text-warning-ink" },
  meeting: { Icon: Users, tone: "bg-primary-soft text-primary-ink" }, order: { Icon: ShoppingCart, tone: "bg-sunken text-ink-2" },
  payment: { Icon: Banknote, tone: "bg-success-soft text-success-ink" }, created: { Icon: UserPlus, tone: "bg-sunken text-ink-2" },
  converted: { Icon: CheckCircle2, tone: "bg-success-soft text-success-ink" }, stage: { Icon: ArrowRightLeft, tone: "bg-plum-soft text-plum-ink" },
  enquiry: { Icon: Inbox, tone: "bg-primary-soft text-primary-ink" },
  edit: { Icon: Pencil, tone: "bg-sunken text-ink-2" }, stock: { Icon: PackagePlus, tone: "bg-sunken text-ink-2" }, assigned: { Icon: Users, tone: "bg-sunken text-ink-2" },
};

/** Every interaction with a customer or lead, newest first. */
export function Timeline({ items, who }: { items: Activity[]; who: Record<string, string> }) {
  return (
    <ol className="relative flex flex-col">
      {items.map((a, i) => {
        const { Icon, tone } = ICONS[a.type] ?? { Icon: Sparkles, tone: "bg-sunken text-ink-2" };
        return (
          <li key={a.id} className="relative flex gap-3 pb-5 last:pb-0">
            {i < items.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-24px)] w-px bg-border" aria-hidden />}
            <span className={cn("z-[1] flex size-8 shrink-0 items-center justify-center rounded-full [&_svg]:size-4", tone)}><Icon /></span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-medium text-ink">{a.title}</p>
              {a.body && <p className="mt-0.5 whitespace-pre-line break-words text-sm text-ink-2">{a.body}</p>}
              <p className="mt-0.5 text-xs text-muted">{dateTime(a.at)} · {who[a.by] ?? "System"}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
