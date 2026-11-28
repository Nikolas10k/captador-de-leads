"use client";
import * as React from "react";
import { toast } from "sonner";
import { Timer } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatDuration } from "@/lib/format";
import { leadWaLink } from "@/lib/whatsapp";
import { responseTest } from "../actions";

/**
 * Teste do roteiro: mandar uma mensagem como cliente e cronometrar a resposta.
 * O tempo vira o argumento da conversa ("vocês levaram 9 horas para responder").
 */
export function ResponseTestCard({
  leadId,
  whatsapp,
  sentAt,
  repliedAt,
}: {
  leadId: string;
  whatsapp: string | null;
  sentAt: string | null;
  repliedAt: string | null;
}) {
  const [pending, start] = React.useTransition();
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!sentAt || repliedAt) return;
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [sentAt, repliedAt]);

  const act = (step: "sent" | "replied" | "reset") =>
    start(async () => {
      const r = await responseTest(leadId, step);
      if (!r.ok) toast.error(r.message ?? "Não deu certo agora.");
      setNow(Date.now());
    });

  const elapsed = sentAt ? (repliedAt ? new Date(repliedAt).getTime() : now) - new Date(sentAt).getTime() : 0;
  const slow = elapsed > 30 * 60000;

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Timer className="size-4 text-muted-foreground" /> Teste de tempo de resposta
          </span>
        }
        description="Mande uma pergunta comum como se fosse cliente e marque quando responderem."
      />
      <div className="px-5 pb-5 pt-3">
        {!sentAt ? (
          <div className="flex flex-wrap gap-2">
            {whatsapp && (
              <Button variant="outline" asChild>
                <a href={leadWaLink(whatsapp, "Oi, boa noite! Vocês atendem amanhã? Queria saber valores.")} target="_blank" rel="noopener noreferrer">
                  Abrir WhatsApp como cliente
                </a>
              </Button>
            )}
            <Button disabled={pending} onClick={() => act("sent")}>
              Mandei a mensagem agora
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[13px] text-muted-foreground">{repliedAt ? "Responderam em" : "Sem resposta há"}</p>
              <p className={`tabular text-2xl font-semibold tracking-tight ${slow ? "text-negative" : "text-positive"}`}>{formatDuration(elapsed)}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Enviada {formatDateTime(sentAt)}</p>
            </div>
            <div className="flex gap-2">
              {!repliedAt && (
                <Button disabled={pending} onClick={() => act("replied")}>
                  Responderam agora
                </Button>
              )}
              <Button variant="ghost" disabled={pending} onClick={() => act("reset")}>
                Refazer
              </Button>
            </div>
          </div>
        )}
        {sentAt && slow && (
          <p className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-[13px]">
            Use na conversa: “mandei uma mensagem como cliente e levou {formatDuration(elapsed)} para alguém responder. Quantos clientes desistem nesse tempo?”
          </p>
        )}
      </div>
    </Card>
  );
}
