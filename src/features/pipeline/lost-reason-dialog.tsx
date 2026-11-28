"use client";
import * as React from "react";
import { Modal } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { LOST_REASONS } from "@/features/leads/options";

type Props = {
  open: boolean;
  leadName: string;
  pending?: boolean;
  error?: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
};

export function LostReasonDialog({ open, leadName, pending, error, onConfirm, onCancel }: Props) {
  const [reason, setReason] = React.useState("");
  const [localError, setLocalError] = React.useState<string>();
  const shown = localError ?? error;

  return (
    <Modal
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          setReason("");
          setLocalError(undefined);
          onCancel();
        }
      }}
      title={`Marcar ${leadName} como perdido`}
      description="O motivo fica na linha do tempo e entra nos resultados."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!reason.trim()) {
            setLocalError("Conte o motivo da perda. Isso ajuda a melhorar as próximas abordagens.");
            return;
          }
          onConfirm(reason.trim());
        }}
        className="grid gap-4"
      >
        <div className="flex flex-wrap gap-1.5">
          {LOST_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setReason(r);
                setLocalError(undefined);
              }}
              className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
            >
              {r}
            </button>
          ))}
        </div>
        <Field label="Motivo" htmlFor="lost-reason" error={shown}>
          <Textarea
            id="lost-reason"
            value={reason}
            maxLength={500}
            rows={3}
            onChange={(e) => {
              setReason(e.target.value);
              if (e.target.value.trim()) setLocalError(undefined);
            }}
            aria-invalid={!!shown}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            Voltar
          </Button>
          <Button type="submit" variant="destructive" disabled={pending}>
            {pending ? "Salvando…" : "Marcar como perdido"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
