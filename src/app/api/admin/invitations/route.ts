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

function invitationLink(request: NextRequest, token: string) {
  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  const origin = configuredOrigin || request.nextUrl.origin;
  return `${origin}/?invite=${encodeURIComponent(token)}`;
}

export async function GET(request: NextRequest) {
  if (!(await requireAdmin(request))) return apiError("Administrator access required.", 401);

  const { data, error } = await createServiceClient()
    .from("invitations")
    .select("id, guest_name, max_party_size, enabled, created_at, last_used_at")
    .order("created_at", { ascending: false });
  if (error) return apiError("Unable to load invitations.", 500);
  return noStoreJson({ invitations: data });
}

export async function POST(request: NextRequest) {
  if (!(await requireAdmin(request))) return apiError("Administrator access required.", 401);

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
    .select("id, guest_name, max_party_size, enabled, created_at, last_used_at")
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
    const token = randomBytes(32).toString("base64url");
    const { data, error } = await supabase
      .from("invitations")
      .update({
        token_hash: hashInvitationToken(token),
        enabled: true,
        last_used_at: null,
      })
      .eq("id", parsed.data.id)
      .select("id, guest_name, max_party_size, enabled, created_at, last_used_at")
      .single();
    if (error || !data) return apiError("Unable to replace invitation link.", 500);
    return noStoreJson({ invitation: data, link: invitationLink(request, token) });
  }

  const { data, error } = await supabase
    .from("invitations")
    .update({ enabled: parsed.data.enabled })
    .eq("id", parsed.data.id)
    .select("id, guest_name, max_party_size, enabled, created_at, last_used_at")
    .single();
  if (error || !data) return apiError("Unable to update invitation.", 500);
  return noStoreJson({ invitation: data });
}
