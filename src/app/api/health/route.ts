import { NextResponse } from "next/server";
import { dbHealth } from "@/server/db";
import { voiceAgentReady, speechReady } from "@/server/elevenlabs";

export const dynamic = "force-dynamic";

/** Which storage and services are in use. Signed-in only (middleware). Booleans and counts, never keys. */
export function GET() {
  return NextResponse.json({
    db: dbHealth(),
    elevenlabs: { voiceAgent: voiceAgentReady(), speech: speechReady() },
    email: { configured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.TOKEN_ENCRYPTION_KEY) },
    whatsappGateway: { configured: Boolean(process.env.GATEWAY_URL && process.env.GATEWAY_API_KEY) },
  });
}
