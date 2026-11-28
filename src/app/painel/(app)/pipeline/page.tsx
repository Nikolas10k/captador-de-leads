import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { getCatalog } from "@/features/catalog/queries";
import { getPipelineLeads, parseLeadFilters } from "@/features/leads/queries";
import { KanbanBoard } from "@/features/pipeline/kanban-board";
import { PipelineFilters } from "@/features/pipeline/pipeline-filters";

export const metadata = { title: "Pipeline" };

export default function PipelinePage({ searchParams }: PageProps<"/painel/pipeline">) {
  return (
    <div>
      <PageHeader title="Pipeline" description="Arraste os cartões entre as etapas. No celular, segure o cartão ou use a lista." />
      <Suspense fallback={<PipelineSkeleton />}>
        <PipelineContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PipelineContent({ searchParams }: { searchParams: PageProps<"/painel/pipeline">["searchParams"] }) {
  const filters = parseLeadFilters(await searchParams);
  const [leads, catalog] = await Promise.all([getPipelineLeads(filters), getCatalog()]);
  return (
    <div className="flex flex-col gap-4">
      <PipelineFilters filters={filters} team={catalog.team} />
      <KanbanBoard initialLeads={leads} catalog={catalog} />
    </div>
  );
}

function PipelineSkeleton() {
  return (
    <div className="flex gap-3 overflow-hidden">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-96 w-[296px] shrink-0 rounded-xl" />
      ))}
    </div>
  );
}
