# Techmeland

Business management and AI sales platform for a medical-equipment company: CRM, inventory, sales pipeline,
lead discovery, WhatsApp (Baileys) and email outbound, and an ElevenLabs voice assistant.

## Running it for real (this Mac)

Double-click **Start Techmeland**, **Stop Techmeland** or **Change Techmeland Password** in this folder, or run
`scripts/production.sh start | stop | build | password`. The app is at http://localhost:3110, on this computer only, with the WhatsApp
gateway on 3200. Both keep running until stopped or the Mac shuts down. Logs are in `.run/`. After changing code: `stop`, `build`, `start`.
Stop it before running `npm run dev` with the live settings: two servers on one database would overwrite each other and could send
campaign messages twice.

The live database starts with `supabase/catalogue.sql` (the 18 real products, without prices, stock or specs). Never load `seed_demo.sql` there.

### On a server

When `.run/server` holds an SSH login (e.g. `root@203.0.113.5`), Techmeland runs there in Docker (`deploy/`, files in `/opt/techmeland`) and
**nothing runs on this Mac**. The Start button then opens a private SSH connection, so the address is still http://localhost:3110; Stop only closes it.
The server exposes no Techmeland port to the internet. After changing code: `scripts/production.sh build`. After changing `.env.local`:
`scripts/server.sh settings`. With a public address, put it in `.run/app-url`, install `deploy/nginx.conf`, and add `<address>/api/email/callback` in Google Cloud;
Start then opens that address. Also `scripts/server.sh status | logs | stop | start`. Never run `npm run dev` with the live settings, or a second
gateway with the same `auth_state`: WhatsApp would unlink the numbers.

## Development

```bash
npm install
npm run dev        # http://localhost:3100
```

- `/overview`, `/sales`, `/customers`, `/leads`, `/products` and `/suppliers`, `/team` — on Supabase when configured, otherwise a fictional demo workspace (`data/`)
- `/lead-finder` — real facility search (OpenStreetMap, no key needed). Results are real listings; contact details are often missing and always unverified. With `GOOGLE_PLACES_API_KEY` set it also has a Google lookup: on screen only, because Google's terms forbid saving its results, and capped at 30 requests a day (`DAILY_LOOKUPS`)
- `npm run demo:reset` — regenerate the demo JSON files (undoes any edits you made in the UI)
- `/design-system` — every token and component, live
- `DESIGN.md` — colour rationale and rules · `ARCHITECTURE.md` — structure and phases

Status: **Phases 1–4 complete.** Data lives in **Supabase** when configured, otherwise in the demo JSON files. All seeded figures are fictional.

## Database (Supabase)

