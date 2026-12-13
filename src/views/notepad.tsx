import { InlineLoader } from "@/components/preloader";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle, Color, FontFamily } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import { Table, TableRow, TableHeader, TableCell } from "@tiptap/extension-table";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, ChevronDown, Code, Download, FilePlus2, Highlighter, Italic, Link2, List, ListChecks,
  Languages, ListOrdered, Minus, Quote, Redo2, Strikethrough, Subscript as SubIcon, Superscript as SupIcon, Table2, Trash2, Underline as UnderlineIcon, Undo2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button, Page, Select } from "@/components/ui";
import { cn } from "@/components/ui";
import { AvroTyping } from "@/lib/notepad/avro-extension";
import { AvroTyper } from "@/lib/notepad/avro";
import { BANGLA_FONTS } from "@/lib/notepad/fonts";
import "@/lib/notepad/fonts.css";
import { download, fullHtml, safeName, toMarkdown, toPdf, wordDoc } from "@/lib/notepad/export";
import { deleteNote, getNote, listNotes, saveNote } from "@/server/fns";
import { errText, shortStamp } from "@/lib/workspace/format";

type SaveState = "saved" | "saving" | "dirty" | "error";

function Tool({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("grid size-8 shrink-0 place-items-center rounded-md text-ink/80 transition-colors hover:bg-surface-2 disabled:opacity-40", active && "bg-accent-soft text-accent-ink")}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden />;

function Toolbar({ editor, avro, onAvro }: { editor: Editor; avro: boolean; onAvro: (on: boolean) => void }) {
  const [, force] = useState(0);
  useEffect(() => {
    const bump = () => force((n) => n + 1);
    editor.on("transaction", bump);
    return () => void editor.off("transaction", bump);
  }, [editor]);
  const c = () => editor.chain().focus();
  const block = editor.isActive("heading", { level: 1 }) ? "h1" : editor.isActive("heading", { level: 2 }) ? "h2" : editor.isActive("heading", { level: 3 }) ? "h3" : "p";
  const setBlock = (v: string) => (v === "p" ? c().setParagraph().run() : c().toggleHeading({ level: Number(v.slice(1)) as 1 | 2 | 3 }).run());
  const link = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link address (leave empty to remove)", prev ?? "https://");
    if (url === null) return;
    const clean = url.trim();
    if (!clean) return void c().extendMarkRange("link").unsetLink().run();
    if (!/^(https?:|mailto:|tel:)/i.test(clean)) return void toast.error("Links must start with http://, https://, mailto: or tel:");
    c().extendMarkRange("link").setLink({ href: clean }).run();
  };
  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-line bg-surface px-2 py-1.5" role="toolbar" aria-label="Formatting">
      <Tool label="Undo" disabled={!editor.can().undo()} onClick={() => c().undo().run()}><Undo2 className="size-4" /></Tool>
      <Tool label="Redo" disabled={!editor.can().redo()} onClick={() => c().redo().run()}><Redo2 className="size-4" /></Tool>
      <Sep />
      <Select aria-label="Paragraph style" value={block} onChange={(e) => setBlock(e.target.value)} className="h-8 w-32 py-0 text-sm">
        <option value="p">Normal text</option>
        <option value="h1">Heading 1</option>
        <option value="h2">Heading 2</option>
        <option value="h3">Heading 3</option>
      </Select>
      <Select aria-label="Font" value={(editor.getAttributes("textStyle").fontFamily as string) || ""} onChange={(e) => (e.target.value ? c().setFontFamily(e.target.value).run() : c().unsetFontFamily().run())} className="h-8 w-40 py-0 text-sm">
        <option value="">Default font</option>
        {BANGLA_FONTS.map((f) => (<option key={f.name} value={f.stack}>{f.label}</option>))}
      </Select>
      <Tool label={avro ? "Bangla typing is ON (Avro phonetic) — click to turn off" : "Turn on Bangla typing (Avro phonetic): type ami to get আমি"} active={avro} onClick={() => onAvro(!avro)}><Languages className="size-4" /></Tool>
      <Sep />
      <Tool label="Bold (Ctrl+B)" active={editor.isActive("bold")} onClick={() => c().toggleBold().run()}><Bold className="size-4" /></Tool>
      <Tool label="Italic (Ctrl+I)" active={editor.isActive("italic")} onClick={() => c().toggleItalic().run()}><Italic className="size-4" /></Tool>
      <Tool label="Underline (Ctrl+U)" active={editor.isActive("underline")} onClick={() => c().toggleUnderline().run()}><UnderlineIcon className="size-4" /></Tool>
      <Tool label="Strikethrough" active={editor.isActive("strike")} onClick={() => c().toggleStrike().run()}><Strikethrough className="size-4" /></Tool>
      <Tool label="Subscript" active={editor.isActive("subscript")} onClick={() => c().toggleSubscript().run()}><SubIcon className="size-4" /></Tool>
      <Tool label="Superscript" active={editor.isActive("superscript")} onClick={() => c().toggleSuperscript().run()}><SupIcon className="size-4" /></Tool>
      <label title="Text colour" className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-surface-2">
        <span className="text-sm leading-none font-bold" style={{ color: (editor.getAttributes("textStyle").color as string) || undefined }}>A</span>
        <input type="color" aria-label="Text colour" className="sr-only" defaultValue="#111111" onChange={(e) => c().setColor(e.target.value).run()} />
      </label>
      <Tool label="Highlight" active={editor.isActive("highlight")} onClick={() => c().toggleHighlight().run()}><Highlighter className="size-4" /></Tool>
      <Sep />
      <Tool label="Align left" active={editor.isActive({ textAlign: "left" })} onClick={() => c().setTextAlign("left").run()}><AlignLeft className="size-4" /></Tool>
      <Tool label="Align centre" active={editor.isActive({ textAlign: "center" })} onClick={() => c().setTextAlign("center").run()}><AlignCenter className="size-4" /></Tool>
      <Tool label="Align right" active={editor.isActive({ textAlign: "right" })} onClick={() => c().setTextAlign("right").run()}><AlignRight className="size-4" /></Tool>
      <Tool label="Justify" active={editor.isActive({ textAlign: "justify" })} onClick={() => c().setTextAlign("justify").run()}><AlignJustify className="size-4" /></Tool>
      <Sep />
      <Tool label="Bullet list" active={editor.isActive("bulletList")} onClick={() => c().toggleBulletList().run()}><List className="size-4" /></Tool>
      <Tool label="Numbered list" active={editor.isActive("orderedList")} onClick={() => c().toggleOrderedList().run()}><ListOrdered className="size-4" /></Tool>
      <Tool label="Checklist" active={editor.isActive("taskList")} onClick={() => c().toggleTaskList().run()}><ListChecks className="size-4" /></Tool>
      <Tool label="Quote" active={editor.isActive("blockquote")} onClick={() => c().toggleBlockquote().run()}><Quote className="size-4" /></Tool>
      <Tool label="Code block" active={editor.isActive("codeBlock")} onClick={() => c().toggleCodeBlock().run()}><Code className="size-4" /></Tool>
      <Sep />
      <Tool label="Link" active={editor.isActive("link")} onClick={link}><Link2 className="size-4" /></Tool>
      <Tool label="Insert table (3 x 3)" onClick={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 className="size-4" /></Tool>
      <Tool label="Horizontal line" onClick={() => c().setHorizontalRule().run()}><Minus className="size-4" /></Tool>
      {editor.isActive("table") ? (
        <>
          <Sep />
          <button type="button" className="h-8 rounded-md px-2 text-xs hover:bg-surface-2" onMouseDown={(e) => e.preventDefault()} onClick={() => c().addRowAfter().run()}>+ Row</button>
          <button type="button" className="h-8 rounded-md px-2 text-xs hover:bg-surface-2" onMouseDown={(e) => e.preventDefault()} onClick={() => c().addColumnAfter().run()}>+ Column</button>
          <button type="button" className="h-8 rounded-md px-2 text-xs hover:bg-surface-2" onMouseDown={(e) => e.preventDefault()} onClick={() => c().deleteRow().run()}>− Row</button>
          <button type="button" className="h-8 rounded-md px-2 text-xs hover:bg-surface-2" onMouseDown={(e) => e.preventDefault()} onClick={() => c().deleteColumn().run()}>− Column</button>
          <button type="button" className="h-8 rounded-md px-2 text-xs text-danger hover:bg-surface-2" onMouseDown={(e) => e.preventDefault()} onClick={() => c().deleteTable().run()}>Delete table</button>
        </>
      ) : null}
    </div>
  );
}

