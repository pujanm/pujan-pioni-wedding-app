# Pujan & Pioni Wedding Companion Architecture

## Executive summary

The Wedding Companion is a mobile-first, installable Next.js application for a multi-day wedding celebration. It serves public schedule and travel information, unlocks personalized RSVP features through private invitation links, stores operational data in Supabase PostgreSQL, and provides an authenticated administrator dashboard.

The application intentionally avoids a traditional always-on application server. Next.js Route Handlers run as Vercel server functions, while Supabase provides PostgreSQL and administrator authentication.

## System context

```mermaid
flowchart LR
    Guest[Guest browser / PWA]
    Admin[Administrator browser]
    GitHub[Private GitHub repository]
    Vercel[Vercel\nNext.js + server functions]
    SupabaseAuth[Supabase Auth\nMagic-link sessions]
    Postgres[(Supabase PostgreSQL)]
    GoogleSheets[Google Sheets\nOptional RSVP mirror]

    GitHub -->|main branch deployment| Vercel
    Guest -->|HTTPS| Vercel
    Admin -->|HTTPS| Vercel
    Admin <-->|passwordless authentication| SupabaseAuth
    Vercel -->|server-only secret key| Postgres
    Vercel -.->|optional service-account API| GoogleSheets
```

## Technology stack

| Area | Technology | Purpose |
|---|---|---|
| Web framework | Next.js 16 App Router | SSR, client UI, Route Handlers, metadata and PWA routes |
| UI runtime | React 19 + TypeScript | Interactive guest and administrator experiences |
| Styling | Plain layered CSS | Responsive editorial design without a runtime CSS dependency |
| Validation | Zod 4 | Request-boundary and administrator input validation |
| Database | Supabase PostgreSQL | Events, invitations, RSVPs, blessings and rate-limit counters |
| Authentication | Supabase Auth | Passwordless administrator sessions |
| Hosting | Vercel | HTTPS, CDN, builds and server functions |
| Source control | Private GitHub repository | Deployment source and history |
| Optional reporting | Google Sheets API | Append-only RSVP audit mirror |
| Tests | Vitest, TypeScript and ESLint | Unit, type and static verification |

## Runtime architecture

```mermaid
flowchart TB
    subgraph Browser
        WC[WeddingCompanion client component]
        AD[AdminDashboard client component]
        ASB[AuthSessionBridge]
        SW[Service worker]
    end

    subgraph NextJS[Next.js on Vercel]
        Home[Server-rendered home page]
        PublicAPI[Public APIs\n/events /invite /rsvp /blessings]
        AdminAPI[Admin APIs\n/events /invitations /rsvps /blessings]
        Security[Validation, invitation verification,\nadmin authorization and rate limiting]
    end

    subgraph Supabase
        Auth[Auth API]
        DB[(PostgreSQL)]
    end

    Home -->|initial event snapshot| WC
    WC --> PublicAPI
    AD -->|Bearer access token| AdminAPI
    ASB <--> Auth
    AD <--> Auth
    PublicAPI --> Security
    AdminAPI --> Security
    Security --> DB
    SW -->|caches public same-origin GETs| Browser
```

## Guest experience

### Public content

The following content is intentionally anonymous:

- Wedding names and date
- Schedule, venues, attire and dining menus
- Sarangpur Mandir significance, authorized attraction images, darshan and aarti timings
- Travel and hospitality information
- Administrator-approved or automatically published opt-in blessings
- PWA manifest, icons and offline page

The home page is dynamically server-rendered. It reads events from PostgreSQL through a server-only Supabase client. If the database is temporarily unavailable, `FALLBACK_EVENTS` keeps the essential schedule visible.

### Private invitation access

Each invitation contains a 256-bit random bearer token:

```text
https://wedding-domain.example/?invite=<random-token>
```

The raw token is displayed to an administrator only when created or replaced. PostgreSQL stores its SHA-256 hash, never the raw token.

After the browser validates the token:

1. The token is stored in `sessionStorage` for the current tab.
2. The token is removed from the visible URL.
3. The personalized family name and party-size limit are loaded, and `last_opened_at` is recorded.
4. Any existing RSVP is loaded and its durable guest pass is restored.

Replacing a link updates the stored hash and invalidates the previous link without deleting the RSVP.

### RSVP lifecycle

```mermaid
sequenceDiagram
    participant G as Guest browser
    participant N as Next.js API
    participant S as Security layer
    participant D as PostgreSQL
    participant GS as Google Sheets (optional)

    G->>N: GET /api/invite?token=...
    N->>S: SHA-256 token lookup
    S->>D: Find enabled invitation by token_hash
    D-->>G: Family name + maximum party size

    G->>N: GET /api/rsvp (x-invite-token)
    N->>D: Find RSVP by invitation_id
    D-->>G: Saved response / guest pass or null

    G->>N: POST /api/rsvp (validated JSON)
    N->>S: Validate invitation + two rate limits
    S->>D: Verify event IDs
    N->>D: Upsert one RSVP per invitation
    D-->>N: Confirmation ID + saved timestamp
    N-->>GS: Append audit row if configured
    N-->>G: Durable guest-pass data
```

