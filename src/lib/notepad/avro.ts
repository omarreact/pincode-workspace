import Omicron from "../../vendor/avro-phonetic/avro-lib.js";

/**
 * Avro-style phonetic Bangla typing.
 *
 * Type Latin letters ("ami banglay gaan gai") and they turn into Bangla as you type.
 * The engine is the open-source Avro Phonetic library (MPL-1.1, see src/vendor/avro-phonetic).
 * This class only tracks the word being typed; callers apply the returned edit at the caret.
 */
type Engine = { Avro: { Phonetic: { parse: (text: string) => string } } };
const parse = (text: string) => (Omicron as unknown as Engine).Avro.Phonetic.parse(text);

export type TypeEdit = { remove: number; insert: string };

export class AvroTyper {
  private buf = "";
  private shown = 0;

  reset() {
    this.buf = "";
    this.shown = 0;
  }

  /** Returns the edit to apply right before the caret, or null to let the key through untouched. */
  key(char: string): TypeEdit | null {
    if (/^[A-Za-z]$/.test(char)) {
      this.buf += char;
      return this.render();
    }
    // Avro conventions: digits become Bangla digits, "." becomes the danda, ` ends the word without typing anything.
    if (/^[0-9]$/.test(char)) {
      this.reset();
      return { remove: 0, insert: parse(char) };
    }
    if (char === ".") {
      this.reset();
      return { remove: 0, insert: "।" };
    }
    if (char === "`") {
      this.reset();
      return { remove: 0, insert: "" };
    }
    this.reset();
    return null;
  }

  /** Backspace inside a word being typed removes one Latin letter and re-converts. Null = nothing to undo here. */
  backspace(): TypeEdit | null {
    if (!this.buf) return null;
    this.buf = this.buf.slice(0, -1);
    return this.render();
  }

  private render(): TypeEdit {
    const insert = this.buf ? parse(this.buf) : "";
    const edit = { remove: this.shown, insert };
    this.shown = insert.length;
    if (!this.buf) this.shown = 0;
    return edit;
  }
}
