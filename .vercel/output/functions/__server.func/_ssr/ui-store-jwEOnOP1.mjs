import { t as create } from "../_libs/zustand.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ui-store-jwEOnOP1.js
var useUi = create((set) => ({
	dialog: null,
	navOpen: false,
	navCollapsed: false,
	taskProjectId: "",
	open: (dialog, taskProjectId) => set({
		dialog,
		taskProjectId: taskProjectId ?? ""
	}),
	close: () => set({ dialog: null }),
	setNavOpen: (navOpen) => set({ navOpen }),
	toggleNavCollapsed: () => set((state) => ({ navCollapsed: !state.navCollapsed }))
}));
//#endregion
export { useUi as t };
