"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { SistemaIcon } from "@/components/ui/sistema-icon";
import { useUI } from "@/lib/ui-store";
import { maskPhoneBR } from "@/lib/format";
import { cn, hexAlpha } from "@/lib/utils";
import { useFormAction } from "@/lib/use-form-action";
import { PRODUCT_META, segmentsOf, type ProductId } from "@/features/catalog/playbook";
import type { Catalog } from "@/features/catalog/queries";
import { createLead } from "../actions";
import { REGIONS, SOURCES } from "../options";
import type { ActionState } from "../schema";

export function NewLeadSheet({ catalog, memberId, isAdmin }: { catalog: Catalog; memberId: string; isAdmin: boolean }) {
  const open = useUI((s) => s.newLeadOpen);
  const setOpen = useUI((s) => s.setNewLeadOpen);
  const router = useRouter();
  const formId = "novo-lead";

  const [state, onSubmit, pending] = useFormAction<ActionState>(async (prev, fd) => {
    const res = await createLead(prev, fd);
    if (res.ok && res.id) {
      toast.success("Lead cadastrado", { description: "Ele já está na fila de hoje." });
      setOpen(false);
      router.push(`/painel/leads/${res.id}`);
    }
    return res;
  }, {});

  const [product, setProduct] = React.useState<ProductId | "">("");
  const [phone, setPhone] = React.useState("");
  const e = state.errors ?? {};

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title="Novo lead"
      description="Negócio que você encontrou, indicação ou contato que chegou no WhatsApp."
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={pending}>
            {pending ? "Salvando…" : "Cadastrar lead"}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate className="grid gap-5 px-5 py-5 sm:px-6">
        <Field label="Nome do negócio" htmlFor="nl-name" error={e.name}>
          <Input id="nl-name" name="name" autoFocus aria-invalid={!!e.name} placeholder="Ex.: Clínica Sorriso Sul" />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="WhatsApp" htmlFor="nl-whatsapp" error={e.whatsapp} optional>
            <Input
              id="nl-whatsapp"
              name="whatsapp"
              type="tel"
              inputMode="tel"
              placeholder="(61) 99999-9999"
              value={phone}
              onChange={(ev) => setPhone(maskPhoneBR(ev.target.value))}
              aria-invalid={!!e.whatsapp}
            />
          </Field>
          <Field label="Instagram" htmlFor="nl-instagram" optional>
            <Input id="nl-instagram" name="instagram" autoCapitalize="none" placeholder="@perfil" />
          </Field>
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-[13px] font-medium">Produto que você vai oferecer</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {catalog.products.map((p) => {
              const meta = PRODUCT_META[p.id as ProductId];
              const active = product === p.id;
              return (
                <label
                  key={p.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-[13px] font-medium transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring",
                    active ? "border-transparent" : "border-border hover:border-border-strong",
                  )}
                  style={active ? { background: hexAlpha(meta.color, 0.12), color: meta.color, boxShadow: `inset 0 0 0 1.5px ${meta.color}` } : undefined}
                >
                  <input type="radio" name="product_id" value={p.id} checked={active} onChange={() => setProduct(p.id as ProductId)} className="sr-only" />
                  <SistemaIcon name={meta.icon} className="size-4" />
                  {meta.short}
                </label>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">Se deixar em branco, o sistema sugere pelo nome do negócio.</p>
        </fieldset>

        {product && segmentsOf(product).length > 1 && (
          <Field label="Segmento" htmlFor="nl-segment" optional>
            <NativeSelect id="nl-segment" name="segment" defaultValue="">
              <option value="">Identificar pelo nome</option>
              {segmentsOf(product).map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Região" htmlFor="nl-region" optional>
            <NativeSelect id="nl-region" name="city_region" defaultValue="">
              <option value="">Não informada</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Origem" htmlFor="nl-source">
            <NativeSelect id="nl-source" name="source" defaultValue="prospeccao_ativa">
              {SOURCES.filter((s) => !["formulario", "trafego_pago", "google_maps"].includes(s.value)).map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>

        {isAdmin && catalog.team.length > 1 && (
          <Field label="Responsável" htmlFor="nl-owner">
            <NativeSelect id="nl-owner" name="owner_id" defaultValue={memberId}>
              {catalog.team.map((t) => (
                <option key={t.user_id} value={t.user_id}>
                  {t.display_name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}

        <Field label="Observação" htmlFor="nl-note" optional hint="Onde encontrou, o que chamou atenção, quem indicou.">
          <Textarea id="nl-note" name="note" rows={3} />
        </Field>

        {state.message && !state.ok && (
          <p role="alert" className="rounded-lg bg-negative-soft px-3 py-2 text-[13px] text-negative">
            {state.message}
          </p>
        )}
      </form>
    </Sheet>
  );
}
