// Projeto Supabase "Givance Comercial" (compartilhado com o Givance Gestão).
// O captador usa o schema "comercial"; o Gestão usa o "public".
export const SUPABASE_SCHEMA = "comercial" as const;

export function supabaseUrl() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL não configurada");
  return url;
}

export function supabasePublishableKey() {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY não configurada");
  return key;
}
