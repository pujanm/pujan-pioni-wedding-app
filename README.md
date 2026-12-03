# Pujan & Pioni Wedding Companion

A deployable, mobile-first wedding PWA for the February 4–5, 2027 celebration at BAPS Shri Swaminarayan Mandir, Sarangpur.

## Included

- Installable PWA with offline access to previously opened public pages
- Public schedule, sattvik dining menus, attire, travel, and hospitality details
- Live schedule refresh every 60 seconds
- Private family invitation links
- RSVP validation, duplicate-safe updates, and durable digital guest passes that reload from the invitation link
- Cloudflare Turnstile protection and server-side rate limiting
- Passwordless administrator login through Supabase Auth
- `/admin` overview with schedule, invitation, RSVP, and expected-guest totals
- Administrator controls for event times, menus, venues, attire, descriptions, invitations, and RSVP exports
- Invitation-specific party sizes from 1 to 30 guests
- Opt-in public blessings wall with an optional administrator Hide/Restore control
- Optional Google Sheets RSVP mirror
- Correct UTC calendar exports for India event times

The production application lives under `src/`.

## Architecture

| Layer | Recommended provider | Purpose |
|---|---|---|
| Web app and server routes | Vercel | Next.js hosting, HTTPS, server functions |
| PostgreSQL and authentication | Supabase | Events, invitations, RSVP records, administrator magic links |
| Bot protection | Cloudflare Turnstile | Protect RSVP submissions |
| Optional reporting mirror | Google Sheets API | Append each saved RSVP update to a sheet |

The browser never receives the Supabase server secret key. Database tables have row-level security enabled with no browser policies. Public writes pass through validated server routes.

## Local preview

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:3000`. The development server binds to loopback only.

To exercise RSVP writes locally, configure `.env.local` from `.env.example`. `ALLOW_INSECURE_LOCAL_WRITES=true` bypasses Turnstile and rate-limit secret checks only when `NODE_ENV` is not `production`. Never configure that value on a deployment.

## Supabase setup

1. Create a Supabase project.
2. Open **SQL Editor** and run the SQL files in `supabase/migrations/` in filename order.
3. Copy the project URL, publishable key, and server-only secret key into `.env.local`.
4. In **Authentication → URL Configuration**, set the site URL and add the `/admin` redirect URL.
5. In **Authentication → Users**, invite or create each administrator email.
6. Restart the app and run `npm run supabase:check`.

For a local setup, the key fields are:

```text
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SECRET_KEY=your-secret-key
ADMIN_EMAILS=you@example.com
NEXT_PUBLIC_APP_URL=http://localhost:3000
ALLOW_INSECURE_LOCAL_WRITES=true
```

Do not paste the secret key into chat or commit `.env.local`.

### Existing photo-wall schema

Fresh installations do not create photo tables or Storage buckets. If an earlier version of the schema was already applied, run `003_remove_photo_wall.sql`. The migration aborts instead of deleting anything when it finds photo records or stored objects. Back up or explicitly remove those objects before retrying.

## Administrator dashboard

Visit `/admin` and use an email listed in `ADMIN_EMAILS`.

The overview shows:

- Published event count
- Enabled and total invitation links
- RSVP response count
- Number of attending families
- Total expected guests
- Current event times and menus
- Latest RSVP responses
- Invitation party-size limits

Detailed tabs let an administrator:

- Change event start and end times in India Standard Time
- Update food menus, venues, attire, and descriptions
- Generate private family links and set maximum party sizes
- Replace and copy a lost invitation link; replacement immediately invalidates the old link without deleting its RSVP
- Disable a link if it is shared unexpectedly
- Permanently delete an invitation and its related RSVP after typing `DELETE`
- View RSVP phone numbers, selected events, blessings, and update times
- See per-event guest and family totals with expandable attending-family lists
- Search by guest name or phone and filter by response or event
- Export filtered RSVP data with a separate Yes/No column for every event
- Hide or restore opted-in public blessings when necessary

Published schedule and menu changes appear on open guest pages within one minute and immediately after a reload.

## Turnstile for production

1. Create a widget in [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/get-started/).
2. Add the production hostname.
3. Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`.
4. Set `RATE_LIMIT_SECRET` to a random value of at least 32 characters.
5. Do not set `ALLOW_INSECURE_LOCAL_WRITES=true` in production.

The app validates tokens using the required [server-side Siteverify flow](https://developers.cloudflare.com/turnstile/get-started/server-side-validation).

## Optional Google Sheets mirror

Supabase remains the source of truth. The optional integration appends every RSVP save or update to a Google Sheet as an audit log.

1. Create a Google Cloud project and enable the Google Sheets API.
2. Create a service account and download its JSON key.
3. Create a sheet with a tab named `RSVPs`.
4. Share only that sheet with the service account email as an editor.
5. Configure:

```text
GOOGLE_SHEET_ID=the-id-between-/d/-and-/edit
GOOGLE_SHEET_TAB=RSVPs
GOOGLE_SERVICE_ACCOUNT_EMAIL=service-account@project.iam.gserviceaccount.com
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

Values use the Sheets API `RAW` mode so guest text cannot become a spreadsheet formula. If Sheets is unavailable, the RSVP remains in Supabase and can be exported from `/admin`.

## Deploy to Vercel

1. Put the project in a private Git repository or install the Vercel CLI.
2. Import it into Vercel.
3. Add the production values from `.env.example` under **Project Settings → Environment Variables**.
4. Do not configure `ALLOW_INSECURE_LOCAL_WRITES` in Vercel.
5. Deploy, then update `NEXT_PUBLIC_APP_URL`, Supabase redirect URLs, and the Turnstile hostname to the final HTTPS origin.
6. Deploy again so the final origin is embedded consistently.
7. Verify an administrator menu update and a real invitation RSVP.

See Vercel's [Next.js hosting](https://vercel.com/docs/frameworks/full-stack/nextjs) and [environment-variable documentation](https://vercel.com/docs/environment-variables/framework-environment-variables).

## Other deployment options

- [Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) supports modern Next.js App Router applications and server routes.
- [Cloudflare Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/) can host Next.js through its current adapter after platform-specific testing.
- Railway, Render, Fly.io, or a small Node server can run `npm run build` and `npm start`. Put HTTPS in front of the app. The delivered local command intentionally binds to `127.0.0.1`.

## Environment variables

Values prefixed with `NEXT_PUBLIC_` are intentionally available to the browser. All other values must remain server-only.

Never commit:

- `SUPABASE_SECRET_KEY`
- `TURNSTILE_SECRET_KEY`
- `RATE_LIMIT_SECRET`
- `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`

## Validation

```bash
npm run check
npm run supabase:check
```

The first command runs ESLint, TypeScript, unit tests, and a production build. The second verifies the configured PostgreSQL tables without printing credentials.

## Before sharing invitations

- Replace the placeholder hospitality phone numbers in `src/lib/constants.ts`.
- Confirm the couple and family names.
- Verify every ceremony time, room, menu, dress code, map, and travel estimate.
- Configure a custom domain and test on iOS Safari and Android Chrome.
- Submit a real RSVP and confirm it appears in Supabase, `/admin`, and the optional Google Sheet.
- Confirm the PWA installs and the schedule remains available offline.

Provider documentation summarized above was rephrased for compliance with licensing restrictions.
