import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { SUPABASE_SCHEMA, supabasePublishableKey, supabaseUrl } from "./env";

/**
 * Cliente com a sessão do usuário logado. Respeita RLS.
 * Crie um por requisição (nunca compartilhe entre requisições).
 */
export async function createClient() {
  // Dados do banco são sempre da requisição: sem isso o Next tenta pré-renderizar
  // e o auth do Supabase lê o relógio (Date.now) durante o prerender.
  await connection();
  const cookieStore = await cookies();

  return createServerClient<Database, typeof SUPABASE_SCHEMA>(supabaseUrl(), supabasePublishableKey(), {
    db: { schema: SUPABASE_SCHEMA },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Chamado de um Server Component: o proxy.ts já renova a sessão.
        }
      },
    },
  });
}