1. Create a Supabase project. In **SQL Editor → New query**, paste and run `supabase/migrations/0001_schema.sql`.
2. Optional, for the demo workspace: run `supabase/seed_demo.sql` (regenerate it from `data/` with `npm run db:seed-sql`).
3. In `.env.local` set `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (`sb_secret_…`, server-only) and `SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_…`, not used by the app yet) from Project Settings → API Keys, then restart `npm run dev`. The log says `[db] Supabase connected: N rows loaded`.
4. Signed in, `/api/health` shows which storage is in use, row counts and the last write error, if any.

Without those two variables the app runs on `data/*.json` exactly as before.
How it works: `src/server/store.ts` keeps its synchronous interface; `src/server/db.ts` holds a snapshot of every table
loaded at start-up, writes through to Supabase in order, reloads if Supabase refuses a write, and refreshes every 30 s
to pick up edits made in the dashboard. RLS is on with no policies, so the publishable key can read nothing.
It assumes one long-running server (`next start` on a VPS/container, like the WhatsApp gateway), not serverless.

### Product photos

Run `supabase/migrations/0003_product_photos.sql` once, after the website one below (it adds a column and updates the function the website reads).
Photos are uploaded on a product's page or on **Products → Edit many**, up to 8 each. They go in a public Supabase Storage bucket, `product-photos`, which the dashboard creates with the first upload.

### Connect the public website

Lets the website (hosted on Vercel) read public product details and add enquiries to Leads. It cannot read customers, leads, costs or stock.

1. In Supabase, **SQL Editor → New query**, paste all of `supabase/migrations/0002_website.sql` and press **Run**. It only adds things.
2. In the Terminal app, make a secret: `openssl rand -hex 32`. Keep it somewhere safe.
3. Make its hash: `printf %s 'PASTE-THE-SECRET' | shasum -a 256`. Copy the 64 characters before the dash.
4. In a new Supabase query, run this with the **hash**, never the secret:
   ```sql
   insert into private.website_secret (hash) values ('PASTE-THE-HASH')
   on conflict (id) do update set hash = excluded.hash;
   ```
5. In Vercel, add the **secret** as `WEBSITE_ENQUIRY_SECRET` (steps in the website's README).

To change the secret, repeat steps 2 to 5 and redeploy the website. To cut the website off at once: `delete from private.website_secret;`.
The rules for matching known contacts live in both that file and `src/modules/crm/website.ts`; change them together.

## Medi, the AI assistant

Floating mascot in the corner (above the tab bar on phones). One conversation, two views:

- **Voice**: talk to Medi. Uses an ElevenLabs Agent when configured; otherwise a demo voice (browser speech recognition + speech synthesis).
- **Read**: the same answers as text, with a chart and a plain-language "chart reading". **Listen** reads any answer aloud
  (ElevenLabs text-to-speech when configured, browser voice otherwise).

Answers are computed from the workspace in `src/modules/assistant/answers.ts`. They are badged "Demo data" only when running on the demo JSON files.

### Connecting ElevenLabs

1. Copy `.env.example` to `.env.local` and set `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID` and (for Listen) `ELEVENLABS_VOICE_ID`.
2. On the agent in the ElevenLabs dashboard, add a **client tool** named `show_chart` with one string parameter `topic`
   (one of `revenue, low_stock, hot_leads, whatsapp_campaigns, email_replies, follow_ups, pending_orders, conversions`).
   Medi calls it to put the matching chart on screen while it speaks.
3. Restart `npm run dev`. The key stays on the server: the browser only receives a short-lived signed URL
   (`POST /api/assistant/session`) or audio (`POST /api/assistant/speech`).

These routes need a signed-in session, like every other page and API.

## Phase 4: outbound (WhatsApp, Email, Campaigns)

- **Sign-in**: single owner login (`AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` in `.env.local`). Middleware protects every page and API except `/login` and `/api/webhooks/*` (shared-secret authenticated).
- **WhatsApp**: Baileys gateway in `gateway/` (separate process: `npm run gateway:install`, fill `gateway/.env`, `npm run gateway`). The app talks to it server-side only; QR codes are served to the signed-in owner at `/api/whatsapp/qr?id=`, never cached. Any number of WhatsApp numbers can be linked: each is one gateway session (`wa_…`), named in `gateway/auth_state/labels.json`. New messages and campaigns say which number sends; a campaign never switches to another one, and the daily cap covers all numbers together. For WhatsApp rows, `messages.subject` holds the linked number used.
- **Website enquiries**: `/api/webhooks/website` (secret `WEBSITE_ENQUIRY_SECRET`) turns quote requests and messages from the public website into leads. People already on file get a timeline entry instead, and their saved details are never changed. Each one adds a follow-up due that day.
- **Receipts**: `/api/webhooks/whatsapp/status` (idempotent, never moves a status backwards) and `/inbound` (STOP replies create opt-outs).
- **Campaigns**: audience preview, explicit confirmation of the exact recipient count, opt-out check per message, human-paced queue, daily cap, auto-pause on disconnect or repeated failures. Counters come from the message log. Seeded campaigns are flagged Demo.
- **Email**: Google OAuth (send-only), tokens AES-GCM encrypted. Up to 5 accounts (`MAX_EMAIL_ACCOUNTS`); each campaign names the one it sends from and never switches. **Send test** emails the account itself. Replies, including STOP, arrive in Gmail and are not read by the app.
- Not verified: a real phone pairing and live WhatsApp send.
