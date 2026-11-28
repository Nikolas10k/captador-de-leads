import { CalendarCheck, Columns3, LayoutDashboard, MessageSquareText, Package, Radar, Users, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
  shortcut: string[];
  mobile?: boolean;
}

export const NAV: NavItem[] = [
  { href: "/painel", label: "Hoje", short: "Hoje", icon: CalendarCheck, shortcut: ["G", "H"], mobile: true },
  { href: "/painel/buscar", label: "Encontrar clientes", short: "Encontrar", icon: Radar, shortcut: ["G", "E"], mobile: true },
  { href: "/painel/pipeline", label: "Pipeline", short: "Pipeline", icon: Columns3, shortcut: ["G", "P"], mobile: true },
  { href: "/painel/leads", label: "Leads", short: "Leads", icon: Users, shortcut: ["G", "L"] },
  { href: "/painel/dashboard", label: "Resultados", short: "Resultados", icon: LayoutDashboard, shortcut: ["G", "R"] },
  { href: "/painel/produtos", label: "Produtos", short: "Produtos", icon: Package, shortcut: ["G", "O"] },
  { href: "/painel/modelos", label: "Mensagens", short: "Mensagens", icon: MessageSquareText, shortcut: ["G", "M"] },
];

export function isActive(pathname: string, href: string) {
  return href === "/painel" ? pathname === "/painel" : pathname === href || pathname.startsWith(`${href}/`);
}
