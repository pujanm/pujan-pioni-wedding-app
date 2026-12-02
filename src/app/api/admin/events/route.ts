import type { NextRequest } from "next/server";
import { apiError, noStoreJson } from "@/lib/api";
import { mapEventRow } from "@/lib/data/events";
import { createServiceClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/security";
import { adminEventSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  if (!(await requireAdmin(request))) return apiError("Administrator access required.", 401);

  const { data, error } = await createServiceClient()
    .from("events")
    .select("*")
    .order("starts_at", { ascending: true });
  if (error) return apiError("Unable to load events.", 500);
  return noStoreJson({ events: data.map(mapEventRow) });
}

export async function POST(request: NextRequest) {
  if (!(await requireAdmin(request))) return apiError("Administrator access required.", 401);

  const parsed = adminEventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? "Invalid event.");
  const event = parsed.data;

  const { data, error } = await createServiceClient()
    .from("events")
    .insert({
      slug: event.slug,
      title: event.title,
      starts_at: event.startsAt,
      ends_at: event.endsAt,
      venue: event.venue,
      dress_code: event.dressCode,
      food: event.food,
      description: event.description,
      sort_order: event.sortOrder,
    })
    .select("*")
    .single();

  if (error || !data) return apiError(error?.message ?? "Unable to add event.", 500);
  return noStoreJson({ event: mapEventRow(data) }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  if (!(await requireAdmin(request))) return apiError("Administrator access required.", 401);

  const parsed = adminEventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !parsed.data.id) {
    return apiError(parsed.success ? "Event ID is required." : parsed.error.issues[0]?.message ?? "Invalid event.");
  }
  const event = parsed.data;

  const { data, error } = await createServiceClient()
    .from("events")
    .update({
      slug: event.slug,
      title: event.title,
      starts_at: event.startsAt,
      ends_at: event.endsAt,
      venue: event.venue,
      dress_code: event.dressCode,
      food: event.food,
      description: event.description,
      sort_order: event.sortOrder,
    })
    .eq("id", event.id)
    .select("*")
    .single();

  if (error || !data) return apiError(error?.message ?? "Unable to update event.", 500);
  return noStoreJson({ event: mapEventRow(data) });
}
