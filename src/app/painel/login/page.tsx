import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

const notices: Record<string, string> = {
  "sem-acesso": "Sua sessão terminou ou este usuário não faz parte da equipe comercial. Entre com uma conta autorizada.",
};

export default function LoginPage({ searchParams }: PageProps<"/painel/login">) {
  return (
    <Suspense fallback={<LoginForm />}>
      <LoginWithParams searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginWithParams({ searchParams }: { searchParams: PageProps<"/painel/login">["searchParams"] }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const erro = typeof params.erro === "string" ? params.erro : undefined;
  return <LoginForm next={next} notice={erro ? notices[erro] : undefined} />;
}
