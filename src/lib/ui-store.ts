"use client";
import { create } from "zustand";

type UIState = {
  sidebarCollapsed: boolean;
  paletteOpen: boolean;
  newLeadOpen: boolean;
  passwordOpen: boolean;
  hydrate: () => void;
  toggleSidebar: () => void;
  setPaletteOpen: (v: boolean) => void;
  setNewLeadOpen: (v: boolean) => void;
  setPasswordOpen: (v: boolean) => void;
};

const KEY = "gv-comercial-sidebar";

/** Estado só de interface (dados vêm do servidor). */
export const useUI = create<UIState>((set, get) => ({
  sidebarCollapsed: false,
  paletteOpen: false,
  newLeadOpen: false,
  passwordOpen: false,
  hydrate: () => {
    try {
      set({ sidebarCollapsed: localStorage.getItem(KEY) === "1" });
    } catch {}
  },
  toggleSidebar: () => {
    const next = !get().sidebarCollapsed;
    set({ sidebarCollapsed: next });
    try {
      localStorage.setItem(KEY, next ? "1" : "0");
    } catch {}
  },
  setPaletteOpen: (v) => set({ paletteOpen: v }),
  setNewLeadOpen: (v) => set({ newLeadOpen: v }),
  setPasswordOpen: (v) => set({ passwordOpen: v }),
}));
