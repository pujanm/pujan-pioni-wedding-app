-- Run this migration in a new Supabase project before deploying the app.
create extension if not exists pgcrypto;

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 2 and 120),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  venue text not null,
  dress_code text not null,
  food text not null,
  description text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (char_length(token_hash) = 64),
  guest_name text not null check (char_length(guest_name) between 2 and 120),
  max_party_size integer not null default 2 check (max_party_size between 1 and 30),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  last_opened_at timestamptz,
  last_used_at timestamptz
);

create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null unique references public.invitations(id) on delete cascade,
  guest_name text not null,
  phone text not null,
  status text not null check (status in ('attending', 'declined')),
  guest_count integer not null check (guest_count between 0 and 30),
  event_ids uuid[] not null default '{}',
  notes text not null default '',
  blessing_public_opt_in boolean not null default false,
  blessing_status text not null default 'private' check (blessing_status in ('private', 'pending', 'approved', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  request_count integer not null default 1,
  primary key (key, window_start)
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger events_set_updated_at
before update on public.events
for each row execute function public.set_updated_at();

create trigger rsvps_set_updated_at
before update on public.rsvps
for each row execute function public.set_updated_at();

create or replace function public.consume_rate_limit(
  p_key text,
  p_window_start timestamptz,
  p_limit integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  accepted_count integer;
begin
  if p_limit < 1 then
    return false;
  end if;

  insert into public.rate_limits(key, window_start, request_count)
  values (p_key, p_window_start, 1)
  on conflict (key, window_start) do update
    set request_count = public.rate_limits.request_count + 1
    where public.rate_limits.request_count < p_limit
  returning request_count into accepted_count;

  return found;
end;
$$;

revoke all on function public.consume_rate_limit(text, timestamptz, integer) from public;
grant execute on function public.consume_rate_limit(text, timestamptz, integer) to service_role;

alter table public.events enable row level security;
alter table public.invitations enable row level security;
alter table public.rsvps enable row level security;
alter table public.rate_limits enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.events,
  public.invitations,
  public.rsvps,
  public.rate_limits
  to service_role;

-- No client-facing table policies are created. Public and authenticated browser
-- clients cannot read or write these tables directly. The server API validates
-- requests and uses the service role key kept only in server environment variables.

insert into public.events (
  id, slug, title, starts_at, ends_at, venue, dress_code, food, description, sort_order
) values
  (
    '11111111-1111-4111-8111-111111111111',
    'mandap-muharat',
    'Mandap Muharat',
    '2027-02-04 08:30:00+05:30',
    '2027-02-04 11:30:00+05:30',
    'Yagnapurush Sabhagruh · BAPS Mandir, Sarangpur',
    'Traditional Pastel / Yellow & Ivory',
    'Traditional Gujarati nashta followed by a satvik lunch',
    'An auspicious invocation seeking divine blessings before the wedding festivities begin.',
    10
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'kirtan-aradhna',
    'Kirtan Aradhna',
    '2027-02-04 19:30:00+05:30',
    '2027-02-04 22:00:00+05:30',
    'Main Assembly Hall · BAPS Mandir, Sarangpur',
    'Festive Indian Ethnic · Plum, Maroon or Gold',
    'Sattvik dinner from 6:30 PM at the Bhojanalaya',
    'An evening of devotional bhajans, kirtans, and musical offerings.',
    20
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'haldi',
    'Haldi Ceremony',
    '2027-02-05 09:00:00+05:30',
    '2027-02-05 11:30:00+05:30',
    'Courtyard Lawn · BAPS Mandir, Sarangpur',
    'Shades of Yellow, Marigold & White',
    'Morning refreshments, thandai, and brunch',
    'A joyful turmeric blessing ceremony with floral showers.',
    30
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    'wedding-ceremony',
    'Wedding Ceremony · Hast Melap',
    '2027-02-05 17:30:00+05:30',
    '2027-02-05 21:30:00+05:30',
    'Vivah Mandap · BAPS Mandir, Sarangpur',
    'Traditional Wedding Finery',
    'Grand sattvik wedding feast and sweets counter',
    'Jaan Prasthan followed by Varmala, Hast Melap, and Saptapadi.',
    40
  )
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  starts_at = excluded.starts_at,
  ends_at = excluded.ends_at,
  venue = excluded.venue,
  dress_code = excluded.dress_code,
  food = excluded.food,
  description = excluded.description,
  sort_order = excluded.sort_order;

-- Optional maintenance: periodically remove expired rate-limit buckets.
-- delete from public.rate_limits where window_start < now() - interval '2 days';
