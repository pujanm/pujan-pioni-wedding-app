import type { NextRequest } from "next/server";
import { apiError, noStoreJson } from "@/lib/api";
import { createServiceClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/security";

export async function GET(request: NextRequest) {
  if (!(await requireAdmin(request))) return apiError("Administrator access required.", 401);

  const supabase = createServiceClient();
  const [{ data: rows, error }, { data: events, error: eventError }] = await Promise.all([
    supabase
      .from("rsvps")
      .select("id, guest_name, phone, status, guest_count, event_ids, notes, created_at, updated_at, invitations(guest_name)")
      .order("updated_at", { ascending: false }),
    supabase.from("events").select("id, title"),
  ]);

  if (error || eventError) return apiError("Unable to load RSVP responses.", 500);
  const eventNames = new Map((events ?? []).map((event) => [event.id, event.title]));

  return noStoreJson({
    events: events ?? [],
    rsvps: (rows ?? []).map((row) => {
      const invitation = row.invitations as unknown as { guest_name?: string } | null;
      return {
        id: row.id,
        invitedName: invitation?.guest_name ?? row.guest_name,
        guestName: row.guest_name,
        phone: row.phone,
        status: row.status,
        guestCount: row.guest_count,
        eventIds: row.event_ids as string[],
        events: (row.event_ids as string[]).map((id) => eventNames.get(id) ?? "Removed event"),
        notes: row.notes,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    }),
  });
}
