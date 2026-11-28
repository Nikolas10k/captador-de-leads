import { Suspense } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { TEMPLATE_PLACEHOLDERS } from "@/lib/whatsapp";
import { PRODUCT_IDS, PRODUCT_META, type ProductId } from "@/features/catalog/playbook";
import { getTemplates } from "@/features/leads/queries";
import { updateTemplate } from "@/features/leads/actions";
import { STAGE_LABEL, type StageId } from "@/features/leads/options";
import { ProductTag } from "@/features/leads/components/lead-badges";
import { TemplateEditor } from "@/features/templates/template-editor";

export const metadata = { title: "Mensagens" };

export default function TemplatesPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Mensagens"
        description={
          <>
            Modelos por produto. Na ficha, o modelo da etapa atual aparece primeiro. Campos: {TEMPLATE_PLACEHOLDERS.map((p) => (
              <code key={p} className="mx-0.5 rounded bg-muted px-1 text-xs">
                {p}
              </code>
            ))}
          </>
        }
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <TemplatesContent />
      </Suspense>
    </div>
  );
}

async function TemplatesContent() {
  const templates = await getTemplates();
  const groups: Array<{ key: ProductId | "geral"; items: typeof templates }> = [
    ...PRODUCT_IDS.map((p) => ({ key: p, items: templates.filter((t) => t.product_id === p) })),
    { key: "geral" as const, items: templates.filter((t) => !t.product_id) },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="grid gap-6">
      {groups.map((g) => (
        <Card key={g.key} className="overflow-hidden">
          <CardHeader
            title={g.key === "geral" ? "Para todos os produtos" : <ProductTag product={g.key} />}
            description={g.key === "geral" ? "Aparecem em qualquer lead." : `Aparecem nos leads de ${PRODUCT_META[g.key].name}.`}
            className="pb-3"
          />
          <div className="divide-y divide-border border-t border-border">
            {g.items.map((t) => (
              <TemplateEditor
                key={t.id}
                id={t.id}
                name={t.name}
                body={t.body}
                stageLabel={t.stage_id ? STAGE_LABEL[t.stage_id as StageId] : undefined}
                action={updateTemplate.bind(null, t.id)}
              />
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
