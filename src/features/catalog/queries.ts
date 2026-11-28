import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import { requireMember } from "@/features/auth/session";

export type Product = Tables<"products">;
export type Plan = Tables<"plans">;
export type TeamMember = Pick<Tables<"team_members">, "user_id" | "display_name" | "role">;

export type Catalog = {
  products: Array<Product & { plans: Plan[] }>;
  team: TeamMember[];
};

/** Produtos, planos e equipe (pequeno e usado em quase toda tela) */
export const getCatalog = cache(async (): Promise<Catalog> => {
  await requireMember();
  const supabase = await createClient();
  const [products, plans, team] = await Promise.all([
    supabase.from("products").select("*").order("position"),
    supabase.from("plans").select("*").order("position"),
    supabase.from("team_members").select("user_id, display_name, role").order("display_name"),
  ]);
  if (products.error) throw products.error;
  return {
    products: (products.data ?? []).map((p) => ({ ...p, plans: (plans.data ?? []).filter((pl) => pl.product_id === p.id) })),
    team: team.data ?? [],
  };
});
