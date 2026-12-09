import { create } from "zustand";

export type DialogName = "search" | "task" | "project" | null;

type UiState = {
  dialog: DialogName;
  navOpen: boolean;
  navCollapsed: boolean;
  taskProjectId: string;
  open: (dialog: DialogName, taskProjectId?: string) => void;
  close: () => void;
  setNavOpen: (open: boolean) => void;
  toggleNavCollapsed: () => void;
};

export const useUi = create<UiState>((set) => ({
  dialog: null,
  navOpen: false,
  navCollapsed: false,
  taskProjectId: "",
  open: (dialog, taskProjectId) => set({ dialog, taskProjectId: taskProjectId ?? "" }),
  close: () => set({ dialog: null }),
  setNavOpen: (navOpen) => set({ navOpen }),
  toggleNavCollapsed: () => set((state) => ({ navCollapsed: !state.navCollapsed })),
}));
