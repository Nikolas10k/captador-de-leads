import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { placesConfigured } from "@/features/prospecting/google-places";
import { ProspectSearch } from "@/features/prospecting/prospect-search";

export const metadata = { title: "Encontrar clientes" };

export default function BuscarPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Encontrar clientes"
        description="Escolha o produto e o segmento: o sistema busca no Google Maps, dá a nota de encaixe e coloca no pipeline com o primeiro contato para hoje."
      />
      {placesConfigured() ? (
        <ProspectSearch />
      ) : (
        <Card>
          <EmptyState variant="busca" title="A busca no Google Maps ainda não foi ativada" description="Peça ao administrador para cadastrar a chave GOOGLE_PLACES_API_KEY na Vercel." />
        </Card>
      )}
    </div>
  );
}
