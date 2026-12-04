-- Track link opens separately from RSVP submissions.
alter table public.invitations
  add column if not exists last_opened_at timestamptz;

grant select, insert, update, delete on table public.invitations to service_role;

-- Restore the invitation as the authoritative family name for existing RSVPs.
update public.rsvps as rsvp
set guest_name = invitation.guest_name
from public.invitations as invitation
where rsvp.invitation_id = invitation.id
  and rsvp.guest_name is distinct from invitation.guest_name;
