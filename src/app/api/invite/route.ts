import type { NextRequest } from "next/server";
import { apiError, noStoreJson } from "@/lib/api";
import { hasSupabaseServerConfig } from "@/lib/env";
import { validateInvitation } from "@/lib/security";

export async function GET(request: NextRequest) {
  if (!hasSupabaseServerConfig()) return apiError("Invitation service is not configured.", 503);

  const token = request.nextUrl.searchParams.get("token") ?? "";
  const invitation = await validateInvitation(token);
  if (!invitation) return apiError("This invitation link is invalid or disabled.", 401);

  return noStoreJson({
    invitation: {
      guestName: invitation.guestName,
      maxPartySize: invitation.maxPartySize,
    },
  });
}
