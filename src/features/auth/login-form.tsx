"use client";
import * as React from "react";
import { useActionState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { signIn, type LoginState } from "./actions";

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  const [ver, setVer] = React.useState(false);
  const message = state.error ?? notice;

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-2xl font-semibold tracking-tight">Entrar no comercial</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Acesso restrito à equipe de vendas da Givance Tech.</p>
          <form action={action} className="mt-8 grid gap-4">
            <input type="hidden" name="next" value={next ?? ""} />
            <Field label="E-mail" htmlFor="email">
              <Input id="email" name="email" type="email" autoComplete="email" autoFocus defaultValue={state.email} required />
            </Field>
            <Field label="Senha" htmlFor="password">
              <div className="relative">
                <Input id="password" name="password" type={ver ? "text" : "password"} autoComplete="current-password" required className="pr-10" />
                <button
                  type="button"
                  onClick={() => setVer((v) => !v)}
                  aria-label={ver ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute right-1 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  {ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>
            {message && (
              <p role="alert" className="rounded-lg bg-negative-soft px-3 py-2 text-[13px] text-negative">
                {message}
              </p>
            )}
            <Button type="submit" size="lg" disabled={pending} className="mt-2">
              {pending ? "Entrando…" : "Entrar"}
            </Button>
            <p className="flex items-center justify-center gap-1.5 text-xs text-subtle-foreground">
              <Lock className="size-3" /> Conexão protegida · acesso só para a equipe
            </p>
          </form>
        </div>
        <p className="text-xs text-subtle-foreground">© Givance Tech</p>
      </div>
      <LoginArt />
    </div>
  );
}

/** Painel decorativo: uma prévia abstrata do funil */
function LoginArt() {
  const cols = [
    { label: "Prospect", n: 3 },
    { label: "Reunião", n: 2 },
    { label: "Teste grátis", n: 1 },
  ];
  return (
    <div className="relative hidden overflow-hidden border-l border-border bg-muted/50 lg:block">
      <div
        className="absolute inset-0 opacity-50"
        style={{
          backgroundImage: "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at 60% 50%, black 30%, transparent 75%)",
        }}
      />
      <div className="relative flex h-full flex-col justify-center px-16">
        <div className="grid max-w-lg grid-cols-3 gap-3">
          {cols.map((c) => (
            <div key={c.label} className="rounded-xl border border-border bg-card/80 p-2.5 shadow-sm">
              <p className="px-1 pb-2 text-[11px] font-medium text-muted-foreground">{c.label}</p>
              <div className="grid gap-2">
                {Array.from({ length: c.n }).map((_, i) => (
                  <div key={i} className="rounded-lg border border-border bg-card p-2.5 shadow-xs">
                    <div className="h-2 w-3/4 rounded bg-muted" />
                    <div className="mt-2 flex gap-1.5">
                      <div className="h-3 w-10 rounded bg-primary-soft" />
                      <div className="h-3 w-6 rounded bg-positive-soft" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-8 max-w-md text-sm leading-relaxed text-muted-foreground">
          Encontre quem precisa dos produtos Givance, siga o roteiro de cada venda e veja o contrato cair direto na carteira.
        </p>
      </div>
    </div>
  );
}
