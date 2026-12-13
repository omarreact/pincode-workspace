import assert from "node:assert/strict";
import { test } from "node:test";
import { AvroTyper } from "./avro.ts";

/** Apply edits to a plain string the way an editor would (caret always at the end). */
function typeText(input: string): string {
  const typer = new AvroTyper();
  let out = "";
  for (const ch of input) {
    const edit = typer.key(ch);
    if (!edit) out += ch;
    else out = out.slice(0, out.length - edit.remove) + edit.insert;
  }
  return out;
}

test("converts phonetic words as they are typed", () => {
  assert.equal(typeText("ami"), "আমি");
  assert.equal(typeText("bangla"), "বাংলা");
  assert.equal(typeText("amar sonar bangla"), "আমার সনার বাংলা");
});

test("digits become Bangla digits and a full stop becomes the danda", () => {
  assert.equal(typeText("2026"), "২০২৬");
  assert.equal(typeText("ami.") , "আমি।");
});

test("a space ends the word, so earlier words are not rewritten", () => {
  const typer = new AvroTyper();
  for (const c of "ami") typer.key(c);
  assert.equal(typer.key(" "), null);
  const edit = typer.key("t");
  assert.equal(edit?.remove, 0);
});

test("backspace steps back through the word being typed", () => {
  const typer = new AvroTyper();
  let out = "";
  const apply = (e: { remove: number; insert: string } | null) => { if (e) out = out.slice(0, out.length - e.remove) + e.insert; };
  for (const c of "tumi") apply(typer.key(c));
  assert.equal(out, "তুমি");
  apply(typer.backspace());
  assert.equal(out, "তুম");
  apply(typer.backspace()); apply(typer.backspace()); apply(typer.backspace());
  assert.equal(out, "");
  assert.equal(typer.backspace(), null);
});

test("a backtick separates letters that would otherwise join", () => {
  assert.notEqual(typeText("k`h"), typeText("kh"));
});
