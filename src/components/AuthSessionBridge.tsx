"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getBrowserSupabaseClient } from "@/lib/supabase/browser";

export function AuthSessionBridge() {
  const router = useRouter();

  useEffect(() => {
    const client = getBrowserSupabaseClient();
    if (!client) return;

    const currentUrl = new URL(window.location.href);
    const code = currentUrl.searchParams.get("code");
    const hashParams = new URLSearchParams(currentUrl.hash.replace(/^#/, ""));
    const hasAuthHash = hashParams.has("access_token") || hashParams.has("refresh_token");
    const authError = currentUrl.searchParams.get("error_description") || hashParams.get("error_description");

    if (!code && !hasAuthHash && !authError) return;

    let active = true;
    const finish = async () => {
      if (authError) {
        if (active) router.replace(`/admin?authError=${encodeURIComponent(authError)}`);
        return;
      }

      if (code) {
        const { error } = await client.auth.exchangeCodeForSession(code);
        if (error) {
          if (active) router.replace(`/admin?authError=${encodeURIComponent(error.message)}`);
          return;
        }
      } else {
        const { data, error } = await client.auth.getSession();
        if (error || !data.session) {
          if (active) router.replace(`/admin?authError=${encodeURIComponent(error?.message || "The sign-in link could not be completed.")}`);
          return;
        }
      }

      if (active) router.replace("/admin");
    };

    void finish();
    return () => {
      active = false;
    };
  }, [router]);

  return null;
}
