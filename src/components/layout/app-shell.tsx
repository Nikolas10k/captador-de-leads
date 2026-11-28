"use client";
import * as React from "react";
import { Sidebar, type ShellMember } from "./sidebar";
import { MobileBottomNav, MobileTopbar } from "./mobile-nav";
import { CommandPalette } from "./command-palette";
import { useGlobalShortcuts } from "./use-shortcuts";
import { useUI } from "@/lib/ui-store";
import { PasswordDialog } from "@/features/auth/password-dialog";
import { NewLeadSheet } from "@/features/leads/components/new-lead-sheet";
import type { Catalog } from "@/features/catalog/queries";

export function AppShell({ member, catalog, children }: { member: ShellMember & { id: string }; catalog: Catalog; children: React.ReactNode }) {
  const hydrate = useUI((s) => s.hydrate);
  useGlobalShortcuts();
  React.useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <div className="flex min-h-dvh">
      <Sidebar member={member} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopbar />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-12 md:pt-8 lg:px-8">{children}</main>
      </div>
      <MobileBottomNav />
      <CommandPalette />
      <PasswordDialog />
      <NewLeadSheet catalog={catalog} memberId={member.id} isAdmin={member.role === "admin"} />
    </div>
  );
}

/** Esqueleto enquanto a sessão carrega (mantém o layout estável) */
export function ShellSkeleton() {
  return (
    <div className="flex min-h-dvh">
      <aside className="hidden h-dvh w-[244px] shrink-0 border-r border-border bg-card/60 md:block" />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pt-8 sm:px-6 lg:px-8">
        <div className="skeleton h-8 w-48 rounded-md" />
        <div className="skeleton mt-3 h-4 w-80 rounded-md" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-28 rounded-xl" />
          ))}
        </div>
      </main>
    </div>
  );
}