### RSVP data rules

- The invited family name is server-derived from the invitation and is read-only for guests.
- One invitation has at most one current RSVP.
- Resubmission updates that RSVP.
- Attending guests provide a phone number.
- Declining guests do not need to provide a phone number.
- A declined response stores party size `0` and no event IDs.
- An attending party contributes its full party size to every selected event.
- Guest passes are reconstructed from PostgreSQL after reload.

## Blessings wall

Blessings use the existing RSVP message field plus explicit publication metadata.

A guest can opt in to publishing:

- Their submitted family name
- Their blessing text

The public API never returns phone number, attendance status, party size, event selections or invitation details.

Opted-in messages publish automatically. Administrators can hide or restore individual messages when necessary. React renders all blessing text as plain text, not HTML.

The public wall is paginated:

- 12 newest blessings initially
- 12 more per request
- Maximum 24 records accepted by one API request
- Two-column desktop grid
- Horizontal scroll-snap carousel on mobile

## Administrator architecture

### Authentication and authorization

```mermaid
sequenceDiagram
    participant A as Administrator browser
    participant SA as Supabase Auth
    participant B as AuthSessionBridge
    participant API as Admin Route Handler
    participant DB as PostgreSQL

    A->>SA: Request magic link
    SA-->>A: Email link
    A->>B: Return with code or token fragment
    B->>SA: Exchange code / restore session
    B-->>A: Redirect to /admin
    A->>API: Request with Bearer access token
    API->>SA: getUser(access token)
    SA-->>API: Verified email
    API->>API: Compare lowercase email to ADMIN_EMAILS
    API->>DB: Authorized operation through server secret
    DB-->>A: Result
```

Two independent checks protect administrator APIs:

1. Supabase must validate the access token.
2. The verified email must appear in the server-side `ADMIN_EMAILS` allowlist.

A Supabase account that is not allowlisted cannot access administrator data.

### Administrator capabilities

- Combined operational overview
- Dynamic schedule and menu editing
- Private invitation creation
- Link replacement and immediate invalidation
- Invitation enable/disable controls
- Permanent invitation deletion with typed confirmation
- Cascading deletion of the related RSVP
- RSVP search and filters
- Per-event family and headcount reports
- CSV export with one Yes/No column per event
- Public-blessing Hide/Restore control

## API inventory

### Public APIs

| Route | Method | Access | Purpose |
|---|---|---|---|
| `/api/events` | GET | Public | Current schedule and menus |
| `/api/invite` | GET | Invitation token | Validate personalized invitation |
| `/api/rsvp` | GET | Invitation token | Restore saved RSVP and guest pass |
| `/api/rsvp` | POST | Invitation token + rate limits | Create or update RSVP |
| `/api/blessings` | GET | Public | Paginated opted-in blessings |

### Administrator APIs

All administrator APIs require a Supabase Bearer token and an allowlisted email.

| Route | Methods | Purpose |
|---|---|---|
| `/api/admin/events` | GET, POST, PATCH | Schedule and menu management |
| `/api/admin/invitations` | GET, POST, PATCH, DELETE | Invitation lifecycle |
| `/api/admin/rsvps` | GET | Operational RSVP reporting |
| `/api/admin/blessings` | GET, PATCH | Hide or restore public blessings |

## PostgreSQL model

```mermaid
erDiagram
    EVENTS {
        uuid id PK
        text slug UK
        text title
        timestamptz starts_at
        timestamptz ends_at
        text venue
        text dress_code
        text food
        text description
        int sort_order
        timestamptz updated_at
    }

    INVITATIONS {
        uuid id PK
        text token_hash UK
        text guest_name
        int max_party_size
        boolean enabled
        timestamptz last_opened_at
        timestamptz last_used_at
    }

    RSVPS {
        uuid id PK
        uuid invitation_id FK,UK
        text guest_name
        text phone
        text status
        int guest_count
        uuid_array event_ids
        text notes
        boolean blessing_public_opt_in
        text blessing_status
        timestamptz updated_at
    }

    RATE_LIMITS {
        text key PK
        timestamptz window_start PK
        int request_count
    }

    INVITATIONS ||--o| RSVPS : "one current response"
```

### Database access policy

- Row-level security is enabled on application tables.
- No browser-facing table policies are created.
- Browser clients cannot read or write RSVP data directly.
- Route Handlers use a server-only Supabase secret.
- Administrator identity is verified before every privileged operation.
- Caller-supplied resource IDs are looked up before mutation.

## Abuse and security controls

### RSVP write protection

Every RSVP write requires a valid enabled invitation token and passes two independent database-backed limits:

- 8 attempts per client IP and invitation per hour
- 20 attempts per invitation across all client IPs per hour

