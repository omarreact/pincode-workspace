/** Notepad exports: everything runs in the browser, nothing is uploaded. */

export const PROSE_CSS = `
  body { font-family: Calibri, "Segoe UI", Arial, "Noto Sans Bengali", "Nirmala UI", Vrinda, sans-serif; color: #111; line-height: 1.55; font-size: 11pt; }
  h1 { font-size: 22pt; margin: 18pt 0 8pt; } h2 { font-size: 16pt; margin: 14pt 0 6pt; } h3 { font-size: 13pt; margin: 12pt 0 4pt; }
  p { margin: 0 0 8pt; } ul, ol { margin: 0 0 8pt 20pt; padding: 0; }
  blockquote { margin: 8pt 0; padding: 2pt 12pt; border-left: 3px solid #bbb; color: #444; }
  code { font-family: Consolas, "Courier New", monospace; background: #f1f1f1; padding: 1px 4px; border-radius: 3px; }
  pre { background: #f4f4f4; padding: 10pt; border-radius: 4px; white-space: pre-wrap; } pre code { background: none; padding: 0; }
  table { border-collapse: collapse; width: 100%; margin: 8pt 0; } th, td { border: 1px solid #999; padding: 4pt 6pt; vertical-align: top; } th { background: #eee; }
  hr { border: 0; border-top: 1px solid #bbb; margin: 12pt 0; } mark { background: #fff3a3; } a { color: #0b57d0; }
  ul[data-type="taskList"] { list-style: none; margin-left: 0; } ul[data-type="taskList"] li { display: flex; gap: 6pt; }
`;

export const safeName = (title: string) => (title.trim() || "Untitled note").replace(/[^\p{L}\p{M}\p{N} ._-]+/gu, "").replace(/\s+/g, " ").trim().slice(0, 80) || "Untitled note";

export function download(name: string, mime: string, data: BlobPart) {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function fullHtml(title: string, html: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title || "Untitled note")}</title><style>body{max-width:780px;margin:32px auto;padding:0 16px}${PROSE_CSS}</style></head><body>${title ? `<h1>${esc(title)}</h1>` : ""}${html}</body></html>`;
}

/** A Word-compatible document (.doc). Word, LibreOffice and Google Docs open it. */
export function wordDoc(title: string, html: string) {
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(title || "Untitled note")}</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--><style>${PROSE_CSS}</style></head><body>${title ? `<h1>${esc(title)}</h1>` : ""}${html}</body></html>`;
}

export async function toMarkdown(title: string, html: string): Promise<string> {
  const [{ default: Turndown }, gfm] = await Promise.all([import("turndown"), import("turndown-plugin-gfm")]);
  const td = new Turndown({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-", emDelimiter: "*" });
  td.use(gfm.gfm);
  td.addRule("taskItem", {
    filter: (node) => node.nodeName === "LI" && (node as HTMLElement).getAttribute("data-type") === "taskItem",
    replacement: (content, node) => {
      const checked = (node as HTMLElement).getAttribute("data-checked") === "true";
      return `- [${checked ? "x" : " "}] ${content.trim()}\n`;
    },
  });
  td.addRule("mark", { filter: "mark", replacement: (c) => `==${c}==` });
  const body = td.turndown(html).trim();
  return (title.trim() ? `# ${title.trim()}\n\n` : "") + body + "\n";
}

export async function toPdf(title: string, html: string) {
  const { default: html2pdf } = await import("html2pdf.js");
  // html2pdf clones this element into its own on-screen overlay, so it must carry its own styles and no off-screen positioning.
  const sheet = document.createElement("div");
  sheet.style.cssText = "background:#fff;color:#111";
  sheet.innerHTML = `<style>${PROSE_CSS}</style>${title ? `<h1>${esc(title)}</h1>` : ""}${html}`;
  await document.fonts.ready;
  await html2pdf()
    .set({
      margin: [16, 16, 16, 16],
      filename: `${safeName(title)}.pdf`,
      image: { type: "jpeg", quality: 0.96 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"], avoid: ["tr", "h1", "h2", "h3", "blockquote", "pre"] },
    } as never)
    .from(sheet)
    .save();
}
