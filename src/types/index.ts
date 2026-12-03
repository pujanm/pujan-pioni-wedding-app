export type WeddingEvent = {
  id: string;
  slug: string;
  title: string;
  startsAt: string;
  endsAt: string;
  venue: string;
  dressCode: string;
  food: string;
  description: string;
  sortOrder: number;
  updatedAt?: string;
};

export type Invitation = {
  id: string;
  guestName: string;
  maxPartySize: number;
};

export type RsvpPayload = {
  guestName: string;
  phone: string;
  guestCount: number;
  status: "attending" | "declined";
  eventIds: string[];
  notes: string;
  shareBlessing: boolean;
  turnstileToken: string;
};
