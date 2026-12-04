import type { NextRequest } from "next/server";
import { apiError, noStoreJson } from "@/lib/api";
import { appendRsvpToGoogleSheet } from "@/lib/google-sheets";
import { createServiceClient } from "@/lib/supabase/server";
import { consumeRateLimit, validateInvitation } from "@/lib/security";
import { rsvpSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const invitationToken = request.headers.get("x-invite-token") ?? "";
  const invitation = await validateInvitation(invitationToken);
  if (!invitation) return apiError("A valid invitation is required.", 401);

  const { data, error } = await createServiceClient()
    .from("rsvps")
    .select("id, guest_name, phone, status, guest_count, event_ids, notes, blessing_public_opt_in, updated_at")
    .eq("invitation_id", invitation.id)
    .maybeSingle();

  if (error) return apiError("We could not load your saved RSVP.", 500);
  if (!data) return noStoreJson({ rsvp: null });

  return noStoreJson({
    rsvp: {
      confirmationId: data.id,
      guestName: invitation.guestName,
      phone: data.phone,
      status: data.status,
      guestCount: data.guest_count,
      eventIds: data.event_ids,
      notes: data.notes,
      shareBlessing: data.blessing_public_opt_in,
      savedAt: data.updated_at,
    },
  });
}

export async function POST(request: NextRequest) {
  const invitationToken = request.headers.get("x-invite-token") ?? "";
  const invitation = await validateInvitation(invitationToken);
  if (!invitation) return apiError("A valid invitation is required.", 401);

  const [clientAllowed, invitationAllowed] = await Promise.all([
    consumeRateLimit(request, "rsvp-client", 8, 3600, invitation.id),
    consumeRateLimit(request, "rsvp-invitation", 20, 3600, invitation.id, false),
  ]);
  if (!clientAllowed || !invitationAllowed) {
    return apiError("Too many RSVP attempts. Please try again later.", 429);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return apiError("The RSVP request is invalid.");
  }

  const parsed = rsvpSchema.safeParse(rawBody);
  if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? "Invalid RSVP details.");
  const payload = parsed.data;

  if (payload.status === "attending" && payload.guestCount > invitation.maxPartySize) {
    return apiError(`This invitation supports up to ${invitation.maxPartySize} guests.`);
  }

  const supabase = createServiceClient();
  let selectedEventNames: string[] = [];
  if (payload.eventIds.length) {
    const { data: eventRows, error: eventError } = await supabase
      .from("events")
      .select("id, title")
      .in("id", payload.eventIds);
    if (eventError || eventRows.length !== new Set(payload.eventIds).size) {
      return apiError("One or more selected events are invalid.");
    }
    selectedEventNames = eventRows.map((event) => event.title);
  }

  const { data, error } = await supabase
    .from("rsvps")
    .upsert(
      {
        invitation_id: invitation.id,
        guest_name: invitation.guestName,
        phone: payload.phone,
        status: payload.status,
        guest_count: payload.guestCount,
        event_ids: payload.eventIds,
        notes: payload.notes,
        blessing_public_opt_in: payload.shareBlessing && Boolean(payload.notes),
        blessing_status: payload.shareBlessing && payload.notes ? "approved" : "private",
      },
      { onConflict: "invitation_id" },
    )
    .select("id, updated_at")
    .single();

  if (error || !data) {
    console.error("RSVP save failed", error?.message);
    return apiError("We could not save your RSVP. Please try again.", 500);
  }

  await supabase
    .from("invitations")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", invitation.id);

  let sheetSynced = false;
  try {
    const sheetResult = await appendRsvpToGoogleSheet({
      confirmationId: data.id,
      invitedName: invitation.guestName,
      guestName: invitation.guestName,
      phone: payload.phone,
      status: payload.status,
      guestCount: payload.guestCount,
      events: selectedEventNames.join(", "),
      notes: payload.notes,
      savedAt: data.updated_at,
    });
    sheetSynced = sheetResult.synced;
  } catch {
    console.error("Optional Google Sheets RSVP mirror failed.");
  }

  return noStoreJson({
    confirmationId: data.id,
    guestName: invitation.guestName,
    savedAt: data.updated_at,
    status: payload.status,
    guestCount: payload.guestCount,
    eventIds: payload.eventIds,
    shareBlessing: payload.shareBlessing && Boolean(payload.notes),
    sheetSynced,
  });
}
