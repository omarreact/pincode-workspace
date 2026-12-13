import { Extension } from "@tiptap/react";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { AvroTyper } from "./avro";

/** Avro-style phonetic Bangla typing for the editor. Switch it on with `editor.storage.avro.enabled = true`. */
export const AvroTyping = Extension.create({
  name: "avro",
  addStorage() {
    return { enabled: false };
  },
  addProseMirrorPlugins() {
    const storage = this.storage as { enabled: boolean };
    const typer = new AvroTyper();
    let caret = -1; // where the caret should be if the person is still typing the same word

    return [
      new Plugin({
        key: new PluginKey("avro-typing"),
        props: {
          handleTextInput(view, from, to, text) {
            if (!storage.enabled || text.length !== 1) {
              typer.reset();
              return false;
            }
            const sel = view.state.selection;
            if (from !== to || sel.from !== caret || !sel.empty) typer.reset();
            const edit = typer.key(text);
            if (!edit) return false;
            const start = from - edit.remove;
            const tr = view.state.tr.insertText(edit.insert, start, to);
            caret = start + edit.insert.length;
            tr.setSelection(TextSelection.create(tr.doc, caret));
            view.dispatch(tr);
            return true;
          },
          handleKeyDown(view, event) {
            if (!storage.enabled) return false;
            if (event.key === "Backspace" && !event.ctrlKey && !event.metaKey && !event.altKey) {
              const sel = view.state.selection;
              if (!sel.empty || sel.from !== caret) {
                typer.reset();
                return false;
              }
              const edit = typer.backspace();
              if (!edit) return false;
              const start = sel.from - edit.remove;
              const tr = view.state.tr.insertText(edit.insert, start, sel.from);
              caret = start + edit.insert.length;
              tr.setSelection(TextSelection.create(tr.doc, caret));
              view.dispatch(tr);
              return true;
            }
            // Anything other than plain typing (arrows, Enter, shortcuts, undo…) ends the current word.
            if (event.key !== "Shift" && (event.key.length > 1 || event.ctrlKey || event.metaKey || event.altKey)) typer.reset();
            return false;
          },
          handleDOMEvents: {
            blur: () => {
              typer.reset();
              return false;
            },
          },
        },
      }),
    ];
  },
});
