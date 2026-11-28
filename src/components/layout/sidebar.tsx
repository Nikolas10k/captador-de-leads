"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { KeyRound, LogOut, PanelLeftClose, PanelLeftOpen, Plus, Search } from "lucide-react";
import { Logo } from "./logo";
import { NAV, isActive } from "./nav";
import { ThemeToggle } from "./theme-toggle";
import { Tooltip } from "@/components/ui/tooltip";
import { Shortcut } from "@/components/ui/kbd";
import { useUI } from "@/lib/ui-store";
import { cn } from "@/lib/utils";
import { signOut } from "@/features/auth/actions";

export type ShellMember = { name: string; email: string; role: string };

export function Sidebar({ member }: { member: ShellMember | null }) {
  const collapsed = useUI((s) => s.sidebarCollapsed);
  const toggle = useUI((s) => s.toggleSidebar);
  const openNovo = useUI((s) => s.setNewLeadOpen);
  const setPalette = useUI((s) => s.setPaletteOpen);
  const setPassword = useUI((s) => s.setPasswordOpen);

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 68 : 244 }}
      transition={{ type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.25 }}
      className="sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-r border-border bg-card/60 md:flex"
    >
      <div className={cn("flex h-16 items-center", collapsed ? "justify-center px-0" : "px-4")}>
        <Link href="/painel" className="rounded-lg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
          <Logo collapsed={collapsed} />
        </Link>
      </div>

      <div className="flex flex-col gap-2 px-3">
        <Tooltip content="Novo lead" shortcut={["N"]} side="right">
          <button
            onClick={() => openNovo(true)}
            className={cn(
              "group inline-flex h-9 items-center gap-2 rounded-lg bg-primary text-[13px] font-medium text-primary-foreground shadow-xs transition-[background-color,transform] hover:bg-primary-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
              collapsed ? "w-full justify-center" : "px-3",
            )}
          >
            <Plus className="size-4" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">Novo lead</span>
                <kbd className="rounded border border-white/25 px-1 text-[11px] font-medium text-primary-foreground/80">N</kbd>
              </>
            )}
          </button>
        </Tooltip>
        <Tooltip content="Buscar e comandos" shortcut={["Ctrl", "K"]} side="right">
          <button
            onClick={() => setPalette(true)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card text-[13px] text-muted-foreground shadow-xs transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
              collapsed ? "w-full justify-center" : "px-3",
            )}
          >
            <Search className="size-4" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">Buscar…</span>
                <Shortcut keys={["⌘", "K"]} />
              </>
            )}
          </button>
        </Tooltip>
      </div>

      <React.Suspense fallback={<NavList pathname="" collapsed={collapsed} />}>
        <NavWithPath collapsed={collapsed} />
      </React.Suspense>

      <div className={cn("flex flex-col gap-1 border-t border-border p-3", collapsed && "items-center")}>
        {!collapsed && member && (
          <div className="mb-1 min-w-0 px-1">
            <p className="truncate text-[13px] font-medium">
              {member.name}
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">{member.role === "admin" ? "· admin" : "· vendas"}</span>
            </p>
            <p className="truncate text-xs text-muted-foreground">{member.email}</p>
          </div>
        )}
        <div className={cn("flex items-center gap-1", collapsed ? "flex-col" : "justify-between")}>
          <ThemeToggle />
          <Tooltip content="Trocar senha" side="right">
            <button
              onClick={() => setPassword(true)}
              aria-label="Trocar senha"
              className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <KeyRound className="size-4" />
            </button>
          </Tooltip>
          <form action={signOut}>
            <Tooltip content="Sair" side="right">
              <button
                type="submit"
                aria-label="Sair"
                className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                <LogOut className="size-4" />
              </button>
            </Tooltip>
          </form>
          <Tooltip content={collapsed ? "Expandir menu" : "Recolher menu"} shortcut={["["]} side="right">
            <button
              onClick={toggle}
              aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
              className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            </button>
          </Tooltip>
        </div>
      </div>
    </motion.aside>
  );
}

function NavWithPath({ collapsed }: { collapsed: boolean }) {
  return <NavList pathname={usePathname()} collapsed={collapsed} />;
}

function NavList({ pathname, collapsed }: { pathname: string; collapsed: boolean }) {
  return (
    <nav className="mt-5 flex flex-1 flex-col gap-0.5 px-3" aria-label="Principal">
      {!collapsed && <p className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-subtle-foreground">Menu</p>}
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Tooltip key={item.href} content={item.label} shortcut={item.shortcut} side="right">
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-9 items-center gap-2.5 rounded-lg text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                collapsed ? "justify-center" : "px-2.5",
                active ? "text-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
              )}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  className="absolute inset-0 rounded-lg border border-border bg-muted"
                  transition={{ type: "spring", bounce: 0.12, duration: 0.35 }}
                />
              )}
              <item.icon className={cn("relative size-4", active && "text-primary")} />
              {!collapsed && <span className="relative">{item.label}</span>}
            </Link>
          </Tooltip>
        );
      })}
    </nav>
  );
}
