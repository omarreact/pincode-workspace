// Ported from the admin app (tests/google-business.test.mjs); paths mapped by ./paths.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { plainTextCaption, postPreview, validPublicUrl } from "../../src/server/infra/google-business/content.ts";
import { file as source } from "./paths.mjs";

test("strips common unsupported Markdown and HTML from business copy", () => {
  const formatted = plainTextCaption("## **Hello** [PINCODE IT](https://pincodeit.com) <strong>team</strong>");
  assert.equal(formatted, "Hello PINCODE IT team");
});
test("supports Bangla campaign text without removing characters", () => {
  const summary = plainTextCaption("ওয়েবসাইটের নিরাপত্তা নিয়ে চিন্তিত?");
  assert.equal(summary, "ওয়েবসাইটের নিরাপত্তা নিয়ে চিন্তিত?");
});
test("creates a structured standard Local Post preview with a CTA", () => {
  const result = postPreview({ caption: "**New website** launch", action: "LEARN_MORE", url: "https://pincodeit.com/" });
  assert.equal(result.topicType, "STANDARD");
  assert.equal(result.summary, "New website launch");
  assert.equal(result.callToAction?.url, "https://pincodeit.com/");
  assert.equal(result.media, undefined);
});
test("limits post length and requires HTTPS public URLs", () => {
  assert.throws(() => postPreview({ caption: "A".repeat(1501), action: "CALL" }));
  assert.throws(() => postPreview({ caption: "Ready", action: "LEARN_MORE", url: "http://example.org" }));
  assert.throws(() => postPreview({ caption: "Ready", action: "LEARN_MORE", url: "https://localhost" }));
  assert.equal(validPublicUrl("https://pincodeit.com/help"), "https://pincodeit.com/help");
});
test("allows public HTTPS campaign image URLs", () => {
  const result = postPreview({ caption: "New service", action: "CALL", imageUrl: "https://cdn.example.com/post.jpg" });
  assert.equal(result.media?.[0].mediaFormat, "PHOTO");
  assert.equal(result.media?.[0].sourceUrl, "https://cdn.example.com/post.jpg");
});
test("publishing is admin-only, same-origin checked, explicitly confirmed and disabled by default", () => {
  const guard = source("lib/google-business/route-guard.ts");
  const publish = source("app/api/google-business/publish/route.ts");
  const oauth = source("app/api/google-business/oauth/callback/route.ts");
  assert.match(guard, /getUser\(/);
  assert.match(guard, /sec-fetch-site/);
  assert.match(publish, /GBP_WRITES_ENABLED/);
  assert.match(publish, /z\.literal\("PUBLISH"\)/);
  assert.match(oauth, /timingSafeEqual/);
  assert.match(oauth, /persistRefreshToken/);
});
test("location field edits use an explicit allowlist and validateOnly", () => {
  const route = source("app/api/google-business/location/route.ts");
  const client = source("lib/google-business/server.ts");
  assert.match(route, /z\.enum\(\["websiteUri","phoneNumbers","regularHours","storefrontAddress"\]\)/);
  assert.match(route, /z\.literal\("UPDATE_LOCATION"\)/);
  assert.match(client, /updateMask/);
  assert.match(client, /validateOnly/);
});
test("the Google Business page sits behind Infrastructure access and the OAuth client is separate", () => {
  // The workspace shell replaces the admin page; the /infra layout checks infra access and every route calls getUser().
  assert.match(source("src/views/infra/layout.tsx"), /myInfraAccess/);
  const server = source("lib/google-business/server.ts");
  assert.match(server, /GBP_CLIENT_ID/);
  assert.match(server, /\/api\/infra\/google-business\/oauth\/callback/);
});
