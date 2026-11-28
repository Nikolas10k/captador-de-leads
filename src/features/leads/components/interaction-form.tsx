"use client";
import { Button } from "@/components/ui/button";
import { NativeSelect, Textarea } from "@/components/ui/input";
import { useFormAction } from "@/lib/use-form-action";
import { INTERACTION_TYPES } from "../options";
import type { ActionState } from "../schema";

export function InteractionForm({ action }: { action: (prev: ActionState, formData: FormData) => Promise<ActionState> }) {
  const [state, onSubmit, pending] = useFormAction<ActionState>(action, {}, { resetOnSuccess: true });
  const e = state.errors ?? {};
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-2">
      <label htmlFor="it-content" className="sr-only">
        O que aconteceu
      </label>
      <Textarea
        id="it-content"
        name="content"
        rows={2}
        className="min-h-0"
        placeholder="Registre o que aconteceu: ligação, resposta, combinado…"
        aria-invalid={!!e.content}
      />
      {e.content && (
        <p role="alert" className="text-xs text-negative">
          {e.content}
        </p>
      )}
      <div className="flex items-center gap-2">
        <label htmlFor="it-type" className="sr-only">
          Tipo
        </label>
        <NativeSelect id="it-type" name="type" defaultValue="whatsapp" className="w-auto">
          {INTERACTION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Registrando…" : "Registrar"}
        </Button>
        {state.message && !state.ok && <span className="text-xs text-negative">{state.message}</span>}
      </div>
    </form>
  );
}
