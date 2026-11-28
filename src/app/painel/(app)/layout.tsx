import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell, ShellSkeleton } from "@/components/layout/app-shell";
import { getMember } from "@/features/auth/session";
import { getCatalog } from "@/features/catalog/queries";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s · Givance Comercial" },
  robots: { index: false, follow: false },
};

export default function PanelLayout({ children }: LayoutProps<"/painel">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const member = await getMember();
  if (!member) redirect("/painel/login?erro=sem-acesso");
  const catalog = await getCatalog();
  return (
    <AppShell member={member} catalog={catalog}>
      {children}
    </AppShell>
  );
}
