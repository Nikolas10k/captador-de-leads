import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, AtSign, ExternalLink, Globe, MapPin, MessageCircle, Star } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDateTime, formatPhone, instagramUrl } from "@/lib/format";
import { leadWaLink } from "@/lib/whatsapp";
import { siteConfig } from "@/config/site";
import { requireMember } from "@/features/auth/session";
import { getCatalog } from "@/features/catalog/queries";
import { crossSell } from "@/features/catalog/fit";
import { segmentByKey, type ProductId } from "@/features/catalog/playbook";
import { getLead } from "@/features/leads/queries";
import { addInteraction } from "@/features/leads/actions";
import { SOURCE_LABEL, type SourceId } from "@/features/leads/options";
import { FitBadge, ProductTag, StageTag } from "@/features/leads/components/lead-badges";
import { NextStepCard } from "@/features/leads/components/next-step-card";
import { ResponseTestCard } from "@/features/leads/components/response-test-card";
import { DiscoveryCard } from "@/features/leads/components/discovery-card";
import { ProposalCard } from "@/features/leads/components/proposal-card";
import { PlaybookCard } from "@/features/leads/components/playbook-card";
import { WhatsAppComposer } from "@/features/leads/components/whatsapp-composer";
import { InteractionForm } from "@/features/leads/components/interaction-form";
import { Timeline } from "@/features/leads/components/timeline";
import { LeadActions, OwnerSelect } from "@/features/leads/components/lead-actions";

export const metadata = { title: "Lead" };

export default function LeadPage({ params }: PageProps<"/painel/leads/[id]">) {
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/painel/leads" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Leads
      </Link>
      <Suspense fallback={<LeadSkeleton />}>
        <LeadContent params={params} />
      </Suspense>
    </div>
  );
}

