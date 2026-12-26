/** Row types for the demo JSON workspace (data/*.json). Mirrors what the Supabase schema will hold later. */
export type ID = string;

export type TeamMember = { id: ID; name: string; role: string; email: string };
export type Supplier = { id: ID; name: string; country: string; contactName: string; email: string; phone: string; leadTimeDays: number };

export type Product = {
  id: ID; slug: string; name: string; sku: string; category: string; brand: string; manufacturer: string; model: string;
  summary: string; description: string; specs: { label: string; value: string }[]; uses: string[];
  price: number; cost: number; stock: number; minStock: number; supplierId: ID | null; warrantyMonths: number;
  status: "active" | "discontinued"; /** The main photo; `photos` holds the others. */ image: string; photos?: string[]; createdAt: string;
};

export type CustomerStatus = "active" | "at_risk" | "inactive";
export type Customer = {
  id: ID; name: string; type: string; contactName: string; contactRole: string; email: string; phone: string;
  city: string; state: string; country: string; status: CustomerStatus; ownerId: ID; tags: string[]; createdAt: string; fromLeadId?: ID;
};

export type LeadStatus = "new" | "contacted" | "qualified" | "unqualified" | "converted";
export type Lead = {
  id: ID; company: string; type: string; contactName: string; contactRole: string; email: string; phone: string; website: string;
  city: string; state: string; country: string; source: string; status: LeadStatus; score: number; productInterest: string;
  ownerId: ID; verified: boolean; createdAt: string; lastContactAt: string | null; convertedCustomerId?: ID;
  /** Set when imported from Lead Finder: which provider found it, and where to check it. */
  provider?: string; sourceUrl?: string;
};

export const STAGES = ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"] as const;
export type Stage = (typeof STAGES)[number];
export type Opportunity = {
  id: ID; title: string; customerId: ID | null; leadId: ID | null; company: string; contactName: string; value: number;
  stage: Stage; ownerId: ID; source: string; createdAt: string; expectedClose: string; lastActivityAt: string;
};

export type LineItem = { productId: ID; name: string; sku: string; qty: number; unitPrice: number };
export type OrderStatus = "processing" | "shipped" | "delivered" | "cancelled";
export type PaymentStatus = "paid" | "partial" | "pending" | "overdue" | "void";
export type Order = {
  id: ID; number: string; customerId: ID; ownerId: ID; items: LineItem[]; subtotal: number; discount: number; total: number;
  status: OrderStatus; createdAt: string;
  invoice: { number: string; issuedAt: string; dueDate: string; status: PaymentStatus; amountPaid: number };
};

export type QuotationStatus = "draft" | "sent" | "accepted" | "declined" | "expired";
export type Quotation = {
  id: ID; number: string; customerId: ID; opportunityId: ID | null; ownerId: ID; items: LineItem[]; discountPct: number;
  subtotal: number; total: number; status: QuotationStatus; validUntil: string; createdAt: string; notes: string;
};

export type InventoryTxn = { id: ID; productId: ID; type: "receipt" | "sale" | "adjustment" | "return"; qty: number; reason: string; at: string; by: ID; ref?: ID };
export type EntityType = "customer" | "lead" | "opportunity" | "order" | "product";
export type Activity = { id: ID; type: string; entityType: EntityType; entityId: ID; title: string; body?: string; at: string; by: ID; ref?: ID };
export type Task = { id: ID; title: string; entityType: EntityType; entityId: ID; dueAt: string; ownerId: ID; done: boolean; createdAt: string };
export type MessageStatus = "queued" | "sent" | "delivered" | "read" | "failed";
export type Message = {
  id: ID; channel: "whatsapp" | "email"; direction: "out" | "in"; contactType: "customer" | "lead" | "unknown"; contactId: ID | null;
  /** Email: the subject. WhatsApp has no subjects, so it holds the linked number the message went out from or arrived on. */
  address: string; subject?: string; text: string; status: MessageStatus; providerId?: string; campaignId?: ID;
  createdAt: string; updatedAt: string; error?: string; by: ID;
};
export type OptOut = { id: ID; channel: "whatsapp" | "email"; address: string; reason: string; at: string };
export type StatusEvent = { id: ID; at: string };
export type Template = { id: ID; name: string; channel: "whatsapp" | "email"; subject?: string; body: string; createdAt: string };
export type EmailAccount = { id: ID; provider: "google"; address: string; tokenCipher: string; connectedAt: string };

export type Campaign = {
  id: ID; name: string; channel: "whatsapp" | "email"; status: "draft" | "active" | "paused" | "completed" | "cancelled"; segment: string;
  recipients: number; sent: number; delivered: number; read: number | null; opened: number | null; clicked: number | null;
  replies: number; positive: number; failed: number; bounced: number | null; startedAt: string;
  /** True for the fictional sample campaigns. Real campaigns derive their numbers from the message log. */
  demo?: boolean;
  /** Real campaigns only. */
  body?: string; subject?: string; /** `from` is the linked WhatsApp number or connected email address that sends it. */
  audience?: { kind: "customers" | "leads"; statuses: string[]; country: string; from?: string }; createdAt?: string; createdBy?: ID;
  state?: "draft" | "sending" | "paused" | "completed" | "cancelled";
  pauseReason?: string;
};

export type FoundFacility = {
  externalId: string; name: string; type: string; phone: string; email: string; website: string; address: string;
  city: string; state: string; country: string; lat: number; lon: number; sourceUrl: string;
};
export type DupeMatch = { kind: "lead" | "customer"; id: string; name: string; reason: string };
export type ScoreBreakdown = { label: string; points: number }[];
export type SearchResult = FoundFacility & { score: number; breakdown: ScoreBreakdown; duplicate: DupeMatch | null; importedLeadId?: ID };
export type SearchJob = {
  id: ID; providerId: string; place: string; types: string[]; status: "done" | "failed"; error?: string;
  createdAt: string; durationMs: number; resolvedPlace?: string; results: SearchResult[];
};

export type Collections = {
  team: TeamMember; suppliers: Supplier; products: Product; customers: Customer; leads: Lead; opportunities: Opportunity;
  orders: Order; searches: SearchJob; messages: Message; optouts: OptOut; statusevents: StatusEvent; templates: Template; emailaccounts: EmailAccount; quotations: Quotation; inventory: InventoryTxn; tasks: Task; activities: Activity; campaigns: Campaign;
};
