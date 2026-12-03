import { noStoreJson } from "@/lib/api";
import { hasSupabaseServerConfig } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";

export async function GET() {
  if (!hasSupabaseServerConfig()) return noStoreJson({ blessings: [] });

  const { data, error } = await createServiceClient()
    .from("rsvps")
    .select("id, guest_name, notes, updated_at")
    .eq("blessing_public_opt_in", true)
    .eq("blessing_status", "approved")
    .neq("notes", "")
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error) {
    console.error("Unable to load approved blessings", error.message);
    return noStoreJson({ blessings: [] });
  }

  return noStoreJson({
    blessings: data.map((item) => ({
      id: item.id,
      guestName: item.guest_name,
      message: item.notes,
      updatedAt: item.updated_at,
    })),
  });
}
