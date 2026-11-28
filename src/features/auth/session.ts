import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Member = { id: string; email: string; name: string; role: "admin" | "vendas" };

/**
 * Usuário logado E cadastrado na equipe comercial.
 * O Auth é compartilhado com o Givance Gestão: estar logado não basta.
 */
export const getMember = cache(async (): Promise<Member | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const { data: member } = await supabase
    .from("team_members")
    .select("role, display_name")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!member) return null;

  return {
    id: data.user.id,
    email: data.user.email ?? "",
    name: member.display_name,
    role: member.role === "admin" ? "admin" : "vendas",
  };
});

export async function requireMember() {
  const member = await getMember();
  if (!member) redirect("/painel/login?erro=sem-acesso");
  return member;
}
