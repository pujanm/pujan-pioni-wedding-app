import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";
import { hasSupabaseBrowserConfig } from "@/lib/env";

export const metadata: Metadata = {
  title: "Wedding Admin · Pujan & Pioni",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminDashboard authConfigured={hasSupabaseBrowserConfig()} />;
}
