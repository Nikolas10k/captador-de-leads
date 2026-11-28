"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { Dialog } from "radix-ui";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTheme } from "next-themes";
import { ArrowRight, KeyRound, LogOut, Moon, Radar, Search, Sun, UserPlus } from "lucide-react";
import { useUI } from "@/lib/ui-store";
import { NAV } from "./nav";
import { Avatar } from "@/components/ui/avatar";
import { Shortcut } from "@/components/ui/kbd";
import { normalize } from "@/lib/utils";
import { STAGE_LABEL, type StageId } from "@/features/leads/options";
import { quickSearchLeads, type QuickLead } from "@/features/leads/actions";
import { signOut } from "@/features/auth/actions";

export function CommandPalette() {
  const open = useUI((s) => s.paletteOpen);
  const setOpen = useUI((s) => s.setPaletteOpen);
  const openNovo = useUI((s) => s.setNewLeadOpen);
  const setPassword = useUI((s) => s.setPasswordOpen);
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const reduce = useReducedMotion();
  const [query, setQuery] = React.useState("");
  const [leads, setLeads] = React.useState<QuickLead[]>([]);

  // Busca no servidor com atraso curto enquanto digita
  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    let alive = true;
    const t = setTimeout(() => {
      quickSearchLeads(q).then((r) => alive && setLeads(r));
    }, 180);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [query]);

  const visibleLeads = query.trim().length >= 2 ? leads : [];

  const run = (fn: () => void) => {
    setOpen(false);
    setQuery("");
    setTimeout(fn, 10);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setQuery("");
      }}
    >
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-black/25 dark:bg-black/55"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              />
            </Dialog.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 flex items-start justify-center px-3 pt-[12vh]">
              <Dialog.Content asChild forceMount>
                <motion.div
                  className="pointer-events-auto w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-elevated shadow-lg outline-none"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -6 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -6 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Dialog.Title className="sr-only">Buscar e executar comandos</Dialog.Title>
                  <Dialog.Description className="sr-only">Busque leads, navegue entre páginas ou crie registros.</Dialog.Description>
                  <Command
                    loop
                    shouldFilter
                    filter={(value, search, keywords) => {
                      if (value.startsWith("lead:")) return 1; // já filtrado no servidor
                      const hay = normalize([value, ...(keywords ?? [])].join(" "));
                      const terms = normalize(search).split(/\s+/).filter(Boolean);
                      return terms.every((t) => hay.includes(t)) ? 1 : 0;
                    }}
                    className="flex max-h-[min(70vh,520px)] flex-col"
                  >
                    <div className="flex items-center gap-2.5 border-b border-border px-4">
                      <Search className="size-4 shrink-0 text-muted-foreground" />
                      <Command.Input
                        value={query}
                        onValueChange={setQuery}
                        placeholder="Buscar lead, página ou ação…"
                        className="h-12 w-full bg-transparent text-[15px] outline-none placeholder:text-subtle-foreground"
                      />
                      <kbd className="hidden rounded border border-border px-1.5 text-[11px] text-muted-foreground sm:inline">Esc</kbd>
                    </div>
                    <Command.List className="scroll-py-2 overflow-y-auto p-2">
                      <Command.Empty className="px-3 py-10 text-center text-sm text-muted-foreground">Nada encontrado para “{query}”.</Command.Empty>

                      {visibleLeads.length > 0 && (
                        <Group heading="Leads">
                          {visibleLeads.map((l) => (
                            <Command.Item
                              key={l.id}
                              value={`lead:${l.id}`}
                              onSelect={() => run(() => router.push(`/painel/leads/${l.id}`))}
                              className="group flex h-11 cursor-default items-center gap-3 rounded-lg px-2.5 text-sm outline-none data-[selected=true]:bg-muted"
                            >
                              <Avatar name={l.name} className="size-7 text-[10px]" />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">{l.name}</span>
                                <span className="block truncate text-xs text-muted-foreground">
                                  {[l.product, l.region].filter(Boolean).join(" · ") || "Sem produto"}
                                </span>
                              </span>
                              <span className="text-xs text-muted-foreground">{STAGE_LABEL[l.stage as StageId]}</span>
                              <ArrowRight className="size-3.5 text-muted-foreground opacity-0 group-data-[selected=true]:opacity-100" />
                            </Command.Item>
                          ))}
                        </Group>
                      )}

                      <Group heading="Ações">
                        <Item onSelect={() => run(() => openNovo(true))} icon={<UserPlus />} shortcut={["N"]}>
                          Novo lead
                        </Item>
                        <Item onSelect={() => run(() => router.push("/painel/buscar"))} icon={<Radar />} keywords={["google", "maps", "prospectar"]}>
                          Encontrar clientes no Google Maps
                        </Item>
                        <Item
                          onSelect={() => run(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"))}
                          icon={resolvedTheme === "dark" ? <Sun /> : <Moon />}
                          keywords={["tema", "escuro", "claro", "dark", "light"]}
                        >
                          {resolvedTheme === "dark" ? "Usar tema claro" : "Usar tema escuro"}
                        </Item>
                        <Item onSelect={() => run(() => setPassword(true))} icon={<KeyRound />} keywords={["senha", "conta", "password"]}>
                          Trocar senha
                        </Item>
                        <Item onSelect={() => run(() => void signOut())} icon={<LogOut />} keywords={["sair", "logout", "deslogar"]}>
                          Sair
                        </Item>
                      </Group>

                      <Group heading="Navegar">
                        {NAV.map((n) => (
                          <Item key={n.href} onSelect={() => run(() => router.push(n.href))} icon={<n.icon />} shortcut={n.shortcut}>
                            {`Ir para ${n.label}`}
                          </Item>
                        ))}
                      </Group>
                    </Command.List>
                    <div className="hidden items-center gap-4 border-t border-border px-4 py-2 text-[11px] text-muted-foreground sm:flex">
                      <span className="flex items-center gap-1.5">
                        <Shortcut keys={["↑", "↓"]} /> navegar
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Shortcut keys={["↵"]} /> abrir
                      </span>
                      <span className="ml-auto">Givance Comercial</span>
                    </div>
                  </Command>
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

function Group({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <Command.Group
      heading={heading}
      className="mb-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-subtle-foreground"
    >
      {children}
    </Command.Group>
  );
}

function Item({
  children,
  icon,
  onSelect,
  shortcut,
  keywords,
}: {
  children: string;
  icon: React.ReactNode;
  onSelect: () => void;
  shortcut?: string[];
  keywords?: string[];
}) {
  return (
    <Command.Item
      value={children}
      keywords={keywords}
      onSelect={onSelect}
      className="flex h-10 cursor-default items-center gap-3 rounded-lg px-2.5 text-sm outline-none data-[selected=true]:bg-muted [&_svg]:size-4 [&_svg]:text-muted-foreground"
    >
      {icon}
      <span className="flex-1">{children}</span>
      {shortcut && <Shortcut keys={shortcut} />}
    </Command.Item>
  );
}
