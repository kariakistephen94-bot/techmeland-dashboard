import Link from "next/link";
import { Wallet, CalendarRange, ShoppingCart, Clock3, Building2, UserRoundSearch, Package, PackageMinus, Sparkles, FileText, ArrowRight } from "lucide-react";
import { WhatsAppIcon, EmailIcon } from "@/components/brand/channel-icons";
import { PageHeader, Card, CardHeader, CardBody, Stat, Callout, buttonVariants } from "@/components/ui";
import { RevenueChart } from "@/components/overview/revenue-chart";
import { overview } from "@/modules/overview/queries";
import { nairaShort, num } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

const tone = { danger: "bg-danger", warning: "bg-warning", success: "bg-success", plum: "bg-plum" };

function Metric({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs text-muted">{label}</dt><dd className="num mt-0.5 text-lg font-semibold text-ink">{value}</dd></div>;
}

export default function OverviewPage() {
  const d = overview();
  const k = d.kpis;
  const wa = d.channels.whatsapp, em = d.channels.email;
  const maxCat = Math.max(...d.categories.map((c) => c.value), 1);

  return (
    <>
      <PageHeader title="Overview" description="Revenue, pipeline, inventory and outbound performance across Techmeland."
        actions={<Link href="/sales?tab=quotations" className={buttonVariants({ variant: "primary" })}><FileText />New quotation</Link>} />

      {d.demo && <div className="mb-5"><Callout tone="info" title="Demo workspace">Every figure here comes from the fictional sample workspace (customers, orders, stock and campaigns are invented). Replace it with your own records before relying on these numbers.</Callout></div>}

      <section aria-label="Key metrics" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Revenue (12 months)" value={nairaShort(k.totalRevenue)} icon={<Wallet />} note="Orders excl. cancelled" />
        <Stat label="Revenue this month" value={nairaShort(k.thisMonth)} icon={<CalendarRange />} note={`Month in progress · last month ${nairaShort(k.lastMonth)}`} />
        <Stat label="Total orders" value={num(k.totalOrders)} icon={<ShoppingCart />} />
        <Stat label="Outstanding payments" value={nairaShort(k.outstanding)} icon={<Clock3 />} note={`${k.unpaidCount} unpaid invoices`} />
        <Stat label="Customers" value={num(k.customers)} icon={<Building2 />} />
        <Stat label="Active leads" value={num(k.activeLeads)} icon={<UserRoundSearch />} />
        <Stat label="Units in stock" value={num(k.unitsInStock)} icon={<Package />} />
        <Stat label="Low-stock products" value={String(k.lowStock)} icon={<PackageMinus />} note={k.lowStock ? "Below minimum" : "All healthy"} />
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Revenue over time" description="Order value by month. The dashed line is the month in progress (*)." />
          <RevenueChart data={d.months} />
        </Card>
        <Card>
          <CardHeader title="Sales by category" description="Last 12 months" />
          <CardBody>
            <ul className="flex flex-col gap-3">
              {d.categories.map((c) => (
                <li key={c.name}>
                  <div className="mb-1 flex items-baseline justify-between gap-2 text-sm"><span className="truncate text-ink-2">{c.name.replace(" Equipment", "")}</span><span className="num shrink-0 font-medium text-ink">{nairaShort(c.value)}</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full bg-series-1" style={{ width: `${(c.value / maxCat) * 100}%` }} /></div>
                </li>))}
            </ul>
          </CardBody>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title={<span className="flex items-center gap-2"><WhatsAppIcon brand className="size-[18px]" />WhatsApp</span>} description={d.demo ? "Sample campaign totals" : "Totals across your campaigns"} />
          <CardBody><dl className="grid grid-cols-3 gap-x-4 gap-y-4"><Metric label="Sent" value={num(wa.sent)} /><Metric label="Delivered" value={num(wa.delivered)} /><Metric label="Read" value={num(wa.read)} /><Metric label="Replies" value={num(wa.replies)} />{d.demo && <Metric label="Positive" value={num(wa.positive)} />}<Metric label="Failed" value={num(wa.failed)} /></dl>
            <p className="mt-4 text-xs text-muted">Delivered and Read only count once WhatsApp confirms them.</p></CardBody>
        </Card>
        <Card>
          <CardHeader title={<span className="flex items-center gap-2"><EmailIcon brand className="size-[18px]" />Email</span>} description={d.demo ? "Sample campaign totals" : "Totals across your campaigns"} />
          <CardBody><dl className="grid grid-cols-3 gap-x-4 gap-y-4"><Metric label="Sent" value={num(em.sent)} />{d.demo ? <><Metric label="Delivered" value={num(em.delivered)} /><Metric label="Opened*" value={num(em.opened)} /><Metric label="Clicked" value={num(em.clicked)} /><Metric label="Replies" value={num(em.replies)} /><Metric label="Bounced" value={num(em.bounced)} /></> : <Metric label="Failed" value={num(em.failed)} />}</dl>
            <p className="mt-4 text-xs text-muted">{d.demo ? "*Opens are estimated: privacy features in mail apps hide or fake them." : "Replies, opens and bounces aren't tracked for email. Check your Gmail inbox for replies."}</p></CardBody>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Recent activity" description="Orders, notes, stage changes and stock moves" />
          <CardBody>
            <ol className="flex flex-col gap-4">
              {d.activity.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0"><Link href={a.href} className="font-medium text-ink hover:underline">{a.title}</Link><p className="truncate text-xs text-muted">{a.entity} · {a.who}</p></div>
                  <time dateTime={a.at} className="shrink-0 text-xs text-muted">{new Date(a.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" })}</time>
                </li>))}
            </ol>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={<span className="flex items-center gap-2"><Sparkles className="size-4 text-plum" />What needs attention</span>} description="Worked out from your data" />
          <CardBody className="flex flex-col gap-3">
            {d.insights.length === 0 && <p className="text-sm text-muted">Nothing needs attention right now.</p>}
            {d.insights.map((i) => (
              <Link key={i.title} href={i.href} className="group flex items-start gap-3 rounded-md border border-border p-3 hover:bg-subtle">
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", tone[i.tone])} aria-hidden />
                <div className="min-w-0 flex-1"><p className="text-sm font-medium text-ink">{i.title}</p><p className="text-xs text-muted">{i.body}</p></div>
                <ArrowRight className="mt-1 size-4 shrink-0 text-faint group-hover:text-ink" />
              </Link>))}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
