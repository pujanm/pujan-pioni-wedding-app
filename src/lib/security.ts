import { createHash, createHmac, timingSafeEqual } from "node:crypto";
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
) {
  if (!hasSupabaseServerConfig()) return false;
  const secret = process.env.RATE_LIMIT_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production" && process.env.ALLOW_INSECURE_LOCAL_WRITES === "true";

  const ipDigest = createHmac("sha256", secret).update(getClientIp(request)).digest("hex");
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

export async function verifyTurnstile(token: string, request: NextRequest) {
  if (
    process.env.NODE_ENV !== "production" &&
    process.env.ALLOW_INSECURE_LOCAL_WRITES === "true"
  ) {
    return true;
  }

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !token) return false;

  const body = new URLSearchParams({
    secret,
    response: token,
    remoteip: getClientIp(request),
  });

  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", body, cache: "no-store" },
  );
  if (!response.ok) return false;

  const result = (await response.json()) as { success?: boolean; hostname?: string };
  if (!result.success) return false;

  const configuredHost = process.env.NEXT_PUBLIC_APP_URL;
  if (!configuredHost || !result.hostname) return true;

  const expected = new URL(configuredHost).hostname;
  const actual = result.hostname;
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(actual);
  return (
    expectedBuffer.length === actualBuffer.length &&
    timingSafeEqual(expectedBuffer, actualBuffer)
  );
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
