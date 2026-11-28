"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { NativeSelect } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PRODUCT_META } from "@/features/catalog/playbook";
import type { TeamMember } from "@/features/catalog/queries";
import type { LeadFilters } from "@/features/leads/queries";

export function PipelineFilters({ filters, team }: { filters: LeadFilters; team: TeamMember[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  const cls = (active: boolean) => cn("h-9 w-auto text-[13px]", active && "border-primary text-primary");
  return (
    <div className="flex flex-wrap gap-2">
      <NativeSelect aria-label="Produto" value={filters.produto ?? ""} onChange={(e) => set("produto", e.target.value)} className={cls(!!filters.produto)}>
        <option value="">Todos os produtos</option>
        {Object.entries(PRODUCT_META).map(([id, m]) => (
          <option key={id} value={id}>
            {m.short}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect aria-label="Responsável" value={filters.dono ?? ""} onChange={(e) => set("dono", e.target.value)} className={cls(!!filters.dono)}>
        <option value="">Toda a equipe</option>
        <option value="meus">Meus leads</option>
        {team.map((t) => (
          <option key={t.user_id} value={t.user_id}>
            {t.display_name}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}
