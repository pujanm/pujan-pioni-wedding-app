import { z } from "zod";

const trimmedText = (minimum: number, maximum: number) =>
  z.string().trim().min(minimum).max(maximum);

export const rsvpSchema = z
  .object({
    guestName: trimmedText(2, 120),
    phone: z
      .string()
      .trim()
      .max(24)
      .refine((value) => !value || /^[+()\d\s-]+$/.test(value), "Enter a valid phone number"),
    guestCount: z.coerce.number().int().min(0).max(30),
    status: z.enum(["attending", "declined"]),
    eventIds: z.array(z.uuid()).max(20),
    notes: z.string().trim().max(1000).default(""),
    shareBlessing: z.boolean().default(false),
  })
  .superRefine((value, context) => {
    if (value.status === "attending" && value.phone.length < 7) {
      context.addIssue({
        code: "custom",
        path: ["phone"],
        message: "Enter a phone number when attending",
      });
    }
    if (value.status === "attending" && value.guestCount < 1) {
      context.addIssue({
        code: "custom",
        path: ["guestCount"],
        message: "Select the number of guests attending",
      });
    }
  })
  .transform((value) => ({
    ...value,
    guestCount: value.status === "declined" ? 0 : value.guestCount,
    eventIds: value.status === "declined" ? [] : value.eventIds,
  }));

export const adminEventSchema = z
  .object({
    id: z.uuid().optional(),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: trimmedText(2, 120),
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }),
    venue: trimmedText(2, 240),
    dressCode: trimmedText(2, 240),
    food: trimmedText(2, 1000),
    description: trimmedText(2, 1500),
    sortOrder: z.coerce.number().int().min(0).max(10000),
  })
  .refine((value) => Date.parse(value.endsAt) > Date.parse(value.startsAt), {
    message: "End time must be after start time",
    path: ["endsAt"],
  });

export const invitationSchema = z.object({
  guestName: trimmedText(2, 120),
  maxPartySize: z.coerce.number().int().min(1).max(30),
});
