import { o as getRequest } from "./ssr.mjs";
import { O as requireActive, _ as loadMember, k as str, u as db } from "./kit.server-CcldLS29.mjs";
import { createHash } from "node:crypto";
//#region node_modules/.nitro/vite/services/ssr/assets/nearby.server-DjaIFqD-.js
/**
* Same-network discovery. Two people are "nearby" when they reach the server
* from the same public IP (same Wi-Fi / office router). The room id is a salted
* hash of that IP, so raw addresses are never stored or shown.
*/
function roomForRequest() {
	const headers = getRequest().headers;
	const ip = headers.get("x-vercel-forwarded-for") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
	const salt = process.env.BETTER_AUTH_SECRET ?? "pincode-nearby";
	return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}
var PEER_TTL_SECONDS = 15;
var KINDS = /* @__PURE__ */ new Set([
	"offer",
	"answer",
	"ice",
	"bye"
]);
async function nearbyPoll(userId, input) {
	const sql = await db();
	const member = requireActive(await loadMember(sql, userId));
	const room = roomForRequest();
	await sql`
    insert into nearby_peers (user_id, room, name, last_seen) values (${userId}, ${room}, ${member.name}, now())
    on conflict (user_id) do update set room = excluded.room, name = excluded.name, last_seen = now()
  `;
	const peers = await sql`
    select user_id, name from nearby_peers
    where room = ${room} and user_id <> ${userId} and last_seen > now() - ${PEER_TTL_SECONDS} * interval '1 second'
    order by name
  `;
	const signals = await sql`
    select id, from_user, kind, payload from nearby_signals
    where to_user = ${userId} and id > ${Number.isFinite(input.after) ? Number(input.after) : 0} and created_at > now() - interval '2 minutes'
    order by id limit 200
  `;
	if (Math.random() < .1) {
		await sql`delete from nearby_signals where created_at < now() - interval '5 minutes'`;
		await sql`delete from nearby_peers where last_seen < now() - interval '1 day'`;
	}
	return {
		peers: peers.map((row) => ({
			userId: str(row, "user_id"),
			name: str(row, "name")
		})),
		signals: signals.map((row) => ({
			id: Number(row.id),
			from: str(row, "from_user"),
			kind: str(row, "kind"),
			payload: str(row, "payload")
		}))
	};
}
async function nearbySend(userId, input) {
	const sql = await db();
	requireActive(await loadMember(sql, userId));
	if (!KINDS.has(input.kind)) throw new Error("Unknown message.");
	if (typeof input.payload !== "string" || input.payload.length > 16e3) throw new Error("Message too large.");
	const room = roomForRequest();
	if (!(await sql`
    select 1 as ok from nearby_peers where user_id = ${input.to} and room = ${room} and last_seen > now() - ${30} * interval '1 second'
  `)[0]) throw new Error("That person is no longer on your network.");
	await sql`insert into nearby_signals (room, from_user, to_user, kind, payload) values (${room}, ${userId}, ${input.to}, ${input.kind}, ${input.payload})`;
	return { ok: true };
}
//#endregion
export { nearbyPoll, nearbySend };
