import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, noStoreJson } from "@/lib/api";
import { createServiceClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/security";

const moderationSchema = z.object({
  id: z.uuid(),
  status: z.enum(["approved", "hidden"]),
});

export async function GET(request: NextRequest) {
  if (!(await requireAdmin(request))) return apiError("Administrator access required.", 401);

  const { data, error } = await createServiceClient()
    .from("rsvps")
    .select("id, guest_name, notes, blessing_status, updated_at")
    .eq("blessing_public_opt_in", true)
    .neq("notes", "")
    .order("updated_at", { ascending: false });

  if (error) return apiError("Unable to load guest blessings.", 500);
  return noStoreJson({
    blessings: data.map((item) => ({
      id: item.id,
      guestName: item.guest_name,
      message: item.notes,
      status: item.blessing_status,
      updatedAt: item.updated_at,
    })),
  });
}

export async function PATCH(request: NextRequest) {
  if (!(await requireAdmin(request))) return apiError("Administrator access required.", 401);

  const parsed = moderationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Invalid blessing moderation request.");

  const supabase = createServiceClient();
  const { data: blessing, error: lookupError } = await supabase
    .from("rsvps")
    .select("id, blessing_public_opt_in")
    .eq("id", parsed.data.id)
    .maybeSingle();
  if (lookupError) return apiError("Unable to verify the blessing.", 500);
  if (!blessing || !blessing.blessing_public_opt_in) return apiError("Blessing not found.", 404);

  const { data, error } = await supabase
    .from("rsvps")
    .update({ blessing_status: parsed.data.status })
    .eq("id", blessing.id)
    .select("id, blessing_status")
    .single();
  if (error || !data) return apiError("Unable to update the blessing.", 500);
  return noStoreJson({ blessing: { id: data.id, status: data.blessing_status } });
}
