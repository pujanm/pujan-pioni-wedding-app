import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, noStoreJson } from "@/lib/api";
import { createServiceClient } from "@/lib/supabase/server";
import { hashInvitationToken, requireAdmin } from "@/lib/security";
import { invitationSchema } from "@/lib/validation";

const invitationUpdateSchema = z.union([
  z.object({ id: z.uuid(), enabled: z.boolean() }),
  z.object({ id: z.uuid(), regenerate: z.literal(true) }),
]);
const invitationDeleteSchema = z.object({
  id: z.uuid(),
  confirmation: z.literal("DELETE"),
});

function invitationLink(request: NextRequest, token: string) {
  const origin = request.nextUrl.origin.replace(/\/$/, "");
  return `${origin}/?invite=${encodeURIComponent(token)}`;
}

function requireCanonicalOrigin(request: NextRequest) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (!configured) return apiError("The canonical application URL is not configured.", 503);
  if (request.nextUrl.origin.replace(/\/$/, "") !== configured) {
    return apiError(`Generate real invitation links from ${configured}/admin.`, 409);
  }
  return null;
}

export async function GET(request: NextRequest) {
  if (!(await requireAdmin(request))) return apiError("Administrator access required.", 401);

  const { data, error } = await createServiceClient()
    .from("invitations")
    .select("id, guest_name, max_party_size, enabled, created_at, last_opened_at, last_used_at")
    .order("created_at", { ascending: false });
  if (error) return apiError("Unable to load invitations.", 500);
  return noStoreJson({ invitations: data });
}

export async function POST(request: NextRequest) {
  if (!(await requireAdmin(request))) return apiError("Administrator access required.", 401);
  const originError = requireCanonicalOrigin(request);
  if (originError) return originError;

  const parsed = invitationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? "Invalid invitation.");

  const token = randomBytes(32).toString("base64url");
  const { data, error } = await createServiceClient()
    .from("invitations")
    .insert({
      token_hash: hashInvitationToken(token),
      guest_name: parsed.data.guestName,
      max_party_size: parsed.data.maxPartySize,
    })
    .select("id, guest_name, max_party_size, enabled, created_at, last_opened_at, last_used_at")
    .single();
  if (error || !data) return apiError("Unable to create invitation.", 500);

  const link = invitationLink(request, token);
  return noStoreJson({ invitation: data, link }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  if (!(await requireAdmin(request))) return apiError("Administrator access required.", 401);

  const parsed = invitationUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Invalid invitation update.");

  const supabase = createServiceClient();
  if ("regenerate" in parsed.data) {
    const originError = requireCanonicalOrigin(request);
    if (originError) return originError;

    const token = randomBytes(32).toString("base64url");
    const { data, error } = await supabase
      .from("invitations")
      .update({
        token_hash: hashInvitationToken(token),
        enabled: true,
        last_opened_at: null,
        last_used_at: null,
      })
      .eq("id", parsed.data.id)
      .select("id, guest_name, max_party_size, enabled, created_at, last_opened_at, last_used_at")
      .single();
    if (error || !data) return apiError("Unable to replace invitation link.", 500);
    return noStoreJson({ invitation: data, link: invitationLink(request, token) });
  }

  const { data, error } = await supabase
    .from("invitations")
    .update({ enabled: parsed.data.enabled })
    .eq("id", parsed.data.id)
    .select("id, guest_name, max_party_size, enabled, created_at, last_opened_at, last_used_at")
    .single();
  if (error || !data) return apiError("Unable to update invitation.", 500);
  return noStoreJson({ invitation: data });
}

export async function DELETE(request: NextRequest) {
  if (!(await requireAdmin(request))) return apiError("Administrator access required.", 401);

  const parsed = invitationDeleteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Type DELETE to confirm permanent removal.");

  const supabase = createServiceClient();
  const { data: invitation, error: lookupError } = await supabase
    .from("invitations")
    .select("id, guest_name")
    .eq("id", parsed.data.id)
    .maybeSingle();
  if (lookupError) return apiError("Unable to verify the invitation.", 500);
  if (!invitation) return apiError("Invitation not found.", 404);

  const { count: rsvpCount, error: countError } = await supabase
    .from("rsvps")
    .select("id", { count: "exact", head: true })
    .eq("invitation_id", invitation.id);
  if (countError) return apiError("Unable to verify related RSVP data.", 500);

  const { error: deleteError } = await supabase
    .from("invitations")
    .delete()
    .eq("id", invitation.id);
  if (deleteError) return apiError("Unable to delete the invitation.", 500);

  return noStoreJson({
    deleted: true,
    guestName: invitation.guest_name,
    deletedRsvps: rsvpCount ?? 0,
  });
}