export function NotepadPage() {
  const qc = useQueryClient();
  const notes = useQuery({ queryKey: ["notes"], queryFn: () => listNotes() });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [state, setState] = useState<SaveState>("saved");
  const [exporting, setExporting] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const idRef = useRef<string | null>(null);
  const titleRef = useRef("");
  const dirty = useRef(false);
  const loading = useRef(false);
  const timer = useRef<number | null>(null);
  const saving = useRef<Promise<void> | null>(null);
  const [avro, setAvro] = useState(false);
  const titleEl = useRef<HTMLInputElement | null>(null);
  const titleTyper = useRef(new AvroTyper());
  const titleCaret = useRef(-1);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" } } }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TextStyle,
      Color,
      FontFamily,
      AvroTyping,
      Highlight,
      Subscript,
      Superscript,
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder: "Start writing… use the toolbar for headings, lists, tables and more." }),
      CharacterCount,
    ],
    editorProps: { attributes: { class: "notepad-prose", "aria-label": "Note body", spellcheck: "true" } },
    onUpdate: () => {
      if (loading.current) return;
      markDirty();
    },
  });

  // Remember the Bangla-typing choice on this device.
  useEffect(() => {
    try { if (window.localStorage.getItem("notepad-avro") === "1") setAvro(true); } catch { /* storage unavailable */ }
  }, []);
  useEffect(() => {
    if (editor) (editor.storage as unknown as { avro: { enabled: boolean } }).avro.enabled = avro;
    titleTyper.current.reset();
    try { window.localStorage.setItem("notepad-avro", avro ? "1" : "0"); } catch { /* storage unavailable */ }
  }, [avro, editor]);

  function onTitleKey(e: ReactKeyboardEvent<HTMLInputElement>) {
    const el = e.currentTarget;
    const typer = titleTyper.current;
    if (!avro) return;
    if (e.key !== "Shift" && (e.ctrlKey || e.metaKey || e.altKey || (e.key.length > 1 && e.key !== "Backspace"))) { typer.reset(); return; }
    const collapsed = el.selectionStart === el.selectionEnd;
    if (el.selectionStart !== titleCaret.current || !collapsed) typer.reset();
    const edit = e.key === "Backspace" ? (collapsed ? typer.backspace() : null) : e.key.length === 1 ? typer.key(e.key) : null;
    if (!edit) return;
    e.preventDefault();
    const start = (el.selectionStart ?? 0) - edit.remove;
    const end = el.selectionEnd ?? 0;
    const next = (el.value.slice(0, start) + edit.insert + el.value.slice(end)).slice(0, 160);
    const pos = Math.min(start + edit.insert.length, next.length);
    titleCaret.current = pos;
    // Update the field synchronously so fast typing never sees a stale caret, then tell React.
    el.value = next;
    el.setSelectionRange(pos, pos);
    setTitle(next);
    titleRef.current = next;
    markDirty();
  }

  const flush = useCallback(async () => {
    if (!editor || !dirty.current) return;
    if (saving.current) await saving.current;
    if (!dirty.current) return;
    dirty.current = false;
    setState("saving");
    const job = (async () => {
      try {
        const res = await saveNote({ data: { id: idRef.current ?? undefined, title: titleRef.current, content: editor.getHTML() } });
        idRef.current = res.id;
        setActiveId(res.id);
        setState(dirty.current ? "dirty" : "saved");
        void qc.invalidateQueries({ queryKey: ["notes"] });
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

  // Save on tab hide / before leaving.
  useEffect(() => {
    const onHide = () => { if (dirty.current) void flush(); };
    const onBefore = (e: BeforeUnloadEvent) => { if (dirty.current) { e.preventDefault(); } };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onBefore);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onBefore);
      if (timer.current) window.clearTimeout(timer.current);
      if (dirty.current) void flush();
    };
  }, [flush]);

  const open = useCallback(async (id: string | null) => {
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

  // Open the most recent note once the list arrives.
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !editor || !notes.data) return;
    started.current = true;
    if (notes.data[0]) void open(notes.data[0].id);
  }, [editor, notes.data, open]);

  const remove = useMutation({
    mutationFn: (id: string) => deleteNote({ data: { id } }),
    onSuccess: async (_r, id) => {
      await qc.invalidateQueries({ queryKey: ["notes"] });
      if (idRef.current === id) { dirty.current = false; await open(null); }
      toast.success("Note deleted");
    },
    onError: (e) => toast.error(errText(e)),
  });

  const words = editor?.storage.characterCount?.words?.() ?? 0;
  const chars = editor?.storage.characterCount?.characters?.() ?? 0;
  const name = useMemo(() => safeName(title), [title]);

  async function exportAs(kind: "pdf" | "txt" | "md" | "html" | "doc") {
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
  const stateText = { saved: "All changes saved", saving: "Saving…", dirty: "Unsaved changes", error: "Not saved — will retry" }[state];

  return (
    <Page
      title="Notepad"
      lede="A private word processor. Only you can see your notes."
      actions={
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" onClick={() => void open(null)}><FilePlus2 className="size-4" /> New note</Button>
          <div className="relative">
            <Button type="button" onClick={() => setMenu((v) => !v)} aria-haspopup="menu" aria-expanded={menu} disabled={!editor || exporting !== null}>
              <Download className="size-4" /> {exporting ? "Preparing…" : "Download"} <ChevronDown className="size-4" />
            </Button>
            {menu ? (
              <div role="menu" className="absolute right-0 z-20 mt-1 w-56 rounded-md border border-line bg-surface p-1 shadow-lg">
                {([
                  ["pdf", "PDF document (.pdf)"],
                  ["doc", "Word document (.doc)"],
                  ["txt", "Plain text (.txt)"],
                  ["md", "Markdown (.md)"],
                  ["html", "Web page (.html)"],
                ] as const).map(([k, l]) => (
                  <button key={k} role="menuitem" type="button" className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-surface-2" onClick={() => void exportAs(k)}>{l}</button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
        <aside className="rounded-md border border-line bg-surface lg:max-h-[calc(100vh-14rem)] lg:overflow-y-auto" aria-label="Your notes">
          <p className="border-b border-line px-3 py-2 text-xs font-semibold tracking-wide text-muted uppercase">Your notes ({list.length})</p>
          {notes.isPending ? <InlineLoader /> : null}
          {!notes.isPending && list.length === 0 ? <p className="p-3 text-sm text-muted">No notes yet. Start typing — it saves automatically.</p> : null}
          <ul>
            {list.map((n) => (
              <li key={n.id} className={cn("group flex items-start gap-1 border-b border-line last:border-0", activeId === n.id && "bg-accent-soft")}>
                <button type="button" onClick={() => void open(n.id)} className="min-w-0 flex-1 px-3 py-2 text-left">
                  <span className="block truncate text-sm font-medium">{n.title || "Untitled note"}</span>
                  <span className="block truncate text-xs text-muted">{n.preview || "Empty"}</span>
                  <span className="block text-[11px] text-muted">{shortStamp(n.updatedAt)}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${n.title || "Untitled note"}`}
                  className="m-1 grid size-7 shrink-0 place-items-center rounded-md text-muted opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-surface-2 hover:text-danger"
                  onClick={() => { if (window.confirm("Delete this note permanently?")) remove.mutate(n.id); }}
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="overflow-hidden rounded-md border border-line bg-surface-2" aria-label="Editor">
          {editor ? <Toolbar editor={editor} avro={avro} onAvro={setAvro} /> : <div className="h-11 border-b border-line bg-surface" />}
          <div className="max-h-[calc(100vh-17rem)] min-h-[28rem] overflow-y-auto p-3 sm:p-6">
            <div className="notepad-sheet mx-auto max-w-[820px] bg-white px-6 py-8 text-neutral-900 shadow-sm ring-1 ring-black/5 sm:px-12 sm:py-12">
              <input
                value={title}
                onChange={(e) => { setTitle(e.target.value); titleRef.current = e.target.value; markDirty(); }}
                ref={titleEl}
                onKeyDown={onTitleKey}
                placeholder="Untitled note"
                aria-label="Note title"
                maxLength={160}
                className="mb-4 w-full border-0 bg-transparent text-3xl font-bold tracking-tight outline-none placeholder:text-neutral-300"
              />
              <EditorContent editor={editor} />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-3 py-1.5 text-xs text-muted">
            <span aria-live="polite" className={state === "error" ? "text-danger" : undefined}>{stateText}{avro ? " · বাংলা typing on (ami → আমি, . → ।)" : ""}</span>
            <span>{words} words · {chars} characters</span>
          </div>
        </section>
      </div>
    </Page>
  );
}
