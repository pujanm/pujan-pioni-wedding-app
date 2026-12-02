import { FALLBACK_EVENTS } from "@/lib/constants";
import { hasSupabaseServerConfig } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";
import type { WeddingEvent } from "@/types";

type EventRow = {
  id: string;
  slug: string;
  title: string;
  starts_at: string;
  ends_at: string;
  venue: string;
  dress_code: string;
  food: string;
  description: string;
  sort_order: number;
  updated_at: string;
};

export function mapEventRow(row: EventRow): WeddingEvent {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    venue: row.venue,
    dressCode: row.dress_code,
    food: row.food,
    description: row.description,
    sortOrder: row.sort_order,
    updatedAt: row.updated_at,
  };
}

export async function getPublicEvents(): Promise<WeddingEvent[]> {
  if (!hasSupabaseServerConfig()) return FALLBACK_EVENTS;

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("starts_at", { ascending: true });

  if (error) {
    console.error("Unable to load schedule", error.message);
    return FALLBACK_EVENTS;
  }

  return (data as EventRow[]).map(mapEventRow);
}
