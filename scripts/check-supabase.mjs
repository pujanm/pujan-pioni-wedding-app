import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serverKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

const missing = [
  !url && "NEXT_PUBLIC_SUPABASE_URL",
  !publicKey && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  !serverKey && "SUPABASE_SECRET_KEY",
].filter(Boolean);

if (missing.length) {
  console.error(`Missing Supabase configuration: ${missing.join(", ")}`);
  process.exit(1);
}

const server = createClient(url, serverKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const checks = await Promise.all([
  server.from("events").select("id, slug, title, starts_at, ends_at, venue, dress_code, food, description, sort_order"),
  server.from("invitations").select("id", { count: "exact", head: true }),
  server.from("rsvps").select("id", { count: "exact", head: true }),
]);

const labels = ["events", "invitations", "rsvps"];
for (const [index, check] of checks.entries()) {
  if (check.error) {
    console.error(`PostgreSQL ${labels[index]} check failed: ${check.error.message}`);
    process.exit(1);
  }
}

console.log(
  `Supabase connection healthy: ${checks[0].data?.length ?? 0} events, ${checks[1].count ?? 0} invitations, ${checks[2].count ?? 0} RSVPs.`,
);
