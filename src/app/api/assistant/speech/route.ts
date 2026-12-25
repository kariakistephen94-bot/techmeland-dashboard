import { NextResponse } from "next/server";
import { speechReady, synthesize } from "@/server/elevenlabs";

export const dynamic = "force-dynamic";
const MAX = 600; // characters: answers are short; this caps cost per request

// TODO(Phase 2): require an authenticated workspace member and rate-limit per user.
export async function POST(req: Request) {
  if (!speechReady()) return NextResponse.json({ error: "Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID to enable ElevenLabs speech." }, { status: 503 });
  const body = (await req.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, MAX) : "";
  if (!text) return NextResponse.json({ error: "Nothing to read." }, { status: 400 });
  const res = await synthesize(text);
  if (!res.ok || !res.body) {
    console.error("[assistant/speech]", res.status);
    return NextResponse.json({ error: "Speech failed. Try again." }, { status: 502 });
  }
  return new Response(res.body, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
}
