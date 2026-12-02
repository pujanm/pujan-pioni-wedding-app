-- Allow larger family and group invitations after the initial schema has been applied.
alter table public.rsvps drop constraint if exists rsvps_guest_count_check;
alter table public.rsvps
  add constraint rsvps_guest_count_check check (guest_count between 0 and 30);
