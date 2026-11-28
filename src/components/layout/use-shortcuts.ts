"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useUI } from "@/lib/ui-store";
import { NAV } from "./nav";

function isTyping(e: KeyboardEvent) {
  const el = e.target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

/** Atalhos globais: ⌘/Ctrl+K, N, /, [ e G + letra para navegar. */
export function useGlobalShortcuts() {
  const router = useRouter();
  React.useEffect(() => {
    let gPressedAt = 0;
    const dests = Object.fromEntries(NAV.map((n) => [n.shortcut[1].toLowerCase(), n.href]));
    const onKey = (e: KeyboardEvent) => {
      const ui = useUI.getState();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ui.setPaletteOpen(!ui.paletteOpen);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e)) return;
      if (ui.paletteOpen || ui.newLeadOpen) return;
      if (document.querySelector("[role=dialog],[role=alertdialog]")) return;

      const k = e.key.toLowerCase();
      if (Date.now() - gPressedAt < 900) {
        gPressedAt = 0;
        const dest = dests[k];
        if (dest) {
          e.preventDefault();
          router.push(dest);
        }
        return;
      }
      if (k === "g") {
        gPressedAt = Date.now();
        return;
      }
      if (k === "n") {
        e.preventDefault();
        ui.setNewLeadOpen(true);
      } else if (e.key === "/") {
        e.preventDefault();
        const search = document.querySelector<HTMLInputElement>("[data-search-input]");
        if (search) search.focus();
        else ui.setPaletteOpen(true);
      } else if (e.key === "[") {
        ui.toggleSidebar();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
}
