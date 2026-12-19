// Ported unchanged from the admin app (app/api/public/enquiries). Public by design: the pincodeit.com
// contact form. Guard: readInput() only accepts the two pincodeit.com origins, JSON, 40 KB; saveEnquiry() rate-limits.
import { enquirySchema } from "./support/schema";
import { failure, preflight, readInput, response, SupportError } from "./support/http";
import { saveEnquiry } from "./support/store";
export const OPTIONS = preflight;
export async function POST(request: Request) {
  try {
    const parsed = enquirySchema.safeParse(await readInput(request));
    if (!parsed.success) throw new SupportError(400, "Check your service choices, contact details and consent, then try again.");
    const reference = await saveEnquiry(request, parsed.data);
    return response(request, { reference, message: "Your enquiry reached the PINCODE IT support inbox." }, 201);
  } catch (error) { return failure(request, error); }
}
