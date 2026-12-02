-- Repair partially applied fresh-project setup and grant access only to the server role.
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.events,
  public.invitations,
  public.rsvps,
  public.rate_limits
  to service_role;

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
    'Satvik dinner from 6:30 PM at the Bhojanalaya',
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
    'Grand satvik wedding feast and sweets counter',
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
