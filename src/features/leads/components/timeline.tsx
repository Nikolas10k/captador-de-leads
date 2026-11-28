import { Bot, MessageCircle, NotebookPen, Phone, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/format";
import { INTERACTION_LABEL, type InteractionType } from "../options";
import type { Interaction } from "../queries";

const ICON: Record<InteractionType, typeof Bot> = {
  whatsapp: MessageCircle,
  ligacao: Phone,
  reuniao: Users,
  nota: NotebookPen,
  sistema: Bot,
};

export function Timeline({ interactions, createdAt, people }: { interactions: Interaction[]; createdAt: string; people: Record<string, string> }) {
  return (
    <ol className="relative grid gap-4 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-border">
      {interactions.map((i) => {
        const Icon = ICON[i.type as InteractionType] ?? NotebookPen;
        const system = i.type === "sistema";
        return (
          <li key={i.id} className="relative flex gap-3">
            <span
              className={cn(
                "relative z-10 inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-card",
                system ? "text-subtle-foreground" : "text-primary",
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{INTERACTION_LABEL[i.type as InteractionType] ?? i.type}</span>
                {" · "}
                {formatDateTime(i.occurred_at)}
                {i.created_by && people[i.created_by] && <> · {people[i.created_by]}</>}
              </p>
              <p className={cn("mt-0.5 whitespace-pre-line break-words text-[13px]", system && "text-muted-foreground")}>{i.content}</p>
            </div>
          </li>
        );
      })}
      <li className="relative flex gap-3">
        <span className="relative z-10 inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-dashed border-border-strong bg-card" />
        <p className="pt-1 text-xs text-muted-foreground">Lead criado · {formatDateTime(createdAt)}</p>
      </li>
    </ol>
  );
}
