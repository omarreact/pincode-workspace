// Ported unchanged from the admin app (app/api/public/assistant). Public by design: the pincodeit.com
// assistant. Guard: readInput() only accepts the two pincodeit.com origins; reserveChat() rate-limits.
import { chatSchema } from "./support/schema";
import { failure, preflight, readInput, response, SupportError } from "./support/http";
import { reserveChat } from "./support/store";
import { answerQuestion } from "./support/gemini";
export const OPTIONS = preflight;
export async function POST(request: Request) {
  try {
    const parsed = chatSchema.safeParse(await readInput(request));
    if (!parsed.success) throw new SupportError(400, "Ask a service question using up to 800 characters.");
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new SupportError(503, "The AI assistant is temporarily unavailable. Please send a service enquiry.");
    await reserveChat(request);
    const text = await answerQuestion(parsed.data, key, process.env.GEMINI_MODEL || "gemini-3.8-flash");
    return response(request, { text });
  } catch (error) { return failure(request, error); }
}
