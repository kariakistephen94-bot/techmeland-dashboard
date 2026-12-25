import "server-only";

/** ElevenLabs is called only from the server. The API key never reaches the browser. */
const API = "https://api.elevenlabs.io/v1";

export const elevenlabsConfig = () => ({
  apiKey: process.env.ELEVENLABS_API_KEY ?? "",
  agentId: process.env.ELEVENLABS_AGENT_ID ?? "",
  voiceId: process.env.ELEVENLABS_VOICE_ID ?? "",
});

export const voiceAgentReady = () => { const c = elevenlabsConfig(); return Boolean(c.apiKey && c.agentId); };
export const speechReady = () => { const c = elevenlabsConfig(); return Boolean(c.apiKey && c.voiceId); };

/** Short-lived, single-use URL the browser uses to open a conversation with the agent. */
export async function signedConversationUrl(): Promise<string> {
  const { apiKey, agentId } = elevenlabsConfig();
  const res = await fetch(`${API}/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agentId)}`, {
    headers: { "xi-api-key": apiKey }, cache: "no-store",
  });
  if (!res.ok) throw new Error(`ElevenLabs signed URL failed (${res.status})`);
  const body = (await res.json()) as { signed_url?: string };
  if (!body.signed_url) throw new Error("ElevenLabs returned no signed URL");
  return body.signed_url;
}

/** Text-to-speech for "Listen" on a written answer. Returns an MP3 stream. */
export async function synthesize(text: string): Promise<Response> {
  const { apiKey, voiceId } = elevenlabsConfig();
  return fetch(`${API}/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": apiKey, "content-type": "application/json", accept: "audio/mpeg" },
    body: JSON.stringify({ text, model_id: "eleven_flash_v2_5" }),
    cache: "no-store",
  });
}
