"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Plus, Search } from "lucide-react";
import { motion } from "framer-motion";
import { NAV, isActive } from "./nav";
import { LogoMark } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { useUI } from "@/lib/ui-store";
import { cn } from "@/lib/utils";

export function MobileTopbar() {
  const setPalette = useUI((s) => s.setPaletteOpen);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-sm md:hidden">
      <Link href="/painel" className="flex items-center gap-2">
        <LogoMark className="size-6" />
        <span className="text-[15px] font-semibold tracking-tight">Givance Comercial</span>
      </Link>
      <div className="flex items-center gap-1">
        <button
          onClick={() => setPalette(true)}
          aria-label="Buscar"
          className="inline-flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Search className="size-[18px]" />
        </button>
        <ThemeToggle side="bottom" className="size-10" />
      </div>
    </header>
  );
}

export function MobileBottomNav() {
  return (
    <React.Suspense fallback={<BottomNavList pathname="" />}>
      <BottomNavWithPath />
    </React.Suspense>
  );
}

function BottomNavWithPath() {
  return <BottomNavList pathname={usePathname()} />;
}

function BottomNavList({ pathname }: { pathname: string }) {
  const openNovo = useUI((s) => s.setNewLeadOpen);
  const setPalette = useUI((s) => s.setPaletteOpen);
  const main = NAV.filter((n) => n.mobile);
  const items = [main[0], main[1], null, main[2], "mais" as const];
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-center">
        {items.map((item) =>
          item === "mais" ? (
            <button
              key="mais"
              onClick={() => setPalette(true)}
              className="flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground"
            >
              <Menu className="size-5" />
              Mais
            </button>
          ) : item === null ? (
            <div key="novo" className="flex justify-center">
              <button
                onClick={() => openNovo(true)}
                aria-label="Novo lead"
                className="inline-flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md transition-transform active:scale-95"
              >
                <Plus className="size-5" />
              </button>
            </div>
          ) : (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              className={cn(
                "relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium",
                isActive(pathname, item.href) ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {isActive(pathname, item.href) && <motion.span layoutId="mobile-active" className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />}
              <item.icon className={cn("size-5", isActive(pathname, item.href) && "text-primary")} />
              {item.short}
            </Link>
          ),
        )}
      </div>
    </nav>
  );
}
