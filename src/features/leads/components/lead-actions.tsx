"use client";
import * as React from "react";
import { toast } from "sonner";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Dropdown, DropdownContent, DropdownItem, DropdownSeparator, DropdownTrigger } from "@/components/ui/dropdown";
import { Field, Input, NativeSelect } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { formatPhone, maskPhoneBR } from "@/lib/format";
import { useFormAction } from "@/lib/use-form-action";
import { PRODUCT_META, segmentsOf, type ProductId } from "@/features/catalog/playbook";
import type { TeamMember } from "@/features/catalog/queries";
import { assignOwner, deleteLead, updateLead } from "../actions";
import { REGIONS, SOURCES } from "../options";
import type { Lead } from "../queries";
import type { ActionState } from "../schema";

/** Responsável pelo lead (troca direto no cabeçalho) */
export function OwnerSelect({ leadId, ownerId, team }: { leadId: string; ownerId: string | null; team: TeamMember[] }) {
  const [value, setValue] = React.useState(ownerId ?? "");
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="owner" className="text-[13px] text-muted-foreground">
        Responsável
      </label>
      <NativeSelect
        id="owner"
        value={value}
        className="h-8 w-auto text-[13px]"
        onChange={(e) => {
          const next = e.target.value;
          setValue(next);
          assignOwner(leadId, next || null).then((r) => (r.ok ? toast.success("Responsável atualizado") : toast.error(r.message ?? "Não deu certo.")));
        }}
      >
        <option value="">Ninguém</option>
        {team.map((t) => (
          <option key={t.user_id} value={t.user_id}>
            {t.display_name}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}

export function LeadActions({ lead, team, isAdmin }: { lead: Lead; team: TeamMember[]; isAdmin: boolean }) {
  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setEditOpen(true)}>
        <Pencil /> Editar dados
      </Button>
      <Dropdown>
        <DropdownTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Mais ações">
            <MoreHorizontal />
          </Button>
        </DropdownTrigger>
        <DropdownContent>
          <DropdownItem onSelect={() => setEditOpen(true)}>
            <Pencil /> Editar dados
          </DropdownItem>
          <DropdownSeparator />
          <DropdownItem destructive onSelect={() => setDeleteOpen(true)}>
            <Trash2 /> Excluir lead
          </DropdownItem>
        </DropdownContent>
      </Dropdown>
      {editOpen && <EditLeadSheet lead={lead} team={team} isAdmin={isAdmin} open={editOpen} onOpenChange={setEditOpen} />}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Excluir ${lead.name}?`}
        description="A ficha, a linha do tempo e o histórico de etapas serão apagados de vez. Use para cadastros duplicados ou pedido de exclusão de dados."
        confirmLabel={`Excluir ${lead.name}`}
        onConfirm={() => deleteLead(lead.id).then((r) => r && !r.ok && toast.error(r.message ?? "Não deu certo."))}
      />
    </>
  );
}

function EditLeadSheet({
  lead,
  team,
  isAdmin,
  open,
  onOpenChange,
}: {
  lead: Lead;
  team: TeamMember[];
  isAdmin: boolean;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [state, onSubmit, pending] = useFormAction<ActionState>(async (prev, fd) => {
    const r = await updateLead(lead.id, prev, fd);
    if (r.ok) {
      toast.success("Dados salvos");
      onOpenChange(false);
    }
    return r;
  }, {});
  const [phone, setPhone] = React.useState(formatPhone(lead.whatsapp));
  const [product, setProduct] = React.useState(lead.product_id ?? "");
  const e = state.errors ?? {};
  const formId = "editar-lead";

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Editar dados"
      description={lead.name}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={pending}>
            {pending ? "Salvando…" : "Salvar dados"}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate className="grid gap-5 px-5 py-5 sm:px-6">
        <Field label="Nome" htmlFor="ed-name" error={e.name} hint="Nome do negócio ou da pessoa de contato.">
          <Input id="ed-name" name="name" defaultValue={lead.name} aria-invalid={!!e.name} />
        </Field>
        <Field label="Negócio" htmlFor="ed-business" optional>
          <Input id="ed-business" name="business_name" defaultValue={lead.business_name ?? ""} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="WhatsApp" htmlFor="ed-whatsapp" error={e.whatsapp} optional>
            <Input id="ed-whatsapp" name="whatsapp" type="tel" inputMode="tel" value={phone} onChange={(ev) => setPhone(maskPhoneBR(ev.target.value))} aria-invalid={!!e.whatsapp} />
          </Field>
          <Field label="E-mail" htmlFor="ed-email" error={e.email} optional>
            <Input id="ed-email" name="email" type="email" defaultValue={lead.email ?? ""} aria-invalid={!!e.email} />
          </Field>
          <Field label="Instagram" htmlFor="ed-instagram" optional>
            <Input id="ed-instagram" name="instagram" autoCapitalize="none" defaultValue={lead.instagram ?? ""} />
          </Field>
          <Field label="Região" htmlFor="ed-region" optional>
            <NativeSelect id="ed-region" name="city_region" defaultValue={lead.city_region ?? ""}>
              <option value="">Não informada</option>
              {lead.city_region && !(REGIONS as readonly string[]).includes(lead.city_region) && <option value={lead.city_region}>{lead.city_region}</option>}
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <Field label="Endereço" htmlFor="ed-address" optional>
          <Input id="ed-address" name="address" defaultValue={lead.address ?? ""} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Site atual" htmlFor="ed-site" optional>
            <Input id="ed-site" name="website_url" inputMode="url" defaultValue={lead.website_url ?? ""} />
          </Field>
          <Field label="Link da prévia" htmlFor="ed-preview" optional>
            <Input id="ed-preview" name="preview_url" inputMode="url" defaultValue={lead.preview_url ?? ""} />
          </Field>
          <Field label="Produto" htmlFor="ed-product" hint="Mudar o produto recalcula a nota de encaixe.">
            <NativeSelect id="ed-product" name="product_id" value={product} onChange={(ev) => setProduct(ev.target.value)}>
              <option value="">Sem produto</option>
              {Object.entries(PRODUCT_META).map(([id, m]) => (
                <option key={id} value={id}>
                  {m.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Segmento" htmlFor="ed-segment" optional>
            <NativeSelect key={product} id="ed-segment" name="segment" defaultValue={lead.product_id === product ? (lead.segment ?? "") : ""}>
              <option value="">Nenhum</option>
              {product &&
                segmentsOf(product as ProductId).map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
            </NativeSelect>
          </Field>
          <Field label="Origem" htmlFor="ed-source">
            <NativeSelect id="ed-source" name="source" defaultValue={lead.source}>
              {SOURCES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          {isAdmin ? (
            <Field label="Responsável" htmlFor="ed-owner">
              <NativeSelect id="ed-owner" name="owner_id" defaultValue={lead.owner_id ?? ""}>
                <option value="">Ninguém</option>
                {team.map((t) => (
                  <option key={t.user_id} value={t.user_id}>
                    {t.display_name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          ) : (
            <input type="hidden" name="owner_id" value={lead.owner_id ?? ""} />
          )}
        </div>
        {state.message && !state.ok && (
          <p role="alert" className="rounded-lg bg-negative-soft px-3 py-2 text-[13px] text-negative">
            {state.message}
          </p>
        )}
      </form>
    </Sheet>
  );
}
