/** No Google API requests are made from this module. Safe for preview and tests. */
export type GBPAction = "LEARN_MORE" | "BOOK" | "ORDER" | "SHOP" | "SIGN_UP" | "CALL";
export type PostDraft = { caption: string; action: GBPAction; url?: string; imageUrl?: string };

const unsupportedMarkdown = /(?:\*\*|__|~~|`{1,3})/g;
const markdownLink = /\[([^\]]+)\]\(https?:\/\/[^)]+\)/g;
const htmlTag = /<[^>]*>/g;
// Stripping control characters is the intent of this regex.
// eslint-disable-next-line no-control-regex
const controlCharacters = /[\u0000-\u001f\u007f]/g;
export function plainTextCaption(value: string): string {
  return value.replace(markdownLink, "$1").replace(unsupportedMarkdown, "")
    .replace(htmlTag, " ").replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "• ").replace(controlCharacters, " ")
    .replace(/\s+/g, " ").trim();
}
export function validPublicUrl(url: string): string {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password)
    throw new Error("Public HTTPS URL required");
  if (["localhost", "127.0.0.1", "::1"].includes(parsed.hostname) || /\.(localhost|local|internal|test)$/.test(parsed.hostname))
    throw new Error("Public HTTPS URL required");
  return parsed.toString();
}
export function postPreview(draft: PostDraft) {
  const summary = plainTextCaption(draft.caption);
  if (!summary || summary.length > 1500) throw new Error("Caption must be between 1 and 1500 characters after formatting");
  const payload: {
    languageCode: string;
    topicType: "STANDARD";
    summary: string;
    callToAction?: { actionType: GBPAction; url?: string };
    media?: { mediaFormat: "PHOTO"; sourceUrl: string }[];
  } = { languageCode: "en", topicType: "STANDARD", summary };
  if (draft.action !== "CALL") {
    if (!draft.url) throw new Error("A HTTPS call-to-action URL is required");
    payload.callToAction = { actionType: draft.action, url: validPublicUrl(draft.url) };
  } else {
    payload.callToAction = { actionType: "CALL" };
  }
  if (draft.imageUrl?.trim()) payload.media = [{ mediaFormat: "PHOTO", sourceUrl: validPublicUrl(draft.imageUrl) }];
  return payload;
}
