import * as React from "react";
import { Boxes } from "lucide-react";
import { SISTEMA_ICONS } from "@/lib/icons";

/** Renderiza o ícone de um sistema pelo nome salvo no banco. */
export function SistemaIcon({ name, className }: { name: string; className?: string }) {
  return React.createElement(SISTEMA_ICONS[name] ?? Boxes, { className, "aria-hidden": true });
}
