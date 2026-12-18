import { z } from "zod";
import { createRequire } from "node:module";
const sodium = createRequire(import.meta.url)("libsodium-wrappers") as typeof import("libsodium-wrappers");
import { mutate, ControlPlaneError } from "@/server/infra/control-plane/api";
import { githubClient } from "@/server/infra/control-plane/github";
const repository = z.string().regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/);
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("settings"), repository,
    description: z.string().max(300).optional(),
    hasIssues: z.boolean().optional(),
    hasWiki: z.boolean().optional(),
  }).strict(),
  z.object({
    action: z.literal("webhook"), repository,
    url: z.string().url().max(600),
    events: z.array(z.enum(["push", "pull_request", "deployment_status"])).min(1).max(3),
    secret: z.string().min(16).max(500),
  }).strict(),
  z.object({
    action: z.literal("secret"), repository,
    name: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/).max(100),
    value: z.string().min(1).max(16000),
  }).strict(),
]);

export async function POST(request: Request) {
  return mutate(request, schema, async data => {
    const [owner, repo] = data.repository.split("/");
    const configuredOwner = process.env.GITHUB_OWNER || "omarreact";
    if (owner.toLowerCase() !== configuredOwner.toLowerCase())
      throw new ControlPlaneError(403, "repo_scope", "Only managed GitHub repositories are supported");
    const github = githubClient();

    try {
      if (data.action === "settings") {
        if (data.description === undefined && data.hasIssues === undefined && data.hasWiki === undefined)
          throw new ControlPlaneError(400, "no_changes", "Specify at least one setting");
        await github.repos.update({
          owner, repo,
          ...(data.description === undefined ? {} : { description: data.description }),
          ...(data.hasIssues === undefined ? {} : { has_issues: data.hasIssues }),
          ...(data.hasWiki === undefined ? {} : { has_wiki: data.hasWiki }),
        });
        return { ok: true, action: "settings" };
      }

      if (data.action === "webhook") {
        const uri = new URL(data.url);
        const allowedHosts = (process.env.CONTROL_PLANE_WEBHOOK_HOSTS || "")
          .split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
        if (uri.protocol !== "https:" || !allowedHosts.includes(uri.hostname) ||
            uri.username || uri.password || uri.port || uri.hash) {
          throw new ControlPlaneError(403, "webhook_host", "Webhook destination must be an approved HTTPS host");
        }
        const result = await github.repos.createWebhook({
          owner, repo, name: "web", active: true, events: data.events,
          config: { url: uri.toString(), content_type: "json", insecure_ssl: "0", secret: data.secret },
        });
        return { ok: true, action: "webhook", id: result.data.id };
      }

      const publicKey = await github.actions.getRepoPublicKey({ owner, repo });
      await sodium.ready;
      const encrypted = sodium.crypto_box_seal(
        sodium.from_string(data.value),
        sodium.from_base64(publicKey.data.key, sodium.base64_variants.ORIGINAL),
      );
      await github.actions.createOrUpdateRepoSecret({
        owner, repo, secret_name: data.name,
        encrypted_value: sodium.to_base64(encrypted, sodium.base64_variants.ORIGINAL),
        key_id: publicKey.data.key_id,
      });
      return { ok: true, action: "secret", name: data.name };
    } catch (error) {
      if (error instanceof ControlPlaneError) throw error;
      const status = error && typeof error === "object" && "status" in error ? Number(error.status) : 502;
      throw new ControlPlaneError(status === 429 ? 429 : 502, "github_api_error", "GitHub refused this operation (" + status + ")");
    }
  });
}
