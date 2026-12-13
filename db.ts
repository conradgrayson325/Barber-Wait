import { createClient, SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

// Server-only. Uses the service role key, so never import this in a client component.
export function db(): SupabaseClient {
  if (!client) {
    client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false },
    });
  }
  return client;
}

// People who joined the line more than this long ago are ignored (shop forgot to clear it).
const QUEUE_MAX_AGE_MS = 12 * 60 * 60 * 1000;

export const isUuid = (s: unknown): s is string =>
  typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

export type Shop = {
  id: string;
  slug: string;
  name: string;
  haircut_minutes: number;
  pin_hash: string;
};
export type ChairRow = { id: string; name: string; busy_until: string | null };
export type WaitingRow = {
  id: string;
  name: string;
  phone: string | null;
  notified_at: string | null;
  created_at: string;
};

export async function getShop(slug: string): Promise<Shop | null> {
  const { data, error } = await db()
    .from("shops")
    .select("id,slug,name,haircut_minutes,pin_hash")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data as Shop | null;
}

export async function getChairs(shopId: string): Promise<ChairRow[]> {
  const { data, error } = await db()
    .from("chairs")
    .select("id,name,busy_until")
    .eq("shop_id", shopId)
    .order("position");
  if (error) throw error;
  return (data ?? []) as ChairRow[];
}

export async function getWaiting(shopId: string): Promise<WaitingRow[]> {
  const since = new Date(Date.now() - QUEUE_MAX_AGE_MS).toISOString();
  const { data, error } = await db()
    .from("queue")
    .select("id,name,phone,notified_at,created_at")
    .eq("shop_id", shopId)
    .eq("status", "waiting")
    .gt("created_at", since)
    .order("created_at");
  if (error) throw error;
  return (data ?? []) as WaitingRow[];
}
