import { NextResponse } from "next/server";
import { voiceAgentReady, signedConversationUrl } from "@/server/elevenlabs";

export const dynamic = "force-dynamic";

// TODO(Phase 2): require an authenticated workspace member before issuing a session.
export async function POST() {
  if (!voiceAgentReady()) {
    return NextResponse.json({ error: "ElevenLabs voice agent is not configured. Set ELEVENLABS_API_KEY and ELEVENLABS_AGENT_ID." }, { status: 503 });
  }
  try {
    return NextResponse.json({ signedUrl: await signedConversationUrl() });
  } catch (e) {
    console.error("[assistant/session]", e);
    return NextResponse.json({ error: "Could not start a voice session. Try again in a moment." }, { status: 502 });
  }
}
