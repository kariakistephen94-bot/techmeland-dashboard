import {
  LayoutDashboard, BadgeDollarSign, Building2, UserRoundSearch, Package, Radar, Megaphone,
  Truck, Users,
} from "lucide-react";
import type { ComponentType } from "react";
import { WhatsAppIcon, EmailIcon } from "@/components/brand/channel-icons";

export type NavItem = { href: string; label: string; icon: ComponentType<{ className?: string }>; phase: number; blurb: string; keywords?: string };
export type NavSection = { label: string; items: NavItem[] };

/** Finished pages only. Analytics, Reports, Integrations and Settings get an entry when they are built. */
export const NAV: NavSection[] = [
  { label: "Workspace", items: [
    { href: "/overview", label: "Overview", icon: LayoutDashboard, phase: 2, blurb: "Revenue, orders, pipeline and outbound performance at a glance." },
    { href: "/sales", label: "Sales", icon: BadgeDollarSign, phase: 2, blurb: "Pipeline board, orders, quotations, invoices and payments.", keywords: "pipeline orders quotations invoices" },
    { href: "/customers", label: "Customers", icon: Building2, phase: 2, blurb: "Hospitals, clinics and labs you sell to, with their full timeline.", keywords: "crm accounts" },
    { href: "/leads", label: "Leads", icon: UserRoundSearch, phase: 2, blurb: "Qualify prospects and convert them into customers without losing history." },
    { href: "/products", label: "Products & Inventory", icon: Package, phase: 2, blurb: "Medical equipment catalogue, stock levels, suppliers and adjustments.", keywords: "equipment stock sku" },
    { href: "/suppliers", label: "Suppliers", icon: Truck, phase: 2, blurb: "Who you buy equipment from, with contacts and lead times." },
  ]},
  { label: "Outbound", items: [
    { href: "/lead-finder", label: "Lead Finder", icon: Radar, phase: 3, blurb: "Discover healthcare facilities from permitted data providers.", keywords: "scraping discovery" },
    { href: "/campaigns", label: "Campaigns", icon: Megaphone, phase: 4, blurb: "WhatsApp and email campaigns in one place, compared side by side." },
    { href: "/whatsapp", label: "WhatsApp", icon: WhatsAppIcon, phase: 4, blurb: "Baileys connection, inbox and outbound sending with opt-out protection.", keywords: "inbox baileys" },
    { href: "/email", label: "Email", icon: EmailIcon, phase: 4, blurb: "Connected mailboxes, sequences, replies and deliverability." },
  ]},
  { label: "Administration", items: [
    { href: "/team", label: "Team", icon: Users, phase: 1, blurb: "The people customers, leads and deals can be assigned to." },
  ]},
];

export const ALL_NAV = NAV.flatMap((s) => s.items);
export const findNav = (href: string) => ALL_NAV.find((i) => href === i.href || href.startsWith(i.href + "/"));

/** Four primary tabs for the phone bottom bar; everything else lives behind "More". */
export const MOBILE_TABS = ["/overview", "/sales", "/customers", "/whatsapp"];
