import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { serverNow } from "@/lib/format";
import { PageHeader } from "@/components/layout/page-header";
import { requireMember } from "@/features/auth/session";
import { getCatalog } from "@/features/catalog/queries";
import { countByAction, listLeads, parseLeadFilters } from "@/features/leads/queries";
import { LeadsView } from "@/features/leads/components/leads-view";

export const metadata = { title: "Leads" };

export default function LeadsPage({ searchParams }: PageProps<"/painel/leads">) {
  return (
    <Suspense fallback={<LeadsSkeleton />}>
      <LeadsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LeadsContent({ searchParams }: { searchParams: PageProps<"/painel/leads">["searchParams"] }) {
  const filters = parseLeadFilters(await searchParams);
  const [leads, counts, catalog, me] = await Promise.all([listLeads(filters), countByAction(filters), getCatalog(), requireMember()]);
  return (
    <>
      <PageHeader title="Leads" description={`${leads.length.toLocaleString("pt-BR")} ${leads.length === 1 ? "lead" : "leads"}${leads.length >= 1000 ? " (mostrando os primeiros 1.000)" : ""}`} />
      <LeadsView leads={leads} counts={counts} filters={filters} team={catalog.team} isAdmin={me.role === "admin"} now={serverNow()} />
    </>
  );
}

function LeadsSkeleton() {
  return (
    <div>
      <Skeleton className="h-8 w-32" />
      <Skeleton className="mt-8 h-9 w-full" />
      <div className="mt-4 grid gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-14 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
