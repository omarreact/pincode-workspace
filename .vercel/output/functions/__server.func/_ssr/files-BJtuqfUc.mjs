import { o as __toESM } from "../_runtime.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { r as useQueryClient, t as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { b as shortStamp, h as errText, u as bytes } from "./format-bIM7_chS.mjs";
import { H as loadProjects, L as loadFiles, at as readFile, ft as revokeShare, k as listMembers, p as createShare, u as createFolder, w as grantFile, x as fileAction } from "./fns-Bs_uODrB.mjs";
import { a as Field, c as Page, i as Empty, l as Select, n as Button, o as Input, r as Card } from "./ui-DetE83IR.mjs";
import { n as uploadInChunks, t as fileDownloadUrl } from "./transfer-Co4cEWOK.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/files-BJtuqfUc.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function FilesPage({ view = "browse", folder, project }) {
	const client = useQueryClient();
	const listing = useQuery({
		queryKey: [
			"files",
			view,
			folder ?? "",
			project ?? ""
		],
		queryFn: () => loadFiles({ data: {
			view,
			folderId: folder,
			projectId: project
		} })
	});
	const projects = useQuery({
		queryKey: ["projects"],
		queryFn: () => loadProjects({ data: {} })
	});
	const [folderName, setFolderName] = (0, import_react.useState)("");
	const [progress, setProgress] = (0, import_react.useState)(null);
	const data = listing.data;
	async function refresh() {
		await client.invalidateQueries({ queryKey: ["files"] });
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: view === "browse" ? "File manager" : view === "shared" ? "Shared with me" : view === "recent" ? "Recent files" : view === "starred" ? "Starred" : view === "trash" ? "Trash" : "File activity",
		lede: "Files are stored on the office file store when this server has a data directory. Large archives upload in pieces, with progress, and are checked with SHA-256.",
		children: [view === "browse" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center gap-2 text-sm",
			children: [
				(data?.crumbs ?? []).map((crumb) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/files",
					search: {
						folder: crumb.id ?? void 0,
						project
					},
					className: "text-accent",
					children: crumb.name
				}, crumb.id ?? "root")),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "ml-auto flex gap-2",
					onSubmit: async (event) => {
						event.preventDefault();
						try {
							await createFolder({ data: {
								name: folderName,
								parentId: folder,
								projectId: project
							} });
							setFolderName("");
							await refresh();
						} catch (error) {
							toast.error(errText(error));
						}
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: folderName,
						onChange: (event) => setFolderName(event.target.value),
						placeholder: "New folder"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						variant: "outline",
						children: "Create"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
					value: project ?? "",
					onChange: (event) => {
						window.location.assign(event.target.value ? `/files?project=${event.target.value}` : "/files");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "",
						children: "Any project"
					}), (projects.data ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: item.id,
						children: item.name
					}, item.id))]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "pin-btn-primary inline-flex h-10 cursor-pointer items-center rounded-full px-4 text-sm font-semibold",
					children: [progress != null ? `Uploading ${Math.round(progress * 100)}%` : "Upload", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "hidden",
						type: "file",
						onChange: async (event) => {
							const file = event.target.files?.[0];
							event.target.value = "";
							if (!file) return;
							try {
								setProgress(0);
								await uploadInChunks(file, {
									folderId: folder,
									projectId: project
								}, setProgress);
								toast.success("Uploaded.");
								await refresh();
							} catch (error) {
								toast.error(errText(error));
							} finally {
								setProgress(null);
							}
						}
					})]
				})
			]
		}) : null, view === "activity" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: (data?.activity ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "border-t border-line py-2 text-sm first:border-0",
			children: [
				item.actor,
				" ",
				item.action,
				" ",
				item.detail,
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-muted",
					children: shortStamp(item.createdAt)
				})
			]
		}, item.id)) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-2",
			children: [
				(data?.folders ?? []).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/files",
					search: {
						folder: item.id,
						project
					},
					className: "rounded-md border border-line bg-surface px-3 py-3 text-sm font-medium",
					children: item.name
				}, item.id)),
				(data?.files ?? []).map((file) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/files/$id",
							params: { id: file.id },
							className: "font-medium",
							children: file.name
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs text-muted",
							children: [
								bytes(file.sizeBytes),
								" · v",
								file.version,
								" · ",
								file.ownerName
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								onClick: async () => {
									await fileAction({ data: {
										id: file.id,
										action: "star"
									} });
									await refresh();
								},
								children: file.starred ? "Unstar" : "Star"
							}), view === "trash" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								onClick: async () => {
									await fileAction({ data: {
										id: file.id,
										action: "restore"
									} });
									await refresh();
								},
								children: "Restore"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								onClick: async () => {
									await fileAction({ data: {
										id: file.id,
										action: "trash"
									} });
									await refresh();
								},
								children: "Trash"
							})]
						})
					]
				}, file.id)),
				(data?.files ?? []).length === 0 && (data?.folders ?? []).length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					title: "Nothing in this view",
					body: "Upload a document, archive, image, or source file. The office limit starts at 500 MB."
				}) : null
			]
		})]
	});
}
function FileDetail({ id }) {
	const client = useQueryClient();
	const file = useQuery({
		queryKey: ["file", id],
		queryFn: () => readFile({ data: { id } })
	});
	const members = useQuery({
		queryKey: ["members"],
		queryFn: () => listMembers()
	});
	const [shareUser, setShareUser] = (0, import_react.useState)("");
	const [name, setName] = (0, import_react.useState)("");
	const data = file.data;
	if (file.isPending) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-40 animate-pulse rounded-lg bg-surface-2" });
	if (file.isError || !data) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
		title: "File unavailable",
		body: file.error ? errText(file.error) : "Not found."
	});
	const preview = data.preview === "image" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: data.content ? `data:${data.mime};base64,${data.content}` : fileDownloadUrl(id),
		alt: data.file.name,
		className: "max-h-96 rounded-md border border-line"
	}) : data.preview === "text" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
		className: "max-h-96 overflow-auto rounded-md bg-surface-2 p-3 font-mono text-xs",
		children: data.text
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-sm text-muted",
		children: "Preview is not available for this type. Download streams the file instead of loading it into the page."
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Page, {
		title: data.file.name,
		lede: `${bytes(data.file.sizeBytes)} · version ${data.file.version} · ${data.file.ownerName}${data.sha256 ? ` · ${data.sha256.slice(0, 12)}` : ""}`,
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
			className: "pin-btn-primary inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold",
			href: fileDownloadUrl(id),
			children: "Download"
		}),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: preview }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 lg:grid-cols-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "flex gap-2",
					onSubmit: async (event) => {
						event.preventDefault();
						await fileAction({ data: {
							id,
							action: "rename",
							name
						} });
						toast.success("Renamed.");
						await client.invalidateQueries({ queryKey: ["file", id] });
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
						value: name,
						onChange: (event) => setName(event.target.value),
						placeholder: "Rename"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						variant: "outline",
						children: "Rename"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-3 flex flex-wrap gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: async () => {
							const copy = await fileAction({ data: {
								id,
								action: "copy"
							} });
							toast.success("Copied.");
							if (copy && "id" in copy && copy.id) window.location.assign(`/files/${copy.id}`);
						},
						children: "Copy"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						onClick: async () => {
							await fileAction({ data: {
								id,
								action: "trash"
							} });
							toast.success("Moved to trash.");
						},
						children: "Trash"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "mt-4 text-sm font-semibold",
					children: "Versions"
				}),
				data.versions.map((version) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex items-center justify-between text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"v",
						version.version,
						" · ",
						version.name
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: "text-xs text-accent",
						onClick: async () => {
							await fileAction({ data: {
								id,
								action: "restore-version",
								versionId: version.id
							} });
							await client.invalidateQueries({ queryKey: ["file", id] });
						},
						children: "Restore"
					})]
				}, version.id))
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-sm font-semibold",
					children: "Share with a teammate"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "mt-2 flex gap-2",
					onSubmit: async (event) => {
						event.preventDefault();
						try {
							await grantFile({ data: {
								fileId: id,
								userId: shareUser
							} });
							toast.success("Access granted.");
						} catch (error) {
							toast.error(errText(error));
						}
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, {
						value: shareUser,
						onChange: (event) => setShareUser(event.target.value),
						required: true,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "Teammate"
						}), (members.data ?? []).map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: member.userId,
							children: member.name
						}, member.userId))]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						variant: "outline",
						children: "Grant"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					className: "mt-3",
					variant: "outline",
					onClick: async () => {
						try {
							const share = await createShare({ data: {
								fileId: id,
								days: 7
							} });
							await navigator.clipboard.writeText(`${window.location.origin}/s/${share.token}`);
							toast.success("Expiring link copied.");
							await client.invalidateQueries({ queryKey: ["file", id] });
						} catch (error) {
							toast.error(errText(error));
						}
					},
					children: "Copy 7-day link"
				}),
				data.shares.map((share) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex items-center justify-between text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "truncate",
						children: [
							share.token.slice(0, 10),
							"… ",
							share.expiresAt ? `until ${shortStamp(share.expiresAt)}` : ""
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: async () => {
							await revokeShare({ data: { id: share.id } });
							await client.invalidateQueries({ queryKey: ["file", id] });
						},
						children: "Revoke"
					})]
				}, share.id)),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Replace with a new version",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "file",
						onChange: async (event) => {
							const next = event.target.files?.[0];
							if (!next) return;
							try {
								await uploadInChunks(next, { replaceId: id });
								toast.success("New version saved.");
								await client.invalidateQueries({ queryKey: ["file", id] });
							} catch (error) {
								toast.error(errText(error));
							}
						}
					})
				})
			] })]
		})]
	});
}
//#endregion
export { FilesPage as n, FileDetail as t };
