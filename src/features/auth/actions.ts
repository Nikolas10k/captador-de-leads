"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error?: string; email?: string };

const loginSchema = z.object({
  email: z.email({ error: "Digite um e-mail válido." }),
  password: z.string().min(1, { error: "Digite sua senha." }),
  next: z.string().optional(),
});

function safeNext(next: string | undefined) {
  return next && next.startsWith("/painel") && !next.startsWith("//") ? next : "/painel";
}

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error || !data.user) {
    return { error: "E-mail ou senha não conferem. Confira e tente de novo.", email };
  }

  const { data: member } = await supabase.from("team_members").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!member) {
    await supabase.auth.signOut();
    return { error: "Este usuário ainda não tem acesso ao painel da Givance. Peça a liberação ao administrador.", email };
  }

  redirect(safeNext(parsed.data.next));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/painel/login");
}

export type PasswordState = { ok?: boolean; message?: string; errors?: Partial<Record<"current" | "password" | "confirm", string>> };

const passwordSchema = z
  .object({
    current: z.string().min(1, { error: "Digite a senha atual." }),
    password: z.string().min(8, { error: "A nova senha precisa ter pelo menos 8 caracteres." }),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], error: "As duas senhas não são iguais." })
  .refine((v) => v.password !== v.current, { path: ["password"], error: "A nova senha precisa ser diferente da atual." });

export async function changePassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const errors: PasswordState["errors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<PasswordState["errors"]>;
      errors[key] ??= issue.message;
    }
    return { errors };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) return { message: "Sua sessão expirou. Entre de novo para trocar a senha." };

  const { error: wrong } = await supabase.auth.signInWithPassword({ email: data.user.email, password: parsed.data.current });
  if (wrong) return { errors: { current: "A senha atual não confere." } };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { message: "Não foi possível salvar a nova senha agora. Tente de novo em instantes." };
  return { ok: true };
}
