import { M as mergeAttributes, a as Mark } from "./@tiptap/core+[...].mjs";
var src_default = Mark.create({
	name: "superscript",
	addOptions() {
		return { HTMLAttributes: {} };
	},
	parseHTML() {
		return [{ tag: "sup" }, {
			style: "vertical-align",
			getAttrs(value) {
				if (value !== "super") return false;
				return null;
			}
		}];
	},
	renderHTML({ HTMLAttributes }) {
		return [
			"sup",
			mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
			0
		];
	},
	addCommands() {
		return {
			setSuperscript: () => ({ commands }) => {
				return commands.setMark(this.name);
			},
			toggleSuperscript: () => ({ commands }) => {
				return commands.toggleMark(this.name);
			},
			unsetSuperscript: () => ({ commands }) => {
				return commands.unsetMark(this.name);
			}
		};
	},
	addKeyboardShortcuts() {
		return { "Mod-.": () => this.editor.commands.toggleSuperscript() };
	}
});
//#endregion
export { src_default as t };
