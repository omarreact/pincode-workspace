import { o as __toESM } from "../_runtime.mjs";
import { f as require_jsx_runtime, p as require_react } from "../_libs/@radix-ui/react-avatar+[...].mjs";
import { B as ListOrdered, C as Redo2, Ct as AlignLeft, Et as AlignCenter, H as Link2, K as Italic, Tt as AlignJustify, V as ListChecks, d as Table2, dt as ChevronDown, et as FilePlus2, f as Superscript, h as Strikethrough, j as Minus, l as Trash2, m as Subscript, o as Undo2, ot as Code, q as Highlighter, rt as Download, s as Underline, w as Quote, wt as AlignRight, yt as Bold, z as List } from "../_libs/lucide-react.mjs";
import { i as useQueryClient, n as useQuery, t as useMutation } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { c as Page, f as cn, l as Select, n as Button } from "./ui-BVP0V5YP.mjs";
import { b as shortStamp, h as errText } from "./format-bIM7_chS.mjs";
import { Ct as saveNote, E as getNote, P as listNotes, v as deleteNote } from "./fns-B5jrXEDL.mjs";
import { n as useEditor, t as EditorContent } from "../_libs/fast-equals+tiptap__react.mjs";
import { a as TaskItem, o as TaskList } from "../_libs/tiptap__extension-list.mjs";
import { t as src_default } from "../_libs/@tiptap/extension-character-count+[...].mjs";
import { t as src_default$1 } from "../_libs/tiptap__starter-kit.mjs";
import { t as src_default$2 } from "../_libs/tiptap__extension-text-align.mjs";
import { n as TextStyle, t as Color } from "../_libs/tiptap__extension-text-style.mjs";
import { t as src_default$3 } from "../_libs/tiptap__extension-highlight.mjs";
import { t as src_default$4 } from "../_libs/tiptap__extension-placeholder.mjs";
import { i as TableRow, n as TableCell, r as TableHeader, t as Table } from "../_libs/@tiptap/extension-table+[...].mjs";
import { t as src_default$5 } from "../_libs/tiptap__extension-subscript.mjs";
import { t as src_default$6 } from "../_libs/tiptap__extension-superscript.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/notepad-Dl0xcckN.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/** Notepad exports: everything runs in the browser, nothing is uploaded. */
var PROSE_CSS = `
  body { font-family: Calibri, "Segoe UI", Arial, sans-serif; color: #111; line-height: 1.55; font-size: 11pt; }
  h1 { font-size: 22pt; margin: 18pt 0 8pt; } h2 { font-size: 16pt; margin: 14pt 0 6pt; } h3 { font-size: 13pt; margin: 12pt 0 4pt; }
  p { margin: 0 0 8pt; } ul, ol { margin: 0 0 8pt 20pt; padding: 0; }
  blockquote { margin: 8pt 0; padding: 2pt 12pt; border-left: 3px solid #bbb; color: #444; }
  code { font-family: Consolas, "Courier New", monospace; background: #f1f1f1; padding: 1px 4px; border-radius: 3px; }
  pre { background: #f4f4f4; padding: 10pt; border-radius: 4px; white-space: pre-wrap; } pre code { background: none; padding: 0; }
  table { border-collapse: collapse; width: 100%; margin: 8pt 0; } th, td { border: 1px solid #999; padding: 4pt 6pt; vertical-align: top; } th { background: #eee; }
  hr { border: 0; border-top: 1px solid #bbb; margin: 12pt 0; } mark { background: #fff3a3; } a { color: #0b57d0; }
  ul[data-type="taskList"] { list-style: none; margin-left: 0; } ul[data-type="taskList"] li { display: flex; gap: 6pt; }
`;
var safeName = (title) => (title.trim() || "Untitled note").replace(/[^\p{L}\p{N} ._-]+/gu, "").replace(/\s+/g, " ").trim().slice(0, 80) || "Untitled note";
function download(name, mime, data) {
	const url = URL.createObjectURL(new Blob([data], { type: mime }));
	const a = document.createElement("a");
	a.href = url;
	a.download = name;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 3e4);
}
var esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function fullHtml(title, html) {
	return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title || "Untitled note")}</title><style>body{max-width:780px;margin:32px auto;padding:0 16px}${PROSE_CSS}</style></head><body>${title ? `<h1>${esc(title)}</h1>` : ""}${html}</body></html>`;
}
/** A Word-compatible document (.doc). Word, LibreOffice and Google Docs open it. */
function wordDoc(title, html) {
	return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(title || "Untitled note")}</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--><style>${PROSE_CSS}</style></head><body>${title ? `<h1>${esc(title)}</h1>` : ""}${html}</body></html>`;
}
async function toMarkdown(title, html) {
	const [{ default: Turndown }, gfm] = await Promise.all([import("../_libs/turndown.mjs").then((n) => n.t), import("../_libs/turndown-plugin-gfm.mjs").then((n) => n.t)]);
	const td = new Turndown({
		headingStyle: "atx",
		codeBlockStyle: "fenced",
		bulletListMarker: "-",
		emDelimiter: "*"
	});
	td.use(gfm.gfm);
	td.addRule("taskItem", {
		filter: (node) => node.nodeName === "LI" && node.getAttribute("data-type") === "taskItem",
		replacement: (content, node) => {
			return `- [${node.getAttribute("data-checked") === "true" ? "x" : " "}] ${content.trim()}\n`;
		}
	});
	td.addRule("mark", {
		filter: "mark",
		replacement: (c) => `==${c}==`
	});
	const body = td.turndown(html).trim();
	return (title.trim() ? `# ${title.trim()}\n\n` : "") + body + "\n";
}
async function toPdf(title, html) {
	const { default: html2pdf } = await import("../_libs/html2pdf.js.mjs").then((n) => /* @__PURE__ */ __toESM(n.t()));
	const host = document.createElement("div");
	host.style.cssText = "position:fixed;left:-10000px;top:0;width:794px;background:#fff;padding:0";
	host.innerHTML = `<style>${PROSE_CSS}</style><div style="padding:0 8px">${title ? `<h1>${esc(title)}</h1>` : ""}${html}</div>`;
	document.body.appendChild(host);
	try {
		await html2pdf().set({
			margin: [
				16,
				16,
				16,
				16
			],
			filename: `${safeName(title)}.pdf`,
			image: {
				type: "jpeg",
				quality: .96
			},
			html2canvas: {
				scale: 2,
				useCORS: true,
				backgroundColor: "#ffffff"
			},
			jsPDF: {
				unit: "mm",
				format: "a4",
				orientation: "portrait"
			},
			pagebreak: {
				mode: ["css", "legacy"],
				avoid: [
					"tr",
					"h1",
					"h2",
					"h3",
					"blockquote",
					"pre"
				]
			}
		}).from(host).save();
	} finally {
		host.remove();
	}
}
function Tool({ label, active, disabled, onClick, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		title: label,
		"aria-label": label,
		"aria-pressed": active,
		disabled,
		onMouseDown: (e) => e.preventDefault(),
		onClick,
		className: cn("grid size-8 shrink-0 place-items-center rounded-md text-ink/80 transition-colors hover:bg-surface-2 disabled:opacity-40", active && "bg-accent-soft text-accent-ink"),
		children
	});
}
var Sep = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
	className: "mx-1 h-5 w-px shrink-0 bg-line",
	"aria-hidden": true
});
function Toolbar({ editor }) {
	const [, force] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		const bump = () => force((n) => n + 1);
		editor.on("transaction", bump);
		return () => void editor.off("transaction", bump);
	}, [editor]);
	const c = () => editor.chain().focus();
	const block = editor.isActive("heading", { level: 1 }) ? "h1" : editor.isActive("heading", { level: 2 }) ? "h2" : editor.isActive("heading", { level: 3 }) ? "h3" : "p";
	const setBlock = (v) => v === "p" ? c().setParagraph().run() : c().toggleHeading({ level: Number(v.slice(1)) }).run();
	const link = () => {
		const prev = editor.getAttributes("link").href;
		const url = window.prompt("Link address (leave empty to remove)", prev ?? "https://");
		if (url === null) return;
		const clean = url.trim();
		if (!clean) return void c().extendMarkRange("link").unsetLink().run();
		if (!/^(https?:|mailto:|tel:)/i.test(clean)) return void toast.error("Links must start with http://, https://, mailto: or tel:");
		c().extendMarkRange("link").setLink({ href: clean }).run();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-wrap items-center gap-0.5 border-b border-line bg-surface px-2 py-1.5",
		role: "toolbar",
		"aria-label": "Formatting",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Undo",
				disabled: !editor.can().undo(),
				onClick: () => c().undo().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Redo",
				disabled: !editor.can().redo(),
				onClick: () => c().redo().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Redo2, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sep, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
				"aria-label": "Paragraph style",
				value: block,
				onChange: (e) => setBlock(e.target.value),
				className: "h-8 w-32 py-0 text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "p",
						children: "Normal text"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "h1",
						children: "Heading 1"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "h2",
						children: "Heading 2"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "h3",
						children: "Heading 3"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sep, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Bold (Ctrl+B)",
				active: editor.isActive("bold"),
				onClick: () => c().toggleBold().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bold, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Italic (Ctrl+I)",
				active: editor.isActive("italic"),
				onClick: () => c().toggleItalic().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Italic, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Underline (Ctrl+U)",
				active: editor.isActive("underline"),
				onClick: () => c().toggleUnderline().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Underline, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Strikethrough",
				active: editor.isActive("strike"),
				onClick: () => c().toggleStrike().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Strikethrough, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Subscript",
				active: editor.isActive("subscript"),
				onClick: () => c().toggleSubscript().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Subscript, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Superscript",
				active: editor.isActive("superscript"),
				onClick: () => c().toggleSuperscript().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Superscript, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				title: "Text colour",
				className: "grid size-8 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-surface-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm leading-none font-bold",
					style: { color: editor.getAttributes("textStyle").color || void 0 },
					children: "A"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "color",
					"aria-label": "Text colour",
					className: "sr-only",
					defaultValue: "#111111",
					onChange: (e) => c().setColor(e.target.value).run()
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Highlight",
				active: editor.isActive("highlight"),
				onClick: () => c().toggleHighlight().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Highlighter, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sep, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Align left",
				active: editor.isActive({ textAlign: "left" }),
				onClick: () => c().setTextAlign("left").run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlignLeft, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Align centre",
				active: editor.isActive({ textAlign: "center" }),
				onClick: () => c().setTextAlign("center").run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlignCenter, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Align right",
				active: editor.isActive({ textAlign: "right" }),
				onClick: () => c().setTextAlign("right").run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlignRight, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Justify",
				active: editor.isActive({ textAlign: "justify" }),
				onClick: () => c().setTextAlign("justify").run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlignJustify, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sep, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Bullet list",
				active: editor.isActive("bulletList"),
				onClick: () => c().toggleBulletList().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(List, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Numbered list",
				active: editor.isActive("orderedList"),
				onClick: () => c().toggleOrderedList().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListOrdered, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Checklist",
				active: editor.isActive("taskList"),
				onClick: () => c().toggleTaskList().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListChecks, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Quote",
				active: editor.isActive("blockquote"),
				onClick: () => c().toggleBlockquote().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Quote, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Code block",
				active: editor.isActive("codeBlock"),
				onClick: () => c().toggleCodeBlock().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Code, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sep, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Link",
				active: editor.isActive("link"),
				onClick: link,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link2, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Insert table (3 x 3)",
				onClick: () => c().insertTable({
					rows: 3,
					cols: 3,
					withHeaderRow: true
				}).run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Table2, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tool, {
				label: "Horizontal line",
				onClick: () => c().setHorizontalRule().run(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "size-4" })
			}),
			editor.isActive("table") ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sep, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "h-8 rounded-md px-2 text-xs hover:bg-surface-2",
					onMouseDown: (e) => e.preventDefault(),
					onClick: () => c().addRowAfter().run(),
					children: "+ Row"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "h-8 rounded-md px-2 text-xs hover:bg-surface-2",
					onMouseDown: (e) => e.preventDefault(),
					onClick: () => c().addColumnAfter().run(),
					children: "+ Column"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "h-8 rounded-md px-2 text-xs hover:bg-surface-2",
					onMouseDown: (e) => e.preventDefault(),
					onClick: () => c().deleteRow().run(),
					children: "− Row"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "h-8 rounded-md px-2 text-xs hover:bg-surface-2",
					onMouseDown: (e) => e.preventDefault(),
					onClick: () => c().deleteColumn().run(),
					children: "− Column"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "h-8 rounded-md px-2 text-xs text-danger hover:bg-surface-2",
					onMouseDown: (e) => e.preventDefault(),
					onClick: () => c().deleteTable().run(),
					children: "Delete table"
				})
			] }) : null
		]
	});
}
function NotepadPage() {
	const qc = useQueryClient();
	const notes = useQuery({
		queryKey: ["notes"],
		queryFn: () => listNotes()
	});
	const [activeId, setActiveId] = (0, import_react.useState)(null);
	const [title, setTitle] = (0, import_react.useState)("");
	const [state, setState] = (0, import_react.useState)("saved");
	const [exporting, setExporting] = (0, import_react.useState)(null);
	const [menu, setMenu] = (0, import_react.useState)(false);
	const idRef = (0, import_react.useRef)(null);
	const titleRef = (0, import_react.useRef)("");
	const dirty = (0, import_react.useRef)(false);
	const loading = (0, import_react.useRef)(false);
	const timer = (0, import_react.useRef)(null);
	const saving = (0, import_react.useRef)(null);
	const editor = useEditor({
		immediatelyRender: false,
		extensions: [
			src_default$1.configure({ link: {
				openOnClick: false,
				autolink: true,
				HTMLAttributes: {
					rel: "noopener noreferrer nofollow",
					target: "_blank"
				}
			} }),
			src_default$2.configure({ types: ["heading", "paragraph"] }),
			TextStyle,
			Color,
			src_default$3,
			src_default$5,
			src_default$6,
			Table.configure({ resizable: false }),
			TableRow,
			TableHeader,
			TableCell,
			TaskList,
			TaskItem.configure({ nested: true }),
			src_default$4.configure({ placeholder: "Start writing… use the toolbar for headings, lists, tables and more." }),
			src_default
		],
		editorProps: { attributes: {
			class: "notepad-prose",
			"aria-label": "Note body",
			spellcheck: "true"
		} },
		onUpdate: () => {
			if (loading.current) return;
			markDirty();
		}
	});
	const flush = (0, import_react.useCallback)(async () => {
		if (!editor || !dirty.current) return;
		if (saving.current) await saving.current;
		if (!dirty.current) return;
		dirty.current = false;
		setState("saving");
		const job = (async () => {
			try {
				const res = await saveNote({ data: {
					id: idRef.current ?? void 0,
					title: titleRef.current,
					content: editor.getHTML()
				} });
				idRef.current = res.id;
				setActiveId(res.id);
				setState(dirty.current ? "dirty" : "saved");
				qc.invalidateQueries({ queryKey: ["notes"] });
			} catch (err) {
				dirty.current = true;
				setState("error");
				toast.error(errText(err));
			}
		})();
		saving.current = job;
		await job;
		saving.current = null;
	}, [editor, qc]);
	function markDirty() {
		dirty.current = true;
		setState("dirty");
		if (timer.current) window.clearTimeout(timer.current);
		timer.current = window.setTimeout(() => void flush(), 1200);
	}
	(0, import_react.useEffect)(() => {
		const onHide = () => {
			if (dirty.current) flush();
		};
		const onBefore = (e) => {
			if (dirty.current) e.preventDefault();
		};
		document.addEventListener("visibilitychange", onHide);
		window.addEventListener("beforeunload", onBefore);
		return () => {
			document.removeEventListener("visibilitychange", onHide);
			window.removeEventListener("beforeunload", onBefore);
			if (timer.current) window.clearTimeout(timer.current);
			if (dirty.current) flush();
		};
	}, [flush]);
	const open = (0, import_react.useCallback)(async (id) => {
		if (!editor) return;
		await flush();
		loading.current = true;
		try {
			if (id) {
				const n = await getNote({ data: { id } });
				idRef.current = n.id;
				titleRef.current = n.title;
				setTitle(n.title);
				editor.commands.setContent(n.content || "<p></p>", { emitUpdate: false });
			} else {
				idRef.current = null;
				titleRef.current = "";
				setTitle("");
				editor.commands.setContent("<p></p>", { emitUpdate: false });
			}
			setActiveId(id);
			dirty.current = false;
			setState("saved");
		} catch (err) {
			toast.error(errText(err));
		} finally {
			loading.current = false;
		}
	}, [editor, flush]);
	const started = (0, import_react.useRef)(false);
	(0, import_react.useEffect)(() => {
		if (started.current || !editor || !notes.data) return;
		started.current = true;
		if (notes.data[0]) open(notes.data[0].id);
	}, [
		editor,
		notes.data,
		open
	]);
	const remove = useMutation({
		mutationFn: (id) => deleteNote({ data: { id } }),
		onSuccess: async (_r, id) => {
			await qc.invalidateQueries({ queryKey: ["notes"] });
			if (idRef.current === id) {
				dirty.current = false;
				await open(null);
			}
			toast.success("Note deleted");
		},
		onError: (e) => toast.error(errText(e))
	});
	const words = editor?.storage.characterCount?.words?.() ?? 0;
	const chars = editor?.storage.characterCount?.characters?.() ?? 0;
	const name = (0, import_react.useMemo)(() => safeName(title), [title]);
	async function exportAs(kind) {
		if (!editor) return;
		setMenu(false);
		setExporting(kind);
		try {
			const html = editor.getHTML();
			if (kind === "txt") download(`${name}.txt`, "text/plain;charset=utf-8", (title ? `${title}\n\n` : "") + editor.getText({ blockSeparator: "\n" }).replace(/\n{3,}/g, "\n\n").trim() + "\n");
			else if (kind === "md") download(`${name}.md`, "text/markdown;charset=utf-8", await toMarkdown(title, html));
			else if (kind === "html") download(`${name}.html`, "text/html;charset=utf-8", fullHtml(title, html));
			else if (kind === "doc") download(`${name}.doc`, "application/msword", "﻿" + wordDoc(title, html));
			else await toPdf(title, html);
			toast.success(`Downloaded ${kind.toUpperCase()}`);
		} catch (err) {
			toast.error(errText(err));
		} finally {
			setExporting(null);
		}
	}
	const list = notes.data ?? [];
	const stateText = {
		saved: "All changes saved",
		saving: "Saving…",
		dirty: "Unsaved changes",
		error: "Not saved — will retry"
	}[state];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Page, {
		title: "Notepad",
		lede: "A private word processor. Only you can see your notes.",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				type: "button",
				variant: "outline",
				onClick: () => void open(null),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilePlus2, { className: "size-4" }), " New note"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "button",
					onClick: () => setMenu((v) => !v),
					"aria-haspopup": "menu",
					"aria-expanded": menu,
					disabled: !editor || exporting !== null,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-4" }),
						" ",
						exporting ? "Preparing…" : "Download",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "size-4" })
					]
				}), menu ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					role: "menu",
					className: "absolute right-0 z-20 mt-1 w-56 rounded-md border border-line bg-surface p-1 shadow-lg",
					children: [
						["pdf", "PDF document (.pdf)"],
						["doc", "Word document (.doc)"],
						["txt", "Plain text (.txt)"],
						["md", "Markdown (.md)"],
						["html", "Web page (.html)"]
					].map(([k, l]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						role: "menuitem",
						type: "button",
						className: "block w-full rounded px-3 py-2 text-left text-sm hover:bg-surface-2",
						onClick: () => void exportAs(k),
						children: l
					}, k))
				}) : null]
			})]
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 lg:grid-cols-[16rem_1fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "rounded-md border border-line bg-surface lg:max-h-[calc(100vh-14rem)] lg:overflow-y-auto",
				"aria-label": "Your notes",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "border-b border-line px-3 py-2 text-xs font-semibold tracking-wide text-muted uppercase",
						children: [
							"Your notes (",
							list.length,
							")"
						]
					}),
					notes.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "p-3 text-sm text-muted",
						children: "Loading…"
					}) : null,
					!notes.isPending && list.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "p-3 text-sm text-muted",
						children: "No notes yet. Start typing — it saves automatically."
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { children: list.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: cn("group flex items-start gap-1 border-b border-line last:border-0", activeId === n.id && "bg-accent-soft"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void open(n.id),
							className: "min-w-0 flex-1 px-3 py-2 text-left",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block truncate text-sm font-medium",
									children: n.title || "Untitled note"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block truncate text-xs text-muted",
									children: n.preview || "Empty"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-[11px] text-muted",
									children: shortStamp(n.updatedAt)
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": `Delete ${n.title || "Untitled note"}`,
							className: "m-1 grid size-7 shrink-0 place-items-center rounded-md text-muted opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-surface-2 hover:text-danger",
							onClick: () => {
								if (window.confirm("Delete this note permanently?")) remove.mutate(n.id);
							},
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" })
						})]
					}, n.id)) })
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "overflow-hidden rounded-md border border-line bg-surface-2",
				"aria-label": "Editor",
				children: [
					editor ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toolbar, { editor }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-11 border-b border-line bg-surface" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "max-h-[calc(100vh-17rem)] min-h-[28rem] overflow-y-auto p-3 sm:p-6",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "notepad-sheet mx-auto max-w-[820px] bg-white px-6 py-8 text-neutral-900 shadow-sm ring-1 ring-black/5 sm:px-12 sm:py-12",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: title,
								onChange: (e) => {
									setTitle(e.target.value);
									titleRef.current = e.target.value;
									markDirty();
								},
								placeholder: "Untitled note",
								"aria-label": "Note title",
								maxLength: 160,
								className: "mb-4 w-full border-0 bg-transparent text-3xl font-bold tracking-tight outline-none placeholder:text-neutral-300"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditorContent, { editor })]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-3 py-1.5 text-xs text-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-live": "polite",
							className: state === "error" ? "text-danger" : void 0,
							children: stateText
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							words,
							" words · ",
							chars,
							" characters"
						] })]
					})
				]
			})]
		})
	});
}
var SplitComponent = NotepadPage;
//#endregion
export { SplitComponent as component };
