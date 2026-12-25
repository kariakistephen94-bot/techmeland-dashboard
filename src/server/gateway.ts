import "server-only";

/**
 * Client for the Baileys WhatsApp gateway (./gateway, run separately). All calls are server-side: the gateway URL
 * and key never reach the browser, and the gateway itself only listens on loopback.
 * "Connected" here always means the gateway reports an open socket; we never assume it.
 */
export type NumberState = "none" | "starting" | "qr" | "connecting" | "open" | "logged_out" | "closed";
/** One linked WhatsApp number. `id` is the gateway session; `number` is known once a phone has scanned the code. */
export type LinkedNumber = { id: string; label: string; state: NumberState; connected: boolean; number?: string; name?: string };
export type GatewayStatus = { reachable: false; reason: "not_configured" | "unreachable" } | { reachable: true; numbers: LinkedNumber[] };

const cfg = () => ({ url: process.env.GATEWAY_URL, key: process.env.GATEWAY_API_KEY });
export const gatewayConfigured = () => Boolean(cfg().url && cfg().key);

async function call(path: string, init: RequestInit = {}) {
  const { url, key } = cfg();
  if (!url || !key) throw new GatewayError("The WhatsApp gateway isn't configured.", 503);
  let res: Response;
  try {
    res = await fetch(`${url}${path}`, { ...init, headers: { authorization: `Bearer ${key}`, "content-type": "application/json", ...init.headers }, signal: AbortSignal.timeout(20_000), cache: "no-store" });
  } catch {
    throw new GatewayError("Can't reach the WhatsApp gateway. Is it running?", 502);
  }
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok && res.status !== 404) throw new GatewayError(String(body.error ?? `Gateway returned ${res.status}`), res.status);
  return { status: res.status, body };
}

export class GatewayError extends Error { constructor(message: string, readonly status: number) { super(message); } }

const path = (id: string, action: string) => {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw new GatewayError("Unknown WhatsApp number.", 400);
  return `/sessions/${id}/${action}`;
};

/** Every number held by the gateway, in the order they were linked. */
export async function gatewayStatus(): Promise<GatewayStatus> {
  if (!gatewayConfigured()) return { reachable: false, reason: "not_configured" };
  try {
    const { body } = await call("/sessions");
    const rows = (body.sessions ?? []) as { id: string; label?: string; state: NumberState; connected: boolean; me?: { id?: string; name?: string | null } | null }[];
    return {
      reachable: true,
      numbers: rows.map((s) => ({ id: s.id, label: s.label ?? "", state: s.state, connected: s.connected === true, number: s.me?.id?.split(":")[0]?.split("@")[0], name: s.me?.name ?? undefined })),
    };
  } catch { return { reachable: false, reason: "unreachable" }; }
}
export const connectedNumbers = (s: GatewayStatus) => (s.reachable ? s.numbers.filter((n) => n.connected && n.number) : []);

export const startSession = (id: string) => call(path(id, "start"), { method: "POST" });
export const logoutSession = (id: string) => call(path(id, "logout"), { method: "POST" });
export const labelSession = (id: string, label: string) => call(path(id, "label"), { method: "PUT", body: JSON.stringify({ label }) });
export async function pairingQr(id: string): Promise<string | null> {
  const { status, body } = await call(path(id, "qr.json"));
  return status === 404 ? null : ((body.dataUrl as string | null) ?? null);
}
export async function sendText(id: string, to: string, text: string): Promise<{ id: string }> {
  const { status, body } = await call(path(id, "send"), { method: "POST", body: JSON.stringify({ to, text }) });
  if (status === 404 || !body.id) throw new GatewayError("That WhatsApp number is no longer linked.", 404);
  return { id: String(body.id) };
}
