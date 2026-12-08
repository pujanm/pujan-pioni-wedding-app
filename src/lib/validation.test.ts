import { describe, expect, it } from "vitest";
import { rsvpSchema } from "@/lib/validation";

const basePayload = {
  guestName: "Rajesh Mehta and Family",
  phone: "+91 98765 43210",
  guestCount: 4,
  status: "attending" as const,
  eventIds: ["11111111-1111-4111-8111-111111111111"],
  notes: "",
};

describe("RSVP validation", () => {
  it("normalizes declined responses so they cannot register guests or events", () => {
    const result = rsvpSchema.parse({ ...basePayload, status: "declined" });
    expect(result.guestCount).toBe(0);
    expect(result.eventIds).toEqual([]);
  });

  it("rejects non-phone text", () => {
    expect(rsvpSchema.safeParse({ ...basePayload, phone: "not a phone" }).success).toBe(false);
  });

  it("allows declined guests to omit a phone number", () => {
    const result = rsvpSchema.parse({ ...basePayload, status: "declined", phone: "" });
    expect(result.phone).toBe("");
    expect(result.guestCount).toBe(0);
  });

  it("accepts the decline form payload, which sends no guest count", () => {
    const result = rsvpSchema.parse({
      ...basePayload,
      status: "declined",
      phone: "",
      guestCount: 0,
      eventIds: [],
    });
    expect(result.guestCount).toBe(0);
  });

  it("requires at least one guest when attending", () => {
    const result = rsvpSchema.safeParse({ ...basePayload, guestCount: 0 });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Select the number of guests attending");
  });

  it("supports larger family invitations up to thirty guests", () => {
    expect(rsvpSchema.safeParse({ ...basePayload, guestCount: 30 }).success).toBe(true);
    expect(rsvpSchema.safeParse({ ...basePayload, guestCount: 31 }).success).toBe(false);
  });

  it("trims guest names", () => {
    const result = rsvpSchema.parse({ ...basePayload, guestName: "  Rajesh Mehta  " });
    expect(result.guestName).toBe("Rajesh Mehta");
  });
});
