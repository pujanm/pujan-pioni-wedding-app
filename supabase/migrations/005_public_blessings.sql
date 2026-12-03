-- Add an opt-in, administrator-moderated public blessings wall.
alter table public.rsvps
  add column if not exists blessing_public_opt_in boolean not null default false,
  add column if not exists blessing_status text not null default 'private'
    check (blessing_status in ('private', 'pending', 'approved', 'hidden'));

create index if not exists rsvps_public_blessings_idx
  on public.rsvps(blessing_status, updated_at desc)
  where blessing_public_opt_in = true and notes <> '';

grant select, insert, update, delete on table public.rsvps to service_role;
