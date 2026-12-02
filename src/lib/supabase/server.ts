import { createClient } from "@supabase/supabase-js";
import {
  requireServerEnv,
  requireSupabasePublicKey,
  requireSupabaseServerKey,
} from "@/lib/env";

export function createServiceClient() {
  return createClient(
    requireServerEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireSupabaseServerKey(),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}

export function createAuthVerificationClient() {
  return createClient(
    requireServerEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireSupabasePublicKey(),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
