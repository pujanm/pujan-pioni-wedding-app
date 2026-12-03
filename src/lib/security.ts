import { createHash, createHmac } from "node:crypto";
import type { NextRequest } from "next/server";
import { adminEmails, hasSupabaseServerConfig } from "@/lib/env";
import { createAuthVerificationClient, createServiceClient } from "@/lib/supabase/server";
import type { Invitation } from "@/types";

export function hashInvitationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function validateInvitation(rawToken: string): Promise<Invitation | null> {
  if (!hasSupabaseServerConfig() || rawToken.length < 24 || rawToken.length > 256) return null;

  const supabase = createServiceClient();
  const tokenHash = hashInvitationToken(rawToken);
  const { data, error } = await supabase
    .from("invitations")
    .select("id, guest_name, max_party_size")
    .eq("token_hash", tokenHash)
    .eq("enabled", true)
    .maybeSingle();

  if (error || !data) return null;

  return {
    id: data.id,
    guestName: data.guest_name,
    maxPartySize: data.max_party_size,
  };
}

export function getClientIp(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

export async function consumeRateLimit(
  request: NextRequest,
  scope: string,
  limit: number,
  windowSeconds: number,
  invitationId: string,
  includeClientIp = true,
) {
  if (!hasSupabaseServerConfig()) return false;
  const secret = process.env.RATE_LIMIT_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production" && process.env.ALLOW_INSECURE_LOCAL_WRITES === "true";

  const ipDigest = includeClientIp
    ? createHmac("sha256", secret).update(getClientIp(request)).digest("hex")
    : "all-clients";
  const key = `${scope}:${invitationId}:${ipDigest}`;
  const windowStart = new Date(
    Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000,
  ).toISOString();

  const { data, error } = await createServiceClient().rpc("consume_rate_limit", {
    p_key: key,
    p_window_start: windowStart,
    p_limit: limit,
  });

  return !error && data === true;
}

export async function requireAdmin(request: NextRequest) {
  const header = request.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return null;

  const token = header.slice(7);
  const client = createAuthVerificationClient();
  const { data, error } = await client.auth.getUser(token);
  const email = data.user?.email?.toLowerCase();
  if (error || !data.user || !email || !adminEmails().has(email)) return null;

  return { id: data.user.id, email };
}
