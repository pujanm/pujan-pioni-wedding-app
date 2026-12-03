import type { WeddingEvent } from "@/types";

export const APP_NAME = "Pujan & Pioni Wedding Companion";
export const EVENT_TIME_ZONE = "Asia/Kolkata";

export const VENUE = {
  name: "BAPS Shri Swaminarayan Mandir, Sarangpur",
  address: "Sarangpur, Taluka Barwala, Dist. Botad, Gujarat 382450",
  mapsUrl: "https://maps.app.goo.gl/62TuYBCgcccJbLie8",
};

export const HOSPITALITY_CONTACTS = [
  {
    name: "Priyam Mehta",
    role: "Groom Side Hospitality",
    phone: "+91 83693 96961",
  },
  {
    name: "Harsh Karangia",
    role: "Bride Side Hospitality",
    phone: "+91 77180 51552",
  },
] as const;

export const FALLBACK_EVENTS: WeddingEvent[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    slug: "mandap-muharat",
    title: "Mandap Muharat",
    startsAt: "2027-02-04T03:00:00.000Z",
    endsAt: "2027-02-04T06:00:00.000Z",
    venue: "Yagnapurush Sabhagruh · BAPS Mandir, Sarangpur",
    dressCode: "Traditional Pastel / Yellow & Ivory",
    food: "Traditional Gujarati nashta followed by a sattvik lunch",
    description: "An auspicious invocation seeking divine blessings before the wedding festivities begin.",
    sortOrder: 10,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    slug: "kirtan-aradhna",
    title: "Kirtan Aradhna",
    startsAt: "2027-02-04T14:00:00.000Z",
    endsAt: "2027-02-04T16:30:00.000Z",
    venue: "Main Assembly Hall · BAPS Mandir, Sarangpur",
    dressCode: "Festive Indian Ethnic · Plum, Maroon or Gold",
    food: "Sattvik dinner from 6:30 PM at the Bhojanalaya",
    description: "An evening of devotional bhajans, kirtans, and musical offerings.",
    sortOrder: 20,
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    slug: "haldi",
    title: "Haldi Ceremony",
    startsAt: "2027-02-05T03:30:00.000Z",
    endsAt: "2027-02-05T06:00:00.000Z",
    venue: "Courtyard Lawn · BAPS Mandir, Sarangpur",
    dressCode: "Shades of Yellow, Marigold & White",
    food: "Morning refreshments, thandai, and brunch",
    description: "A joyful turmeric blessing ceremony with floral showers.",
    sortOrder: 30,
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    slug: "wedding-ceremony",
    title: "Wedding Ceremony · Hast Melap",
    startsAt: "2027-02-05T12:00:00.000Z",
    endsAt: "2027-02-05T16:00:00.000Z",
    venue: "Vivah Mandap · BAPS Mandir, Sarangpur",
    dressCode: "Traditional Wedding Finery",
    food: "Grand sattvik wedding feast and sweets counter",
    description: "Jaan Prasthan followed by Varmala, Hast Melap, and Saptapadi.",
    sortOrder: 40,
  },
];