async function LeadContent({ params }: { params: PageProps<"/painel/leads/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [data, catalog, me] = await Promise.all([getLead(id), getCatalog(), requireMember()]);
  if (!data) notFound();
  const { lead, interactions, templates } = data;

  const product = lead.product_id as ProductId | null;
  const plans = catalog.products.find((p) => p.id === product)?.plans ?? [];
  const seg = segmentByKey(lead.segment);
  const people = Object.fromEntries(catalog.team.map((t) => [t.user_id, t.display_name]));
  const materialUrl = seg?.material ? `${siteConfig.url}${seg.material.href}` : null;
  const others = product
    ? crossSell(
        { name: lead.business_name ?? lead.name, category: lead.google_category, reviews: lead.google_reviews, rating: lead.google_rating, phone: lead.whatsapp, website: lead.website_url },
        product,
        lead.segment,
      )
    : [];

  return (
    <div className="flex flex-col gap-6">
      {/* Cabeçalho */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 gap-4">
          <Avatar name={lead.name} className="size-12 text-sm" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <ProductTag product={lead.product_id} segment={lead.segment} />
              <FitBadge score={lead.score} temperature={lead.temperature} />
              <StageTag stage={lead.stage_id} />
            </div>
            <h1 className="mt-1.5 text-[22px] font-semibold tracking-tight sm:text-2xl">{lead.name}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {[lead.business_name !== lead.name && lead.business_name, lead.google_category, lead.city_region].filter(Boolean).join(" · ") || "Sem detalhes"}
            </p>
            <QuickLinks lead={lead} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OwnerSelect leadId={lead.id} ownerId={lead.owner_id} team={catalog.team} />
          <LeadActions lead={lead} team={catalog.team} isAdmin={me.role === "admin"} />
        </div>
      </header>

      {lead.fit_reasons.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {lead.fit_reasons.map((r) => (
            <span key={r} className="rounded-full border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground">
              {r}
            </span>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <NextStepCard lead={lead} plans={plans} />
          {product && ["agente", "social"].includes(product) && ["novo", "contato_feito"].includes(lead.stage_id) && (
            <ResponseTestCard leadId={lead.id} whatsapp={lead.whatsapp} sentAt={lead.response_test_sent_at} repliedAt={lead.response_test_replied_at} />
          )}
          {product && (
            <DiscoveryCard
              leadId={lead.id}
              product={product}
              segment={lead.segment}
              discovery={(lead.discovery ?? {}) as Record<string, string>}
              plans={plans}
              planId={lead.plan_id}
            />
          )}
          <Card>
            <CardHeader title="Linha do tempo" />
            <div className="grid gap-5 px-5 pb-5 pt-4">
              <InteractionForm action={addInteraction.bind(null, lead.id)} />
              <Timeline interactions={interactions} createdAt={lead.created_at} people={people} />
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <WhatsAppComposer lead={lead} templates={templates} seller={me.name.split(" ")[0]} materialUrl={materialUrl} />
          <ProposalCard
            key={`${lead.plan_id}-${lead.monthly_value}`}
            leadId={lead.id}
            plans={plans}
            planId={lead.plan_id}
            setup={lead.setup_value}
            monthly={lead.monthly_value}
            locked={lead.stage_id === "ganho"}
          />
          {product && <PlaybookCard product={product} segment={lead.segment} crossSell={others} />}
          <DetailsCard lead={lead} />
        </div>
      </div>
    </div>
  );
}

function QuickLinks({ lead }: { lead: NonNullable<Awaited<ReturnType<typeof getLead>>>["lead"] }) {
  const links = [
    lead.whatsapp && { href: leadWaLink(lead.whatsapp), label: formatPhone(lead.whatsapp), icon: MessageCircle },
    lead.instagram && { href: instagramUrl(lead.instagram)!, label: lead.instagram, icon: AtSign },
    lead.website_url && { href: lead.website_url, label: "Site", icon: Globe },
    lead.google_maps_url && { href: lead.google_maps_url, label: "Google Maps", icon: MapPin },
    lead.preview_url && { href: lead.preview_url, label: "Prévia", icon: ExternalLink },
  ].filter(Boolean) as { href: string; label: string; icon: typeof Globe }[];
  if (links.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
      {links.map((l) => (
        <li key={l.href}>
          <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
            <l.icon className="size-3.5" />
            {l.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-[13px]">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-right">{children || "—"}</dd>
    </div>
  );
}

function DetailsCard({ lead }: { lead: NonNullable<Awaited<ReturnType<typeof getLead>>>["lead"] }) {
  return (
    <Card>
      <CardHeader title="Dados" />
      <dl className="divide-y divide-border px-5 pb-3 pt-2">
        <Row label="Origem">{SOURCE_LABEL[lead.source as SourceId] ?? lead.source}</Row>
        {lead.google_rating != null && (
          <Row label="Google">
            <span className="inline-flex items-center gap-1">
              <Star className="size-3.5" /> {String(lead.google_rating).replace(".", ",")} · {lead.google_reviews} avaliações
            </span>
          </Row>
        )}
        <Row label="Site próprio">{lead.has_own_site == null ? "Não sabemos" : lead.has_own_site ? "Tem" : "Não tem"}</Row>
        {lead.address && <Row label="Endereço">{lead.address}</Row>}
        {lead.email && <Row label="E-mail">{lead.email}</Row>}
        <Row label="Chegou em">{formatDateTime(lead.created_at)}</Row>
        {lead.first_contact_at && <Row label="Primeiro contato">{formatDateTime(lead.first_contact_at)}</Row>}
        {lead.won_at && (
          <Row label="Fechado em">
            {formatDateTime(lead.won_at)}
            {lead.monthly_value != null && ` · ${formatCurrency(lead.monthly_value)}/mês`}
          </Row>
        )}
        {lead.gestao_contrato_id && <Row label="Givance Gestão">Contrato registrado</Row>}
      </dl>
    </Card>
  );
}

function LeadSkeleton() {
  return (
    <div>
      <div className="flex gap-4">
        <Skeleton className="size-12 rounded-full" />
        <div className="grid gap-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-7 w-72" />
        </div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}
