import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { initDb } from "./server/db";

// Node gives each IPv6/IPv4 connection attempt only 250 ms by default; on slow links (mobile hotspots) every outbound
// call (Supabase, ElevenLabs, Google, OpenStreetMap) then fails with ETIMEDOUT while curl works. 2 s fixes it.
setDefaultAutoSelectFamilyAttemptTimeout(2000);

// Load the Supabase snapshot before the first request (no-op when running on the demo JSON files).
await initDb();
