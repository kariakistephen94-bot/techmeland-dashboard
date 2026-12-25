/** Topic list, suggestions and the question matcher for the assistant. Answers are computed from the workspace in ./answers.ts. */

export type ChartSpec =
  | { kind: "area"; unit: "naira-m" | "count"; points: { label: string; value: number }[] }
  | { kind: "bars"; unit: "percent" | "count" | "naira-m"; items: { label: string; value: number; max?: number; tone?: "primary" | "warning" | "danger" | "plum" }[] }
  | { kind: "list"; rows: { primary: string; secondary: string; value: string; tone?: "success" | "warning" | "danger" | "plum" | "neutral"; badge?: string }[] };

export type Answer = {
  topic: Topic;
  /** What the assistant says, short enough to speak aloud. */
  text: string;
  title?: string;
  chart?: ChartSpec;
  /** A plain-language reading of the chart: for screen readers and for the voice to read out. */
  reading?: string;
  /** True only when the figures come from the fictional JSON files. */
  demo: boolean;
};

export type Topic = "revenue" | "low_stock" | "hot_leads" | "whatsapp_campaigns" | "email_replies" | "follow_ups" | "pending_orders" | "conversions" | "help";

export const SUGGESTIONS: { label: string; topic: Topic }[] = [
  { label: "How much revenue did we make this month?", topic: "revenue" },
  { label: "Which products are running low?", topic: "low_stock" },
  { label: "Who are our hottest leads?", topic: "hot_leads" },
  { label: "Which WhatsApp campaign performed best?", topic: "whatsapp_campaigns" },
  { label: "Which customers need a follow-up?", topic: "follow_ups" },
  { label: "How many orders are pending?", topic: "pending_orders" },
];

const MATCHERS: [Topic, RegExp][] = [
  ["low_stock", /stock|running low|inventory|\blow\b/i],
  ["revenue", /revenue|sales|made|earn|money|income/i],
  ["hot_leads", /hot|lead/i],
  ["conversions", /conver|won|most customers/i],
  ["whatsapp_campaigns", /whatsapp|campaign/i],
  ["email_replies", /email|repl/i],
  ["follow_ups", /follow|quiet|need/i],
  ["pending_orders", /order|pending/i],
];

const TOPICS: readonly string[] = ["help", ...MATCHERS.map(([t]) => t)];
export const isTopic = (t: unknown): t is Topic => typeof t === "string" && TOPICS.includes(t);

export const HELP = "I can answer questions about revenue, stock, leads, campaigns, follow-ups and orders. Try one of the suggestions.";

export function matchTopic(question: string): Topic {
  return MATCHERS.find(([, re]) => re.test(question))?.[0] ?? "help";
}
