import { getSupabase } from "@/integrations/supabase/client";
export const db = getSupabase;
export async function result<T>(
  request: PromiseLike<{ data: T | null; error: { message: string } | null }>,
): Promise<T> {
  const { data, error } = await request;
  if (error) throw new Error(error.message);
  return data as T;
}
export async function remove(table: string, id: string) {
  const rows = await result(db().from(table).delete().eq("id", id).select("id"));
  if (!rows?.length) throw new Error("Registro não encontrado ou sem permissão.");
}