Client addresses are HMAC-hashed with `RATE_LIMIT_SECRET`; raw IP addresses are not stored in the rate-limit table.

### Additional controls

- Zod validation at API trust boundaries
- Parameterized Supabase queries
- Hashed invitation tokens
- Short, validated party-size range
- Validated event UUIDs
- Plain-text blessing rendering
- Spreadsheet formula prevention through Google Sheets `RAW` mode and CSV escaping
- Content Security Policy and browser hardening headers
- Server-only secrets excluded from Git
- Production writes fail closed when `RATE_LIMIT_SECRET` is missing

### Residual risk

The invitation token is a bearer credential. Anyone who receives a valid link can update that invitation's RSVP within the rate limits. Administrators can respond by replacing or disabling the invitation link.

## PWA and offline behavior

```mermaid
flowchart LR
    Browser -->|register in production| SW[Service worker]
    SW -->|network-first| PublicPage[Public pages]
    SW -->|cache fallback| Cache[(Browser cache)]
    SW -.->|never cached| API[/api/*]
    SW -.->|never cached| Admin[/admin]
```

The service worker:

- Registers only in production
- Precaches the homepage, offline page, manifest and icons
- Uses network-first navigation with cached fallback
- Excludes all `/api/*` and `/admin` traffic from caching
- Never caches RSVP, invitation or administrator data

## Deployment topology

```mermaid
flowchart LR
    Dev[Developer workstation]
    Repo[Private GitHub repository]
    Build[Vercel build]
    Prod[Production deployment\nHTTPS + CDN + functions]
    DB[(Supabase project)]

    Dev -->|git push| Repo
    Repo -->|automatic build trigger| Build
    Build --> Prod
    Prod --> DB
```

### Required production variables

| Variable | Browser-visible | Purpose |
|---|---:|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project endpoint |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Browser authentication client |
| `SUPABASE_SECRET_KEY` | No | Server-side database access |
| `ADMIN_EMAILS` | No | Comma-separated administrator allowlist |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical public origin and metadata |
| `RATE_LIMIT_SECRET` | No | HMAC key for rate-limit identifiers |
| Google service-account variables | No | Optional Sheets mirror |

`ALLOW_INSECURE_LOCAL_WRITES` is a local-only development escape hatch and must never be configured in production.

## Source map

| Concern | Primary files |
|---|---|
| Guest UI | `src/components/WeddingCompanion.tsx` |
| Mandir visitor guide | `src/components/MandirGuide.tsx`, `src/lib/sarangpur.ts`, `public/images/mandir/` |
| Admin UI | `src/components/AdminDashboard.tsx` |
| Auth callback handling | `src/components/AuthSessionBridge.tsx` |
| Public APIs | `src/app/api/events`, `invite`, `rsvp`, `blessings` |
| Admin APIs | `src/app/api/admin/*` |
| Security controls | `src/lib/security.ts`, `src/lib/validation.ts` |
| Supabase clients | `src/lib/supabase/*` |
| Event fallback | `src/lib/constants.ts`, `src/lib/data/events.ts` |
| PostgreSQL migrations | `supabase/migrations/*` |
| PWA | `src/app/manifest.ts`, `public/sw.js`, `src/components/PwaRegistration.tsx` |
| Security headers | `next.config.ts` |

## Key architecture decisions

| Decision | Reason | Trade-off |
|---|---|---|
| Private bearer invitation links | Frictionless WhatsApp sharing without guest accounts | A leaked link can modify one family's RSVP until rotated |
| Supabase as system of record | Managed PostgreSQL and Auth with low operational overhead | Free-tier availability and quotas require monitoring |
| Server-only database access | Keeps guest contact and RSVP data out of browser-accessible APIs | Every dynamic operation requires a server function |
| Magic-link administrator auth | No administrator passwords stored by the application | Email delivery depends on SMTP configuration and limits |
| Auto-published opt-in blessings | No manual approval workload | Administrators may occasionally need to hide a message |
| No guest photo wall | Smaller privacy and storage surface | No live guest media sharing |
| No CAPTCHA dependency | Simpler guest flow | Relies on private tokens and layered rate limiting |
| Event IDs stored as an array | Simple family-level event selection and reporting | Does not model different attendance per family member |
| Supabase-first RSVP persistence | Durable guest passes and reliable reporting | Optional Sheets mirror is not the source of truth |

## Current limitations and extension points

- Event selections apply to the entire party size, not individual family members.
- Invitation tokens are recoverable only by replacement, not by reading the hash.
- Google Sheets is append-only audit output; deleting an RSVP does not remove its historical row.
- Blessings are text-only and auto-publish only after explicit opt-in.
- A future custom domain requires updates to Vercel, Supabase Auth redirect URLs and `NEXT_PUBLIC_APP_URL`.
- A future individual-attendee model should normalize people and event attendance into dedicated relational tables.
