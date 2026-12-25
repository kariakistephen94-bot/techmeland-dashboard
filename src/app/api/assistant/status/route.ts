import { NextResponse } from "next/server";
import { isDemo } from "@/server/store";
import { voiceAgentReady, speechReady } from "@/server/elevenlabs";

export const dynamic = "force-dynamic";

/** Which ElevenLabs features are configured. Booleans only — never keys or ids. */
export function GET() {
  return NextResponse.json({ voiceAgent: voiceAgentReady(), speech: speechReady(), demo: isDemo() });
}
