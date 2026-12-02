import { WeddingCompanion } from "@/components/WeddingCompanion";
import { getPublicEvents } from "@/lib/data/events";
import { hasSupabaseServerConfig } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const events = await getPublicEvents();
  return <WeddingCompanion initialEvents={events} backendConfigured={hasSupabaseServerConfig()} />;
}
