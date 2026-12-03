import type { NextRequest } from "next/server";
import { noStoreJson } from "@/lib/api";
import { hasSupabaseServerConfig } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  if (!hasSupabaseServerConfig()) return noStoreJson({ blessings: [], hasMore: false });

  const requestedLimit = Number(request.nextUrl.searchParams.get("limit") ?? 12);
  const requestedOffset = Number(request.nextUrl.searchParams.get("offset") ?? 0);
  const limit = Number.isFinite(requestedLimit) ? Math.min(24, Math.max(1, Math.floor(requestedLimit))) : 12;
  const offset = Number.isFinite(requestedOffset) ? Math.max(0, Math.floor(requestedOffset)) : 0;

  const { data, error } = await createServiceClient()
    .from("rsvps")
    .select("id, guest_name, notes, updated_at")
    .eq("blessing_public_opt_in", true)
    .eq("blessing_status", "approved")
    .neq("notes", "")
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit);

  if (error) {
    console.error("Unable to load approved blessings", error.message);
    return noStoreJson({ blessings: [], hasMore: false });
  }

  const hasMore = data.length > limit;
  return noStoreJson({
    blessings: data.slice(0, limit).map((item) => ({
      id: item.id,
      guestName: item.guest_name,
      message: item.notes,
      updatedAt: item.updated_at,
    })),
    hasMore,
  });
}
