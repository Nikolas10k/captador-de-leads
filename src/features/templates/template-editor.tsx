"use client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { useFormAction } from "@/lib/use-form-action";
import type { ActionState } from "@/features/leads/schema";

export function TemplateEditor({
  id,
  name,
  body,
  stageLabel,
  action,
}: {
  id: string;
  name: string;
  body: string;
  stageLabel?: string;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, onSubmit, pending] = useFormAction<ActionState>(async (prev, fd) => {
    const r = await action(prev, fd);
    if (r.ok) toast.success("Modelo salvo");
    return r;
  }, {});
  const e = state.errors ?? {};
  const f = (k: string) => `${k}-${id}`;
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-3 px-5 py-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <Field label="Nome do modelo" htmlFor={f("name")} error={e.name}>
          <Input id={f("name")} name="name" defaultValue={name} aria-invalid={!!e.name} />
        </Field>
        {stageLabel && <span className="pb-2 text-xs text-muted-foreground">Sugerido na etapa {stageLabel}</span>}
      </div>
      <Field label="Mensagem" htmlFor={f("body")} error={e.body}>
        <Textarea id={f("body")} name="body" rows={4} defaultValue={body} aria-invalid={!!e.body} />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          {pending ? "Salvando…" : "Salvar"}
        </Button>
        {state.message && !state.ok && <span className="text-xs text-negative">{state.message}</span>}
      </div>
    </form>
  );
}
