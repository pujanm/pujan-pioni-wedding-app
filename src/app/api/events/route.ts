import { noStoreJson } from "@/lib/api";
import { getPublicEvents } from "@/lib/data/events";

export const dynamic = "force-dynamic";

export async function GET() {
  return noStoreJson({ events: await getPublicEvents() });
}
