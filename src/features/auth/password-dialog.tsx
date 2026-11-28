"use client";
import * as React from "react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { useUI } from "@/lib/ui-store";
import { useFormAction } from "@/lib/use-form-action";
import { changePassword, type PasswordState } from "./actions";

export function PasswordDialog() {
  const open = useUI((s) => s.passwordOpen);
  const setOpen = useUI((s) => s.setPasswordOpen);
  return (
    <Modal open={open} onOpenChange={setOpen} title="Trocar senha" description="Vale para o próximo login, em qualquer aparelho.">
      {/* remonta a cada abertura para limpar campos e erros */}
      {open && <PasswordForm onDone={() => setOpen(false)} />}
    </Modal>
  );
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const [state, onSubmit, pending] = useFormAction<PasswordState>(changePassword, {});
  const [cleared, setCleared] = React.useState<Set<string>>(new Set());
  const [seen, setSeen] = React.useState(state);
  if (seen !== state) {
    setSeen(state);
    setCleared(new Set());
  }

  React.useEffect(() => {
    if (state.ok) {
      toast.success("Senha trocada.");
      onDone();
    } else if (state.message) {
      toast.error(state.message);
    }
  }, [state, onDone]);

  const err = (k: "current" | "password" | "confirm") => (cleared.has(k) ? undefined : state.errors?.[k]);
  const clear = (k: string) => setCleared((s) => new Set(s).add(k));

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <Field label="Senha atual" htmlFor="pw-current" error={err("current")}>
        <Input id="pw-current" name="current" type="password" autoComplete="current-password" autoFocus required
          aria-invalid={!!err("current")} aria-describedby={err("current") ? "pw-current-error" : undefined} onChange={() => clear("current")} />
      </Field>
      <Field label="Nova senha" htmlFor="pw-new" hint="Pelo menos 8 caracteres." error={err("password")}>
        <Input id="pw-new" name="password" type="password" autoComplete="new-password" required minLength={8}
          aria-invalid={!!err("password")} aria-describedby={err("password") ? "pw-new-error" : undefined} onChange={() => clear("password")} />
      </Field>
      <Field label="Repita a nova senha" htmlFor="pw-confirm" error={err("confirm")}>
        <Input id="pw-confirm" name="confirm" type="password" autoComplete="new-password" required
          aria-invalid={!!err("confirm")} aria-describedby={err("confirm") ? "pw-confirm-error" : undefined} onChange={() => clear("confirm")} />
      </Field>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onDone}>Cancelar</Button>
        <Button type="submit" disabled={pending}>{pending ? "Salvando…" : "Salvar nova senha"}</Button>
      </div>
    </form>
  );
}
