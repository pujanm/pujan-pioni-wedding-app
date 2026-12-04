import type { NextRequest } from "next/server";
import { apiError, noStoreJson } from "@/lib/api";
import { hasSupabaseServerConfig } from "@/lib/env";
import { validateInvitation } from "@/lib/security";
import { createServiceClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  if (!hasSupabaseServerConfig()) return apiError("Invitation service is not configured.", 503);

  const token = request.nextUrl.searchParams.get("token") ?? "";
  const invitation = await validateInvitation(token);
  if (!invitation) return apiError("This invitation link is invalid or disabled.", 401);

  const activityCutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { error: activityError } = await createServiceClient()
    .from("invitations")
    .update({ last_opened_at: new Date().toISOString() })
    .eq("id", invitation.id)
    .or(`last_opened_at.is.null,last_opened_at.lt.${activityCutoff}`);
  if (activityError) console.error("Unable to record invitation open", activityError.message);

  return noStoreJson({
    invitation: {
      guestName: invitation.guestName,
      maxPartySize: invitation.maxPartySize,
    },
  });
}
