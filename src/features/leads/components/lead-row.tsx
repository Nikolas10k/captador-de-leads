"use client";
import * as React from "react";
import Link from "next/link";
import { Check, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { leadWaLink } from "@/lib/whatsapp";
import { completeNextAction } from "../actions";
import type { LeadCard } from "../queries";
import { FitBadge, ProductTag, StageTag } from "./lead-badges";

/** Linha de lead usada nas listas de trabalho (Hoje, Leads) */
export function LeadRow({
  lead,
  context,
  showReason,
  withDone,
  owner,
}: {
  lead: LeadCard;
  context?: React.ReactNode;
  showReason?: boolean;
  withDone?: boolean;
  owner?: string;
}) {
  const [pending, start] = React.useTransition();
  return (
    <li className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40 sm:px-5">
      <Avatar name={lead.name} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link href={`/painel/leads/${lead.id}`} prefetch className="truncate text-sm font-medium hover:underline hover:underline-offset-4">
            {lead.name}
          </Link>
          <FitBadge score={lead.score} temperature={lead.temperature} />
          <ProductTag product={lead.product_id} segment={lead.segment} className="hidden sm:inline-flex" />
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          {context ?? <StageTag stage={lead.stage_id} />}
          {showReason && lead.fit_reasons[0] && <span className="truncate">{lead.fit_reasons[0]}</span>}
          {lead.city_region && <span className="hidden truncate md:inline">{lead.city_region}</span>}
          {owner && <span className="hidden md:inline">· {owner}</span>}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {withDone && (
          <Tooltip content="Marcar ação como feita">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Marcar ação de ${lead.name} como feita`}
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await completeNextAction(lead.id);
                  if (r.ok) toast.success("Ação concluída", { description: lead.name });
                  else toast.error(r.message ?? "Não deu certo agora.");
                })
              }
            >
              <Check />
            </Button>
          </Tooltip>
        )}
        {lead.whatsapp && (
          <Tooltip content="Abrir WhatsApp">
            <a
              href={leadWaLink(lead.whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`WhatsApp de ${lead.name}`}
              className="inline-flex size-8 items-center justify-center rounded-lg text-[#128c4a] transition-colors hover:bg-muted dark:text-[#3ccf7e]"
            >
              <MessageCircle className="size-4" />
            </a>
          </Tooltip>
        )}
      </div>
    </li>
  );
}
