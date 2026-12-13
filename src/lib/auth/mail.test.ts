import assert from "node:assert/strict";
import { test } from "node:test";
import { escapeHtml, mailConfigured, verificationEmail, verificationRequired } from "./mail.server.ts";

test("mail is off without both settings", () => {
  assert.equal(mailConfigured({}), false);
  assert.equal(mailConfigured({ RESEND_API_KEY: "k" }), false);
  assert.equal(mailConfigured({ RESEND_API_KEY: "k", MAIL_FROM: "a@b.co" }), true);
});

test("verification is never required unless mail works and the switch is on", () => {
  assert.equal(verificationRequired({ EMAIL_VERIFICATION_REQUIRED: "1" }), false);
  assert.equal(verificationRequired({ RESEND_API_KEY: "k", MAIL_FROM: "a@b.co" }), false);
  assert.equal(verificationRequired({ RESEND_API_KEY: "k", MAIL_FROM: "a@b.co", EMAIL_VERIFICATION_REQUIRED: "1" }), true);
});

test("the email escapes the display name", () => {
  assert.equal(escapeHtml(`<b>"x"</b>`), "&lt;b&gt;&quot;x&quot;&lt;/b&gt;");
  assert.ok(!verificationEmail("<script>", "https://x.test/v").html.includes("<script>"));
});
