"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { MessageCircle } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NativeSelect, Textarea } from "@/components/ui/input";
import { fillTemplate, leadWaLink } from "@/lib/whatsapp";
import { logWhatsAppSent } from "../actions";
import type { Lead, MessageTemplate } from "../queries";

type Props = {
  lead: Pick<Lead, "id" | "name" | "business_name" | "whatsapp" | "preview_url" | "monthly_value" | "stage_id">;
  templates: MessageTemplate[];
  seller: string;
  materialUrl: string | null;
};

export function WhatsAppComposer({ lead, templates, seller, materialUrl }: Props) {
  // Começa pelo modelo da etapa atual, se existir
  const initial = templates.find((t) => t.stage_id === lead.stage_id) ?? templates[0];
  const [templateId, setTemplateId] = React.useState(initial?.id ?? "");
  const template = templates.find((t) => t.id === templateId);
  const fill = React.useCallback(
    (body: string) => fillTemplate(body, lead, { vendedor: seller, material: materialUrl }),
    [lead, seller, materialUrl],
  );
  const [message, setMessage] = React.useState(initial ? fill(initial.body) : "");

  return (
    <Card id="whatsapp" className="scroll-mt-24">
      <CardHeader title="Mensagem no WhatsApp" description="Escolha o modelo, ajuste o texto e abra no WhatsApp. Fica registrado na linha do tempo." />
      <div className="grid gap-3 px-5 pb-5 pt-4">
        {!lead.whatsapp ? (
          <p className="text-sm text-muted-foreground">Cadastre o WhatsApp do lead em “Editar dados” para usar os modelos.</p>
        ) : (
          <>
            <div className="grid gap-1.5">
              <label htmlFor="wa-template" className="text-[13px] font-medium">
                Modelo
              </label>
              <NativeSelect
                id="wa-template"
                value={templateId}
                onChange={(e) => {
                  setTemplateId(e.target.value);
                  const t = templates.find((x) => x.id === e.target.value);
                  setMessage(t ? fill(t.body) : "");
                }}
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
                <option value="">Mensagem livre</option>
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="wa-message" className="text-[13px] font-medium">
                Mensagem
              </label>
              <Textarea id="wa-message" rows={7} value={message} onChange={(e) => setMessage(e.target.value)} />
              <p className="text-xs text-muted-foreground">
                Os textos ficam em{" "}
                <Link href="/painel/modelos" className="font-medium text-primary hover:underline">
                  Mensagens
                </Link>
                .
              </p>
            </div>
            <Button asChild className="bg-[#128c4a] text-white hover:bg-[#0d6e3a]">
              <a
                href={leadWaLink(lead.whatsapp, message)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  if (!message.trim()) return;
                  logWhatsAppSent(lead.id, template?.name ?? "Mensagem livre", message).then((r) => {
                    if (r.message) toast.success(r.message);
                  });
                }}
              >
                <MessageCircle /> Abrir no WhatsApp
              </a>
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}
