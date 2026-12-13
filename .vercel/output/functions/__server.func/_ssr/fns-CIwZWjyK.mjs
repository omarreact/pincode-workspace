import { i as TSS_SERVER_FUNCTION, r as createServerFn } from "./ssr.mjs";
import { t as authMiddleware } from "./middleware-D4roltU6.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/fns-CIwZWjyK.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
function pass(value) {
	return value;
}
var boot_createServerFn_handler = createServerRpc({
	id: "59c0a07903faf3cffe120649eb44e61d8eb0da62784c320789d2d0a832e64a16",
	name: "boot",
	filename: "src/server/fns.ts"
}, (opts) => boot.__executeServer(opts));
var boot = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(boot_createServerFn_handler, async ({ context }) => (await import("./people.server-XUfkYZFk.mjs")).bootWorkspace(context.userId));
var completeSetup_createServerFn_handler = createServerRpc({
	id: "33f69091ccc941a56a6fe3b53ab268fe4683818b2b961e4fac6a8d22ec5539a2",
	name: "completeSetup",
	filename: "src/server/fns.ts"
}, (opts) => completeSetup.__executeServer(opts));
var completeSetup = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input) => input).handler(completeSetup_createServerFn_handler, async ({ context, data }) => (await import("./people.server-XUfkYZFk.mjs")).completeSetup(context.userId, data));
var updateMe_createServerFn_handler = createServerRpc({
	id: "8df78e587c074a014dbe7cd802688132cce5c2b450d4c33a86912033121369ac",
	name: "updateMe",
	filename: "src/server/fns.ts"
}, (opts) => updateMe.__executeServer(opts));
var updateMe = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(updateMe_createServerFn_handler, async ({ context, data }) => (await import("./people.server-XUfkYZFk.mjs")).updateMe(context.userId, data));
var listMembers_createServerFn_handler = createServerRpc({
	id: "6ce12f57fd6b4c932d2e50e69d8c5479f64b224ef080e1f0b06cae88ebe62b32",
	name: "listMembers",
	filename: "src/server/fns.ts"
}, (opts) => listMembers.__executeServer(opts));
var listMembers = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(listMembers_createServerFn_handler, async ({ context }) => (await import("./people.server-XUfkYZFk.mjs")).listMembers(context.userId));
var updateMember_createServerFn_handler = createServerRpc({
	id: "bfdc0c5472f11a85ca8811a361091ed06918c46b385f17af1f262e51bde20ee0",
	name: "updateMember",
	filename: "src/server/fns.ts"
}, (opts) => updateMember.__executeServer(opts));
var updateMember = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(updateMember_createServerFn_handler, async ({ context, data }) => (await import("./people.server-XUfkYZFk.mjs")).updateMember(context.userId, data));
var inviteMember_createServerFn_handler = createServerRpc({
	id: "9b08181b9a690c5c441c790854da96eb4464ad4d55298144d78b34a8ae44cf0d",
	name: "inviteMember",
	filename: "src/server/fns.ts"
}, (opts) => inviteMember.__executeServer(opts));
var inviteMember = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(inviteMember_createServerFn_handler, async ({ context, data }) => (await import("./people.server-XUfkYZFk.mjs")).inviteMember(context.userId, data));
var listInvites_createServerFn_handler = createServerRpc({
	id: "0e0de5cf002a67ee6f12a2096970e8bd524e833c18d6b754a979e70db4f71c77",
	name: "listInvites",
	filename: "src/server/fns.ts"
}, (opts) => listInvites.__executeServer(opts));
var listInvites = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(listInvites_createServerFn_handler, async ({ context }) => (await import("./people.server-XUfkYZFk.mjs")).listInvites(context.userId));
var revokeInvite_createServerFn_handler = createServerRpc({
	id: "f3aedc519e7020c40e49638aec92107518c36927d3d2945e5053e50f2121be5b",
	name: "revokeInvite",
	filename: "src/server/fns.ts"
}, (opts) => revokeInvite.__executeServer(opts));
var revokeInvite = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(revokeInvite_createServerFn_handler, async ({ context, data }) => (await import("./people.server-XUfkYZFk.mjs")).revokeInvite(context.userId, data.id));
var listDepartments_createServerFn_handler = createServerRpc({
	id: "ae8aaa20e04dba22958fbe760283602395b4a8c8211d7ca068457983b91e3b05",
	name: "listDepartments",
	filename: "src/server/fns.ts"
}, (opts) => listDepartments.__executeServer(opts));
var listDepartments = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(listDepartments_createServerFn_handler, async ({ context }) => (await import("./people.server-XUfkYZFk.mjs")).listDepartments(context.userId));
var renameDepartment_createServerFn_handler = createServerRpc({
	id: "56f52f48da67d92246a8592fc2f43c7bf23a252a8c08d60fce47a23592f6e0f1",
	name: "renameDepartment",
	filename: "src/server/fns.ts"
}, (opts) => renameDepartment.__executeServer(opts));
var renameDepartment = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(renameDepartment_createServerFn_handler, async ({ context, data }) => (await import("./people.server-XUfkYZFk.mjs")).renameDepartment(context.userId, data));
var loadDashboard_createServerFn_handler = createServerRpc({
	id: "6f5ee3f64c84b16f3c51ec6f17e7db04f5812efd9b2338fafd58de5df83f37b3",
	name: "loadDashboard",
	filename: "src/server/fns.ts"
}, (opts) => loadDashboard.__executeServer(opts));
var loadDashboard = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(loadDashboard_createServerFn_handler, async ({ context, data }) => (await import("./people.server-XUfkYZFk.mjs")).dashboard(context.userId, data));
var loadActivity_createServerFn_handler = createServerRpc({
	id: "d7b19843479801092b11d3cb1018716292077b8f5bde0e771ad945d266875316",
	name: "loadActivity",
	filename: "src/server/fns.ts"
}, (opts) => loadActivity.__executeServer(opts));
var loadActivity = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(loadActivity_createServerFn_handler, async ({ context }) => (await import("./people.server-XUfkYZFk.mjs")).activityFeed(context.userId));
var searchWorkspace_createServerFn_handler = createServerRpc({
	id: "cfd3db836a0c6edc32e10ec8784d0e4a3d13652b2cdf03e86742af22cc4bcaae",
	name: "searchWorkspace",
	filename: "src/server/fns.ts"
}, (opts) => searchWorkspace.__executeServer(opts));
var searchWorkspace = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(searchWorkspace_createServerFn_handler, async ({ context, data }) => (await import("./people.server-XUfkYZFk.mjs")).searchAll(context.userId, data.q));
var loadNotifications_createServerFn_handler = createServerRpc({
	id: "9bf84bf5a9e5193c43c23186e9e7e4bc1ab4de7876b82fbf263bc29309aac07c",
	name: "loadNotifications",
	filename: "src/server/fns.ts"
}, (opts) => loadNotifications.__executeServer(opts));
var loadNotifications = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(loadNotifications_createServerFn_handler, async ({ context }) => (await import("./people.server-XUfkYZFk.mjs")).listNotifications(context.userId));
var readNotification_createServerFn_handler = createServerRpc({
	id: "81d6eac62a83c4e860dbe250c80b863fb1a94a310cf7b1bbf14bc1992c98a6d5",
	name: "readNotification",
	filename: "src/server/fns.ts"
}, (opts) => readNotification.__executeServer(opts));
var readNotification = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(readNotification_createServerFn_handler, async ({ context, data }) => (await import("./people.server-XUfkYZFk.mjs")).markNotification(context.userId, data.id));
var readAllNotifications_createServerFn_handler = createServerRpc({
	id: "fe06dbf5ead3414a0d4b614ad359b42fd5c65f33bbbbaecb8350290b0e52d1d6",
	name: "readAllNotifications",
	filename: "src/server/fns.ts"
}, (opts) => readAllNotifications.__executeServer(opts));
var readAllNotifications = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(readAllNotifications_createServerFn_handler, async ({ context }) => (await import("./people.server-XUfkYZFk.mjs")).markAllNotifications(context.userId));
var loadProjects_createServerFn_handler = createServerRpc({
	id: "84ae95830aff9bda520ca4387c1a4eb179195114d3a2acfe53527844e5bcc47b",
	name: "loadProjects",
	filename: "src/server/fns.ts"
}, (opts) => loadProjects.__executeServer(opts));
var loadProjects = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(loadProjects_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).listProjects(context.userId, data.status));
var loadProject_createServerFn_handler = createServerRpc({
	id: "e8db74e9d3fd6f0ee2432c873a19c1cd6c013dfe74c655442d40fb1104f832f9",
	name: "loadProject",
	filename: "src/server/fns.ts"
}, (opts) => loadProject.__executeServer(opts));
var loadProject = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(loadProject_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).getProject(context.userId, data.id));
var createProject_createServerFn_handler = createServerRpc({
	id: "7a5f1eb94c544ba29b9b2e1f6828e8894a81569659862b92e2f6852c59c5e19c",
	name: "createProject",
	filename: "src/server/fns.ts"
}, (opts) => createProject.__executeServer(opts));
var createProject = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(createProject_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).createProject(context.userId, data));
var updateProject_createServerFn_handler = createServerRpc({
	id: "b1fe8087838a833f07f9a104abc549250d15d6fd9a1b9463b12aa5ebee3d348d",
	name: "updateProject",
	filename: "src/server/fns.ts"
}, (opts) => updateProject.__executeServer(opts));
var updateProject = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(updateProject_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).updateProject(context.userId, data));
var setProjectMembers_createServerFn_handler = createServerRpc({
	id: "37c3259bdb648101ed2892a7e7423f98eb82fe5494a61f191e82fcfc62dc3edc",
	name: "setProjectMembers",
	filename: "src/server/fns.ts"
}, (opts) => setProjectMembers.__executeServer(opts));
var setProjectMembers = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(setProjectMembers_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).setProjectMembers(context.userId, data));
var loadTemplates_createServerFn_handler = createServerRpc({
	id: "4d1c3df915fb5828c3b548999ff33e6f83412a7e1d01a9ac077d1f7ed9a2e64c",
	name: "loadTemplates",
	filename: "src/server/fns.ts"
}, (opts) => loadTemplates.__executeServer(opts));
var loadTemplates = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(loadTemplates_createServerFn_handler, async ({ context }) => (await import("./work.server-C9TL2ZjA.mjs")).listTemplates(context.userId));
var saveTemplate_createServerFn_handler = createServerRpc({
	id: "61c2c518f5a94602a7fdcb7b0301c8cd27ef941071795bc01609543792e0294f",
	name: "saveTemplate",
	filename: "src/server/fns.ts"
}, (opts) => saveTemplate.__executeServer(opts));
var saveTemplate = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(saveTemplate_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).saveTemplate(context.userId, data));
var deleteTemplate_createServerFn_handler = createServerRpc({
	id: "6ece24cc24cabcd97812134cda00f747aa91c1b28ba2da376a12569aac6b77f1",
	name: "deleteTemplate",
	filename: "src/server/fns.ts"
}, (opts) => deleteTemplate.__executeServer(opts));
var deleteTemplate = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(deleteTemplate_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).deleteTemplate(context.userId, data.id));
var createFromTemplate_createServerFn_handler = createServerRpc({
	id: "caf914f832a1ceb71ff406038c4b67785d813e11a269d4390a5d10228453c96d",
	name: "createFromTemplate",
	filename: "src/server/fns.ts"
}, (opts) => createFromTemplate.__executeServer(opts));
var createFromTemplate = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(createFromTemplate_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).createFromTemplate(context.userId, data.templateId));
var loadMilestones_createServerFn_handler = createServerRpc({
	id: "c08d22a154d9b6696c5e018d42d90f90d4c1de7e6e9ee264d2fb4cf6f236a7e1",
	name: "loadMilestones",
	filename: "src/server/fns.ts"
}, (opts) => loadMilestones.__executeServer(opts));
var loadMilestones = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(loadMilestones_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).listMilestones(context.userId, data.projectId));
var saveMilestone_createServerFn_handler = createServerRpc({
	id: "308cb28b9c7384cd5b23513c207f9675c6e1c2b9e5e216cd1dfa3f285bff2008",
	name: "saveMilestone",
	filename: "src/server/fns.ts"
}, (opts) => saveMilestone.__executeServer(opts));
var saveMilestone = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(saveMilestone_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).saveMilestone(context.userId, data));
var deleteMilestone_createServerFn_handler = createServerRpc({
	id: "e066f2573bb36a1896c4f5c524f3f96de59da5c8a6064ea9ce254f398eda1dbc",
	name: "deleteMilestone",
	filename: "src/server/fns.ts"
}, (opts) => deleteMilestone.__executeServer(opts));
var deleteMilestone = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(deleteMilestone_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).deleteMilestone(context.userId, data.id));
var loadTasks_createServerFn_handler = createServerRpc({
	id: "786696bd9983695b24e7c68a53dfb81abaf7e5414f2e85d9f3ff4d50e352902b",
	name: "loadTasks",
	filename: "src/server/fns.ts"
}, (opts) => loadTasks.__executeServer(opts));
var loadTasks = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(loadTasks_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).listTasks(context.userId, data));
var loadTask_createServerFn_handler = createServerRpc({
	id: "a37d8a864e1d546096358e13c0476c9d6749b82538a5df91937f50fa8fc79ccc",
	name: "loadTask",
	filename: "src/server/fns.ts"
}, (opts) => loadTask.__executeServer(opts));
var loadTask = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(loadTask_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).getTask(context.userId, data.id));
var createTask_createServerFn_handler = createServerRpc({
	id: "f98e9cbc1cb99497a6cea05d28eacf078b29a18e9c3069601912a64e6d572921",
	name: "createTask",
	filename: "src/server/fns.ts"
}, (opts) => createTask.__executeServer(opts));
var createTask = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(createTask_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).createTask(context.userId, data));
var updateTask_createServerFn_handler = createServerRpc({
	id: "2d9662e6867f149ea40c544e587e471d9a73052e7c2f917fa988db09351b8982",
	name: "updateTask",
	filename: "src/server/fns.ts"
}, (opts) => updateTask.__executeServer(opts));
var updateTask = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(updateTask_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).updateTask(context.userId, data));
var bulkUpdateTasks_createServerFn_handler = createServerRpc({
	id: "ad76613fd054ab536fd3ed39be37302084e2e45f7af8f1ecc7e2de5a3e77b374",
	name: "bulkUpdateTasks",
	filename: "src/server/fns.ts"
}, (opts) => bulkUpdateTasks.__executeServer(opts));
var bulkUpdateTasks = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(bulkUpdateTasks_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).bulkUpdateTasks(context.userId, data));
var addComment_createServerFn_handler = createServerRpc({
	id: "866f99526c91611f801e495fee077a79784b62b5c2b22ebd099d0f1880a29b8e",
	name: "addComment",
	filename: "src/server/fns.ts"
}, (opts) => addComment.__executeServer(opts));
var addComment = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(addComment_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).addComment(context.userId, data));
var setDependency_createServerFn_handler = createServerRpc({
	id: "c1c716e861e37a6e86d3e9f586998de610ef5b986490c14d3d8d1c699297b551",
	name: "setDependency",
	filename: "src/server/fns.ts"
}, (opts) => setDependency.__executeServer(opts));
var setDependency = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(setDependency_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).setDependency(context.userId, data));
var removeDependency_createServerFn_handler = createServerRpc({
	id: "fc33f286fd6ebfe6e7503f35803518fa2b9082dbf53170ffdff02defcfaf97f3",
	name: "removeDependency",
	filename: "src/server/fns.ts"
}, (opts) => removeDependency.__executeServer(opts));
var removeDependency = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(removeDependency_createServerFn_handler, async ({ context, data }) => (await import("./work.server-C9TL2ZjA.mjs")).removeDependency(context.userId, data));
var loadSamples_createServerFn_handler = createServerRpc({
	id: "34abdf81f4888ea6ad18fd093585c0024f4d047ff6151c5303cbec7a7dcf975a",
	name: "loadSamples",
	filename: "src/server/fns.ts"
}, (opts) => loadSamples.__executeServer(opts));
var loadSamples = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(loadSamples_createServerFn_handler, async ({ context }) => (await import("./work.server-C9TL2ZjA.mjs")).loadSamples(context.userId));
var clearSamples_createServerFn_handler = createServerRpc({
	id: "17da5320f67b849fe44a7e04b405bc4d3866976c2b44ce3190d67c2c95791c23",
	name: "clearSamples",
	filename: "src/server/fns.ts"
}, (opts) => clearSamples.__executeServer(opts));
var clearSamples = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(clearSamples_createServerFn_handler, async ({ context }) => (await import("./work.server-C9TL2ZjA.mjs")).clearSamples(context.userId));
var loadChannels_createServerFn_handler = createServerRpc({
	id: "83ecc915b81d02ca6ce31d06def279b39dd952e5e239ce804aed94f1fbd85275",
	name: "loadChannels",
	filename: "src/server/fns.ts"
}, (opts) => loadChannels.__executeServer(opts));
var loadChannels = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(loadChannels_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).listChannels(context.userId, data.scope));
var openChannel_createServerFn_handler = createServerRpc({
	id: "6e130e1935a39a24525679c3e8916a30b537dbe416b509c5a1368ba3d4852445",
	name: "openChannel",
	filename: "src/server/fns.ts"
}, (opts) => openChannel.__executeServer(opts));
var openChannel = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(openChannel_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).openChannel(context.userId, data.id));
var syncChannel_createServerFn_handler = createServerRpc({
	id: "7f4d4fea954c73d48b799fded79d9801d3f22fee873064f45161faf45e60bd83",
	name: "syncChannel",
	filename: "src/server/fns.ts"
}, (opts) => syncChannel.__executeServer(opts));
var syncChannel = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(syncChannel_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).syncChannel(context.userId, data.id, data.after));
var issuePasswordReset_createServerFn_handler = createServerRpc({
	id: "f7cedce94801a4c4c8c858888911eabdb8ad2feae485a01b0392e6ffcfe1bd24",
	name: "issuePasswordReset",
	filename: "src/server/fns.ts"
}, (opts) => issuePasswordReset.__executeServer(opts));
var issuePasswordReset = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(issuePasswordReset_createServerFn_handler, async ({ context, data }) => (await import("./people.server-XUfkYZFk.mjs")).issuePasswordReset(context.userId, data.userId));
var completePasswordReset_createServerFn_handler = createServerRpc({
	id: "afd7777874c05e67759a80ef0258c09c92b97465d373a324f331c3b61861c50b",
	name: "completePasswordReset",
	filename: "src/server/fns.ts"
}, (opts) => completePasswordReset.__executeServer(opts));
var completePasswordReset = createServerFn({ method: "POST" }).validator(pass).handler(completePasswordReset_createServerFn_handler, async ({ data }) => (await import("./people.server-XUfkYZFk.mjs")).completePasswordReset(data));
var createChannel_createServerFn_handler = createServerRpc({
	id: "0e2e39487a91576e51c1fc5f534000f2021f11b76158d38ec2dc791050af043d",
	name: "createChannel",
	filename: "src/server/fns.ts"
}, (opts) => createChannel.__executeServer(opts));
var createChannel = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(createChannel_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).createChannel(context.userId, data));
var createDm_createServerFn_handler = createServerRpc({
	id: "b7a61931441c1525fa5a9463f3beb7e4bc5f633e227c2fa6bb7154a7658a688e",
	name: "createDm",
	filename: "src/server/fns.ts"
}, (opts) => createDm.__executeServer(opts));
var createDm = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(createDm_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).createDm(context.userId, data));
var sendMessage_createServerFn_handler = createServerRpc({
	id: "2bf3beec2be726887c9ea104cf1f458c5fbbe2188e54108689505bf247a38e6c",
	name: "sendMessage",
	filename: "src/server/fns.ts"
}, (opts) => sendMessage.__executeServer(opts));
var sendMessage = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(sendMessage_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).sendMessage(context.userId, data));
var editMessage_createServerFn_handler = createServerRpc({
	id: "a7c0d55679aa3fe53324e45860750de4bb5a7c5742b19074e409735f27bc394b",
	name: "editMessage",
	filename: "src/server/fns.ts"
}, (opts) => editMessage.__executeServer(opts));
var editMessage = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(editMessage_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).editMessage(context.userId, data));
var deleteMessage_createServerFn_handler = createServerRpc({
	id: "fb325312da7f0b4a05bff9a3e4a8b8dd4e3dfb5bfefdb749e451c2c31d3e483f",
	name: "deleteMessage",
	filename: "src/server/fns.ts"
}, (opts) => deleteMessage.__executeServer(opts));
var deleteMessage = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(deleteMessage_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).deleteMessage(context.userId, data.messageId));
var reactMessage_createServerFn_handler = createServerRpc({
	id: "072afea23025604d3955a2901a156cf0e33f236a4912f11db801dd59d8879820",
	name: "reactMessage",
	filename: "src/server/fns.ts"
}, (opts) => reactMessage.__executeServer(opts));
var reactMessage = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(reactMessage_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).reactMessage(context.userId, data));
var pinMessage_createServerFn_handler = createServerRpc({
	id: "21025325e7df9da99432685fd50b24237b1f83ba856ad1f507969216d619a435",
	name: "pinMessage",
	filename: "src/server/fns.ts"
}, (opts) => pinMessage.__executeServer(opts));
var pinMessage = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(pinMessage_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).pinMessage(context.userId, data.messageId));
var pulseTyping_createServerFn_handler = createServerRpc({
	id: "273cdf4342c40d520b74a7d026c1028323518ef74e9acc18743d5462e897bb5a",
	name: "pulseTyping",
	filename: "src/server/fns.ts"
}, (opts) => pulseTyping.__executeServer(opts));
var pulseTyping = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(pulseTyping_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).pulseTyping(context.userId, data.channelId));
var loadFiles_createServerFn_handler = createServerRpc({
	id: "816a49dd10cb6726b1b947f6f6831edbbddacc2ed30e7b6534b4906daa89fc47",
	name: "loadFiles",
	filename: "src/server/fns.ts"
}, (opts) => loadFiles.__executeServer(opts));
var loadFiles = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(loadFiles_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).listFiles(context.userId, data));
var createFolder_createServerFn_handler = createServerRpc({
	id: "03eb98b874238c23634e5fc9e71f5d53314d0ab69c11829b7971701ebc508f72",
	name: "createFolder",
	filename: "src/server/fns.ts"
}, (opts) => createFolder.__executeServer(opts));
var createFolder = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(createFolder_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).createFolder(context.userId, data));
var uploadFile_createServerFn_handler = createServerRpc({
	id: "6be31ac71ddb409fafa79abda50ace1ea5d1f58606077074c78be0fae74b60e7",
	name: "uploadFile",
	filename: "src/server/fns.ts"
}, (opts) => uploadFile.__executeServer(opts));
var uploadFile = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(uploadFile_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).uploadFile(context.userId, data));
var readFile_createServerFn_handler = createServerRpc({
	id: "12588f2516b027be0bb169dfb7abe9f2340b1cd4903ad110c928a024e1f5e7c7",
	name: "readFile",
	filename: "src/server/fns.ts"
}, (opts) => readFile.__executeServer(opts));
var readFile = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(readFile_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).readFile(context.userId, data.id));
var fileAction_createServerFn_handler = createServerRpc({
	id: "3c340490eb58c1b79f71b5cc64ed30e3d17a958e9f49a545cab043097f0e6935",
	name: "fileAction",
	filename: "src/server/fns.ts"
}, (opts) => fileAction.__executeServer(opts));
var fileAction = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(fileAction_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).fileAction(context.userId, data));
var grantFile_createServerFn_handler = createServerRpc({
	id: "10ffbcb1b3be6ed4487b9c2bb6b01c2c4c1c6cc6a4a320424c4e3183a79441a8",
	name: "grantFile",
	filename: "src/server/fns.ts"
}, (opts) => grantFile.__executeServer(opts));
var grantFile = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(grantFile_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).grantFile(context.userId, data));
var createShare_createServerFn_handler = createServerRpc({
	id: "df880482d945e25e520bcb2e06fd28766d20d6269daccd216675a562e47d14fe",
	name: "createShare",
	filename: "src/server/fns.ts"
}, (opts) => createShare.__executeServer(opts));
var createShare = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(createShare_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).createShare(context.userId, data));
var revokeShare_createServerFn_handler = createServerRpc({
	id: "c9ddd529405da879a3d3077854bfebe0b7f5bcd394d51d3df30250e5a0c1da0b",
	name: "revokeShare",
	filename: "src/server/fns.ts"
}, (opts) => revokeShare.__executeServer(opts));
var revokeShare = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(revokeShare_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).revokeShare(context.userId, data.id));
var openShare_createServerFn_handler = createServerRpc({
	id: "8eaee0483d72833c29a42f93c5e77ce4cd22528cc5c527ede9bacbadbc649173",
	name: "openShare",
	filename: "src/server/fns.ts"
}, (opts) => openShare.__executeServer(opts));
var openShare = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(openShare_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).openShare(context.userId, data.token));
var loadDocs_createServerFn_handler = createServerRpc({
	id: "dd7ec95ad29f39447a7b3317cc956f067f2f843df148e640ddeeb28b3940fd53",
	name: "loadDocs",
	filename: "src/server/fns.ts"
}, (opts) => loadDocs.__executeServer(opts));
var loadDocs = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(loadDocs_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).listDocs(context.userId, data));
var loadDoc_createServerFn_handler = createServerRpc({
	id: "2fd9463e64b7cbbb51187d66fcb35f83cbabf72e3f5855ed6ebb982f7f1fa927",
	name: "loadDoc",
	filename: "src/server/fns.ts"
}, (opts) => loadDoc.__executeServer(opts));
var loadDoc = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(loadDoc_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).getDoc(context.userId, data.id));
var saveDoc_createServerFn_handler = createServerRpc({
	id: "a0a4e638d0b97655b8375f970fb8b352e2c2b49f4b21a1daefa44634192472f1",
	name: "saveDoc",
	filename: "src/server/fns.ts"
}, (opts) => saveDoc.__executeServer(opts));
var saveDoc = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(saveDoc_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).saveDoc(context.userId, data));
var deleteDoc_createServerFn_handler = createServerRpc({
	id: "8969a01afadec8b6475107e07037b3be4428388e7f03af81c587314fcdc99660",
	name: "deleteDoc",
	filename: "src/server/fns.ts"
}, (opts) => deleteDoc.__executeServer(opts));
var deleteDoc = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(deleteDoc_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).deleteDoc(context.userId, data.id));
var loadRevisions_createServerFn_handler = createServerRpc({
	id: "d6d7a3978a404f51993b68e9ffcfc58f923d147df65c7b08fe8f0cca9a41cea6",
	name: "loadRevisions",
	filename: "src/server/fns.ts"
}, (opts) => loadRevisions.__executeServer(opts));
var loadRevisions = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(loadRevisions_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).listRevisions(context.userId, data.documentId));
var restoreRevision_createServerFn_handler = createServerRpc({
	id: "b928207c01aa8ac4d7c0e3166c811cd572ee9a3ccec2193154f27bab86bebaf3",
	name: "restoreRevision",
	filename: "src/server/fns.ts"
}, (opts) => restoreRevision.__executeServer(opts));
var restoreRevision = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(restoreRevision_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).restoreRevision(context.userId, data.revisionId));
var loadTime_createServerFn_handler = createServerRpc({
	id: "8c9707528de8f3a6babfd33fa6fa668bb05cddc313cb13cbd7f0ab1df6f047d1",
	name: "loadTime",
	filename: "src/server/fns.ts"
}, (opts) => loadTime.__executeServer(opts));
var loadTime = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(loadTime_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).listTime(context.userId, data));
var startTimer_createServerFn_handler = createServerRpc({
	id: "d7fd6abe83e289c99f147ba3d3a717b91ada3d9d602aaab1a4fb8f6b2794e95b",
	name: "startTimer",
	filename: "src/server/fns.ts"
}, (opts) => startTimer.__executeServer(opts));
var startTimer = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(startTimer_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).startTimer(context.userId, data));
var stopTimer_createServerFn_handler = createServerRpc({
	id: "a4635aff1ea63afe303d05eee5ae4634e81361428bb2e32feedf5688c57f1223",
	name: "stopTimer",
	filename: "src/server/fns.ts"
}, (opts) => stopTimer.__executeServer(opts));
var stopTimer = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(stopTimer_createServerFn_handler, async ({ context }) => (await import("./comms.server-BGPx_oMQ.mjs")).stopTimer(context.userId));
var logTime_createServerFn_handler = createServerRpc({
	id: "169de206b7fa1ddea64480d47566e9a0d4d19c6bc933398aae63852d0ca5d174",
	name: "logTime",
	filename: "src/server/fns.ts"
}, (opts) => logTime.__executeServer(opts));
var logTime = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(logTime_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).logTime(context.userId, data));
var deleteTime_createServerFn_handler = createServerRpc({
	id: "b637f7b016535235469d6685420609d9e9348a78218f227afef24f47145da2f3",
	name: "deleteTime",
	filename: "src/server/fns.ts"
}, (opts) => deleteTime.__executeServer(opts));
var deleteTime = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(deleteTime_createServerFn_handler, async ({ context, data }) => (await import("./comms.server-BGPx_oMQ.mjs")).deleteTime(context.userId, data.id));
var githubState_createServerFn_handler = createServerRpc({
	id: "a5273bdc6805cb59375046c6131c7ebed8dc944b8ec7786af1b22bed1ed27bf2",
	name: "githubState",
	filename: "src/server/fns.ts"
}, (opts) => githubState.__executeServer(opts));
var githubState = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(githubState_createServerFn_handler, async ({ context }) => (await import("./admin.server-D7XBPlEj.mjs")).githubState(context.userId));
var saveGithub_createServerFn_handler = createServerRpc({
	id: "1e9b3e73e9723e4756ad3468d466af595d4aa2539e648dc1dbf2190391db08f2",
	name: "saveGithub",
	filename: "src/server/fns.ts"
}, (opts) => saveGithub.__executeServer(opts));
var saveGithub = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(saveGithub_createServerFn_handler, async ({ context, data }) => (await import("./admin.server-D7XBPlEj.mjs")).saveGithub(context.userId, data));
var githubBrowse_createServerFn_handler = createServerRpc({
	id: "944bad3acfbf22d58f0ad1d17acc8568d241c9944f0bbdd37ccd8a2daa2ae6ac",
	name: "githubBrowse",
	filename: "src/server/fns.ts"
}, (opts) => githubBrowse.__executeServer(opts));
var githubBrowse = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(githubBrowse_createServerFn_handler, async ({ context, data }) => (await import("./admin.server-D7XBPlEj.mjs")).githubBrowse(context.userId, data.repo ?? ""));
var loadSettings_createServerFn_handler = createServerRpc({
	id: "0738ee30a62e20c62f117d8127682552650b6d6e485b32632e9c2d38c389c896",
	name: "loadSettings",
	filename: "src/server/fns.ts"
}, (opts) => loadSettings.__executeServer(opts));
var loadSettings = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(loadSettings_createServerFn_handler, async ({ context }) => (await import("./admin.server-D7XBPlEj.mjs")).getSettings(context.userId));
var saveSettings_createServerFn_handler = createServerRpc({
	id: "4ac042d8fcabd0860217f10ec894bffd1c020b6748f2fc3ca796f094f0ffce1d",
	name: "saveSettings",
	filename: "src/server/fns.ts"
}, (opts) => saveSettings.__executeServer(opts));
var saveSettings = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(saveSettings_createServerFn_handler, async ({ context, data }) => (await import("./admin.server-D7XBPlEj.mjs")).saveSettings(context.userId, data));
var loadStorage_createServerFn_handler = createServerRpc({
	id: "00224c0fb3297dbd9994be4d26e2ea1486a8123d1f4ffe4aa33e1ba0533a8ee1",
	name: "loadStorage",
	filename: "src/server/fns.ts"
}, (opts) => loadStorage.__executeServer(opts));
var loadStorage = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(loadStorage_createServerFn_handler, async ({ context }) => (await import("./admin.server-D7XBPlEj.mjs")).storageReport(context.userId));
var loadHealth_createServerFn_handler = createServerRpc({
	id: "f9cb162e6913ccb1ce538dbc1127fb3c01d56bb12d868aed798f3fd540b58c61",
	name: "loadHealth",
	filename: "src/server/fns.ts"
}, (opts) => loadHealth.__executeServer(opts));
var loadHealth = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(loadHealth_createServerFn_handler, async ({ context }) => (await import("./admin.server-D7XBPlEj.mjs")).healthReport(context.userId));
var loadAudit_createServerFn_handler = createServerRpc({
	id: "808fed55b3c521cef7da318b9b2fc211539c60032c16a11cf20dc20830644d5e",
	name: "loadAudit",
	filename: "src/server/fns.ts"
}, (opts) => loadAudit.__executeServer(opts));
var loadAudit = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(loadAudit_createServerFn_handler, async ({ context }) => (await import("./admin.server-D7XBPlEj.mjs")).listAudit(context.userId));
var loadReport_createServerFn_handler = createServerRpc({
	id: "b1738e8ad24b925abeeab1d746c19cd3e7e2fa24148e81736b5656e9e631e74d",
	name: "loadReport",
	filename: "src/server/fns.ts"
}, (opts) => loadReport.__executeServer(opts));
var loadReport = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(loadReport_createServerFn_handler, async ({ context }) => (await import("./admin.server-D7XBPlEj.mjs")).reportBundle(context.userId));
var createBackup_createServerFn_handler = createServerRpc({
	id: "3f2ef89f0b5a277f0beb6f5a71be474062a2ff9b88aca39c86c3a3aad4666b0b",
	name: "createBackup",
	filename: "src/server/fns.ts"
}, (opts) => createBackup.__executeServer(opts));
var createBackup = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(createBackup_createServerFn_handler, async ({ context, data }) => (await import("./admin.server-D7XBPlEj.mjs")).createBackup(context.userId, data.note ?? ""));
var loadBackups_createServerFn_handler = createServerRpc({
	id: "50cb4317ab63381212441a0d7d87c4d40b7c5b994333a098b2986d66c42e6d1e",
	name: "loadBackups",
	filename: "src/server/fns.ts"
}, (opts) => loadBackups.__executeServer(opts));
var loadBackups = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(loadBackups_createServerFn_handler, async ({ context }) => (await import("./admin.server-D7XBPlEj.mjs")).listBackups(context.userId));
var restoreBackup_createServerFn_handler = createServerRpc({
	id: "f6d3435a27d8365c8a1b1619198be092d2fae47fae07acad0ba4d924fa6a643b",
	name: "restoreBackup",
	filename: "src/server/fns.ts"
}, (opts) => restoreBackup.__executeServer(opts));
var restoreBackup = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(restoreBackup_createServerFn_handler, async ({ context, data }) => (await import("./admin.server-D7XBPlEj.mjs")).restoreBackup(context.userId, data));
var loadWorkload_createServerFn_handler = createServerRpc({
	id: "7da472d258ca36714ced4c1c5dfc4b6160ca7995f59af5b3118e9ecf17a00858",
	name: "loadWorkload",
	filename: "src/server/fns.ts"
}, (opts) => loadWorkload.__executeServer(opts));
var loadWorkload = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(loadWorkload_createServerFn_handler, async ({ context }) => (await import("./admin.server-D7XBPlEj.mjs")).workload(context.userId));
var nearbyPoll_createServerFn_handler = createServerRpc({
	id: "5d71734d336292e5864a57814c9c26d4c782ef08e9588e87962111e6ee7aa584",
	name: "nearbyPoll",
	filename: "src/server/fns.ts"
}, (opts) => nearbyPoll.__executeServer(opts));
var nearbyPoll = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(nearbyPoll_createServerFn_handler, async ({ context, data }) => (await import("./nearby.server-DjaIFqD-.mjs")).nearbyPoll(context.userId, data));
var nearbySend_createServerFn_handler = createServerRpc({
	id: "926ecb9a425832a4f169869fefc47dde434c73002eeb1358afb4eb1b868d364b",
	name: "nearbySend",
	filename: "src/server/fns.ts"
}, (opts) => nearbySend.__executeServer(opts));
var nearbySend = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(nearbySend_createServerFn_handler, async ({ context, data }) => (await import("./nearby.server-DjaIFqD-.mjs")).nearbySend(context.userId, data));
var getMyProfile_createServerFn_handler = createServerRpc({
	id: "4172a141ac95c496958bcb9ca60709959fd1061ed84fcb2303bdf0fa38bfc70c",
	name: "getMyProfile",
	filename: "src/server/fns.ts"
}, (opts) => getMyProfile.__executeServer(opts));
var getMyProfile = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(getMyProfile_createServerFn_handler, async ({ context }) => (await import("./profile.server-C2m5cwB8.mjs")).getMyProfile(context.userId));
var updateMyProfile_createServerFn_handler = createServerRpc({
	id: "1ee6d5d83e4112fcc8c75920aef008eaa8645640ff2f1b7e0c93f7ac0d20792c",
	name: "updateMyProfile",
	filename: "src/server/fns.ts"
}, (opts) => updateMyProfile.__executeServer(opts));
var updateMyProfile = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(updateMyProfile_createServerFn_handler, async ({ context, data }) => (await import("./profile.server-C2m5cwB8.mjs")).updateMyProfile(context.userId, data));
var getMyAvatar_createServerFn_handler = createServerRpc({
	id: "ed44ebc31b5b7436ffd3e593b3c2c339769d16535dd7b34c7eb4cb01954c85b2",
	name: "getMyAvatar",
	filename: "src/server/fns.ts"
}, (opts) => getMyAvatar.__executeServer(opts));
var getMyAvatar = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(getMyAvatar_createServerFn_handler, async ({ context }) => (await import("./profile.server-C2m5cwB8.mjs")).getMyAvatar(context.userId));
var listNotes_createServerFn_handler = createServerRpc({
	id: "25345b0042db9aaa5803ab8826252ee4d51ae9186aaacf8899dc1f96a65aefab",
	name: "listNotes",
	filename: "src/server/fns.ts"
}, (opts) => listNotes.__executeServer(opts));
var listNotes = createServerFn({ method: "POST" }).middleware([authMiddleware]).handler(listNotes_createServerFn_handler, async ({ context }) => (await import("./notes.server-zeX1yJFi.mjs")).listNotes(context.userId));
var getNote_createServerFn_handler = createServerRpc({
	id: "d561a03e22170cd192d8722d5743c423e90709cee248acc069c3cbaac811c7eb",
	name: "getNote",
	filename: "src/server/fns.ts"
}, (opts) => getNote.__executeServer(opts));
var getNote = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(getNote_createServerFn_handler, async ({ context, data }) => (await import("./notes.server-zeX1yJFi.mjs")).getNote(context.userId, data.id));
var saveNote_createServerFn_handler = createServerRpc({
	id: "42407cf3d7c7334fe135d5963d809ffac3bb724cf752b54c451bc3d73d28c067",
	name: "saveNote",
	filename: "src/server/fns.ts"
}, (opts) => saveNote.__executeServer(opts));
var saveNote = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(saveNote_createServerFn_handler, async ({ context, data }) => (await import("./notes.server-zeX1yJFi.mjs")).saveNote(context.userId, data));
var deleteNote_createServerFn_handler = createServerRpc({
	id: "60b26f26784761b324510f67c9d5d20abeee927c757af1a273da918d50a02fc8",
	name: "deleteNote",
	filename: "src/server/fns.ts"
}, (opts) => deleteNote.__executeServer(opts));
var deleteNote = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(pass).handler(deleteNote_createServerFn_handler, async ({ context, data }) => (await import("./notes.server-zeX1yJFi.mjs")).deleteNote(context.userId, data.id));
//#endregion
export { addComment_createServerFn_handler, boot_createServerFn_handler, bulkUpdateTasks_createServerFn_handler, clearSamples_createServerFn_handler, completePasswordReset_createServerFn_handler, completeSetup_createServerFn_handler, createBackup_createServerFn_handler, createChannel_createServerFn_handler, createDm_createServerFn_handler, createFolder_createServerFn_handler, createFromTemplate_createServerFn_handler, createProject_createServerFn_handler, createShare_createServerFn_handler, createTask_createServerFn_handler, deleteDoc_createServerFn_handler, deleteMessage_createServerFn_handler, deleteMilestone_createServerFn_handler, deleteNote_createServerFn_handler, deleteTemplate_createServerFn_handler, deleteTime_createServerFn_handler, editMessage_createServerFn_handler, fileAction_createServerFn_handler, getMyAvatar_createServerFn_handler, getMyProfile_createServerFn_handler, getNote_createServerFn_handler, githubBrowse_createServerFn_handler, githubState_createServerFn_handler, grantFile_createServerFn_handler, inviteMember_createServerFn_handler, issuePasswordReset_createServerFn_handler, listDepartments_createServerFn_handler, listInvites_createServerFn_handler, listMembers_createServerFn_handler, listNotes_createServerFn_handler, loadActivity_createServerFn_handler, loadAudit_createServerFn_handler, loadBackups_createServerFn_handler, loadChannels_createServerFn_handler, loadDashboard_createServerFn_handler, loadDoc_createServerFn_handler, loadDocs_createServerFn_handler, loadFiles_createServerFn_handler, loadHealth_createServerFn_handler, loadMilestones_createServerFn_handler, loadNotifications_createServerFn_handler, loadProject_createServerFn_handler, loadProjects_createServerFn_handler, loadReport_createServerFn_handler, loadRevisions_createServerFn_handler, loadSamples_createServerFn_handler, loadSettings_createServerFn_handler, loadStorage_createServerFn_handler, loadTask_createServerFn_handler, loadTasks_createServerFn_handler, loadTemplates_createServerFn_handler, loadTime_createServerFn_handler, loadWorkload_createServerFn_handler, logTime_createServerFn_handler, nearbyPoll_createServerFn_handler, nearbySend_createServerFn_handler, openChannel_createServerFn_handler, openShare_createServerFn_handler, pinMessage_createServerFn_handler, pulseTyping_createServerFn_handler, reactMessage_createServerFn_handler, readAllNotifications_createServerFn_handler, readFile_createServerFn_handler, readNotification_createServerFn_handler, removeDependency_createServerFn_handler, renameDepartment_createServerFn_handler, restoreBackup_createServerFn_handler, restoreRevision_createServerFn_handler, revokeInvite_createServerFn_handler, revokeShare_createServerFn_handler, saveDoc_createServerFn_handler, saveGithub_createServerFn_handler, saveMilestone_createServerFn_handler, saveNote_createServerFn_handler, saveSettings_createServerFn_handler, saveTemplate_createServerFn_handler, searchWorkspace_createServerFn_handler, sendMessage_createServerFn_handler, setDependency_createServerFn_handler, setProjectMembers_createServerFn_handler, startTimer_createServerFn_handler, stopTimer_createServerFn_handler, syncChannel_createServerFn_handler, updateMe_createServerFn_handler, updateMember_createServerFn_handler, updateMyProfile_createServerFn_handler, updateProject_createServerFn_handler, updateTask_createServerFn_handler, uploadFile_createServerFn_handler };
