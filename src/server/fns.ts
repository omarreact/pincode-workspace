import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";

function pass<T>(value: T): T {
  return value;
}

async function run<T>(userId: string, loader: (mod: typeof import("./people.server")) => Promise<T> | T): Promise<T> {
  const mod = await import("./people.server");
  return loader(mod);
}

export const boot = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./people.server")).bootWorkspace(context.userId));

export const completeSetup = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { name: string; jobTitle: string; department: string; workspaceName: string; setupToken?: string }) => input)
  .handler(async ({ context, data }) => (await import("./people.server")).completeSetup(context.userId, data));

export const updateMe = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ name?: string; jobTitle?: string; department?: string; notifyTasks?: boolean; notifyMentions?: boolean; notifyFiles?: boolean }>)
  .handler(async ({ context, data }) => (await import("./people.server")).updateMe(context.userId, data));

export const listMembers = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./people.server")).listMembers(context.userId));

export const updateMember = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ userId: string; role?: string; status?: string; jobTitle?: string; department?: string; name?: string }>)
  .handler(async ({ context, data }) => (await import("./people.server")).updateMember(context.userId, data));

export const inviteMember = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ email: string; role: string; name?: string }>)
  .handler(async ({ context, data }) => (await import("./people.server")).inviteMember(context.userId, data));

export const listInvites = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./people.server")).listInvites(context.userId));

export const revokeInvite = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./people.server")).revokeInvite(context.userId, data.id));

export const listDepartments = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./people.server")).listDepartments(context.userId));

export const renameDepartment = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ from: string; to: string }>)
  .handler(async ({ context, data }) => (await import("./people.server")).renameDepartment(context.userId, data));

export const loadDashboard = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ projectId?: string; memberId?: string; status?: string; from?: string; to?: string }>)
  .handler(async ({ context, data }) => (await import("./people.server")).dashboard(context.userId, data));

export const loadActivity = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./people.server")).activityFeed(context.userId));

export const searchWorkspace = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ q: string }>)
  .handler(async ({ context, data }) => (await import("./people.server")).searchAll(context.userId, data.q));

export const loadNotifications = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./people.server")).listNotifications(context.userId));

export const readNotification = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./people.server")).markNotification(context.userId, data.id));

export const readAllNotifications = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./people.server")).markAllNotifications(context.userId));

export const loadProjects = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ status?: string }>)
  .handler(async ({ context, data }) => (await import("./work.server")).listProjects(context.userId, data.status));

export const loadProject = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./work.server")).getProject(context.userId, data.id));

export const saveProjectLink = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./work.server").saveProjectLink>[1]>)
  .handler(async ({ context, data }) => (await import("./work.server")).saveProjectLink(context.userId, data));

export const deleteProjectLink = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./work.server").deleteProjectLink>[1]>)
  .handler(async ({ context, data }) => (await import("./work.server")).deleteProjectLink(context.userId, data));

export const createProject = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./work.server").createProject>[1]>)
  .handler(async ({ context, data }) => (await import("./work.server")).createProject(context.userId, data));

export const updateProject = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./work.server").updateProject>[1]>)
  .handler(async ({ context, data }) => (await import("./work.server")).updateProject(context.userId, data));

export const setProjectMembers = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ projectId: string; userIds: string[] }>)
  .handler(async ({ context, data }) => (await import("./work.server")).setProjectMembers(context.userId, data));

export const loadTemplates = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./work.server")).listTemplates(context.userId));

export const saveTemplate = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./work.server").saveTemplate>[1]>)
  .handler(async ({ context, data }) => (await import("./work.server")).saveTemplate(context.userId, data));

export const deleteTemplate = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./work.server")).deleteTemplate(context.userId, data.id));

export const createFromTemplate = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ templateId: string }>)
  .handler(async ({ context, data }) => (await import("./work.server")).createFromTemplate(context.userId, data.templateId));

export const loadMilestones = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ projectId?: string }>)
  .handler(async ({ context, data }) => (await import("./work.server")).listMilestones(context.userId, data.projectId));

export const saveMilestone = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./work.server").saveMilestone>[1]>)
  .handler(async ({ context, data }) => (await import("./work.server")).saveMilestone(context.userId, data));

export const deleteMilestone = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./work.server")).deleteMilestone(context.userId, data.id));

export const loadTasks = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./work.server").listTasks>[1]>)
  .handler(async ({ context, data }) => (await import("./work.server")).listTasks(context.userId, data));

export const loadTask = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./work.server")).getTask(context.userId, data.id));

export const createTask = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./work.server").createTask>[1]>)
  .handler(async ({ context, data }) => (await import("./work.server")).createTask(context.userId, data));

export const updateTask = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./work.server").updateTask>[1]>)
  .handler(async ({ context, data }) => (await import("./work.server")).updateTask(context.userId, data));

export const bulkUpdateTasks = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ ids: string[]; status?: string; priority?: string; assigneeId?: string | null }>)
  .handler(async ({ context, data }) => (await import("./work.server")).bulkUpdateTasks(context.userId, data));

export const addComment = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ taskId: string; body: string }>)
  .handler(async ({ context, data }) => (await import("./work.server")).addComment(context.userId, data));

export const setDependency = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ taskId: string; dependsOnId: string }>)
  .handler(async ({ context, data }) => (await import("./work.server")).setDependency(context.userId, data));

export const removeDependency = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ taskId: string; dependsOnId: string }>)
  .handler(async ({ context, data }) => (await import("./work.server")).removeDependency(context.userId, data));

export const loadSamples = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./work.server")).loadSamples(context.userId));

export const clearSamples = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./work.server")).clearSamples(context.userId));

export const loadChannels = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ scope?: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).listChannels(context.userId, data.scope));

export const openChannel = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).openChannel(context.userId, data.id));

export const syncChannel = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string; after?: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).syncChannel(context.userId, data.id, data.after));

export const issuePasswordReset = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ userId: string }>)
  .handler(async ({ context, data }) => (await import("./people.server")).issuePasswordReset(context.userId, data.userId));

export const previewMemberMerge = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ fromUserId: string; intoUserId: string }>)
  .handler(async ({ context, data }) => (await import("./people.server")).previewMemberMerge(context.userId, data));

export const mergeMembers = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ fromUserId: string; intoUserId: string; confirmEmail: string }>)
  .handler(async ({ context, data }) => (await import("./people.server")).mergeMembers(context.userId, data));

export const setGithubPhoto = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ username: string }>)
  .handler(async ({ context, data }) => (await import("./profile.server")).setGithubPhoto(context.userId, data.username));

export const completePasswordReset = createServerFn({ method: "POST" })
  .validator(pass<{ token: string; password: string }>)
  .handler(async ({ data }) => (await import("./people.server")).completePasswordReset(data));

export const createChannel = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./comms.server").createChannel>[1]>)
  .handler(async ({ context, data }) => (await import("./comms.server")).createChannel(context.userId, data));

export const createDm = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ userIds: string[]; name?: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).createDm(context.userId, data));

export const sendMessage = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ channelId: string; body: string; replyToId?: string; fileId?: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).sendMessage(context.userId, data));

export const editMessage = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ messageId: string; body: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).editMessage(context.userId, data));

export const deleteMessage = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ messageId: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).deleteMessage(context.userId, data.messageId));

export const reactMessage = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ messageId: string; emoji: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).reactMessage(context.userId, data));

export const pinMessage = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ messageId: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).pinMessage(context.userId, data.messageId));

export const pulseTyping = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ channelId: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).pulseTyping(context.userId, data.channelId));

export const loadFiles = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ folderId?: string; view?: string; projectId?: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).listFiles(context.userId, data));

export const createFolder = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ name: string; parentId?: string; projectId?: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).createFolder(context.userId, data));

export const uploadFile = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./comms.server").uploadFile>[1]>)
  .handler(async ({ context, data }) => (await import("./comms.server")).uploadFile(context.userId, data));

export const readFile = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).readFile(context.userId, data.id));

export const fileAction = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string; action: string; name?: string; folderId?: string | null; versionId?: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).fileAction(context.userId, data));

export const grantFile = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ fileId: string; userId: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).grantFile(context.userId, data));

export const createShare = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ fileId: string; days?: number }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).createShare(context.userId, data));

export const revokeShare = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).revokeShare(context.userId, data.id));

export const openShare = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ token: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).openShare(context.userId, data.token));

export const loadDocs = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ category?: string; projectId?: string; q?: string; parentId?: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).listDocs(context.userId, data));

export const loadDoc = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).getDoc(context.userId, data.id));

export const saveDoc = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./comms.server").saveDoc>[1]>)
  .handler(async ({ context, data }) => (await import("./comms.server")).saveDoc(context.userId, data));

export const deleteDoc = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).deleteDoc(context.userId, data.id));

export const loadRevisions = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ documentId: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).listRevisions(context.userId, data.documentId));

export const restoreRevision = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ revisionId: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).restoreRevision(context.userId, data.revisionId));

export const loadTime = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ from?: string; to?: string; userId?: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).listTime(context.userId, data));

export const startTimer = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ taskId?: string; projectId?: string; note?: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).startTimer(context.userId, data));

export const stopTimer = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./comms.server")).stopTimer(context.userId));

export const logTime = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ minutes: number; note?: string; projectId?: string; taskId?: string; date?: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).logTime(context.userId, data));

export const deleteTime = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./comms.server")).deleteTime(context.userId, data.id));

export const githubState = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./admin.server")).githubState(context.userId));

export const saveGithub = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ token?: string; webhookSecret?: string; clearToken?: boolean; clearSecret?: boolean }>)
  .handler(async ({ context, data }) => (await import("./admin.server")).saveGithub(context.userId, data));

export const githubBrowse = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ repo?: string }>)
  .handler(async ({ context, data }) => (await import("./admin.server")).githubBrowse(context.userId, data.repo ?? ""));

export const loadSettings = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./admin.server")).getSettings(context.userId));

export const saveSettings = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ name?: string; quotaGb?: number; retention?: number }>)
  .handler(async ({ context, data }) => (await import("./admin.server")).saveSettings(context.userId, data));

export const loadStorage = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./admin.server")).storageReport(context.userId));

export const loadHealth = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./admin.server")).healthReport(context.userId));

export const loadAudit = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./admin.server")).listAudit(context.userId));

export const loadReport = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./admin.server")).reportBundle(context.userId));

export const createBackup = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ note?: string }>)
  .handler(async ({ context, data }) => (await import("./admin.server")).createBackup(context.userId, data.note ?? ""));

export const loadBackups = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./admin.server")).listBackups(context.userId));

export const restoreBackup = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string; confirm: string }>)
  .handler(async ({ context, data }) => (await import("./admin.server")).restoreBackup(context.userId, data));

export const loadWorkload = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./admin.server")).workload(context.userId));

void run;

export const nearbyPoll = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ after?: number }>)
  .handler(async ({ context, data }) => (await import("./nearby.server")).nearbyPoll(context.userId, data));

export const createMeeting = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ title?: string; channelId?: string; invite?: string[] }>)
  .handler(async ({ context, data }) => (await import("./meet.server")).createMeeting(context.userId, data));

export const meetingInfo = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./meet.server")).meetingInfo(context.userId, data));

export const recentMeetings = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./meet.server")).recentMeetings(context.userId));

export const meetPoll = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string; after?: number }>)
  .handler(async ({ context, data }) => (await import("./meet.server")).meetPoll(context.userId, data));

export const meetSend = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string; to: string; kind: string; payload: string }>)
  .handler(async ({ context, data }) => (await import("./meet.server")).meetSend(context.userId, data));

export const meetLeave = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./meet.server")).meetLeave(context.userId, data));

export const declineCall = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./meet.server")).declineCall(context.userId, data));

export const nearbyIce = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./nearby.server")).nearbyIce(context.userId));

export const nearbySend = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ to: string; kind: string; payload: string }>)
  .handler(async ({ context, data }) => (await import("./nearby.server")).nearbySend(context.userId, data));

export const getMyProfile = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./profile.server")).getMyProfile(context.userId));

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<import("./profile.server").ProfileInput>)
  .handler(async ({ context, data }) => (await import("./profile.server")).updateMyProfile(context.userId, data));

export const getMyAvatar = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./profile.server")).getMyAvatar(context.userId));

export const listNotes = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./notes.server")).listNotes(context.userId));

export const getNote = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./notes.server")).getNote(context.userId, data.id));

export const saveNote = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id?: string; title: string; content: string }>)
  .handler(async ({ context, data }) => (await import("./notes.server")).saveNote(context.userId, data));

export const deleteNote = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./notes.server")).deleteNote(context.userId, data.id));

export const getMyWelcomeDocs = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./welcome.server")).myWelcomeDocs(context.userId));

export const getMyWelcomeCard = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./welcome.server")).myWelcomeCard(context.userId));

export const getBrandingPreview = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./welcome.server")).brandingPreview(context.userId));

export const getMyOfficialEmail = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ refresh?: boolean }>)
  .handler(async ({ context, data }) => (await import("./official-email.server")).myOfficialEmail(context.userId, Boolean(data?.refresh)));

export const resendWelcomeEmail = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const { mailConfigured } = await import("@/lib/auth/mail.server");
    if (!mailConfigured()) throw new Error("Email is not set up on this workspace yet. Download the documents instead.");
    const sent = await (await import("./welcome.server")).sendWelcomeOnce(context.userId, true);
    if (!sent) throw new Error("The email could not be sent. Try again in a minute.");
    return { ok: true };
  });

export const listLicenses = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./licenses.server")).listLicenses(context.userId));

export const saveLicense = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Parameters<typeof import("./licenses.server").saveLicense>[1]>)
  .handler(async ({ context, data }) => (await import("./licenses.server")).saveLicense(context.userId, data));

export const deleteLicense = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./licenses.server")).deleteLicense(context.userId, data.id));

export const driveStatus = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./drive.server")).driveStatus(context.userId));

export const driveUploadTarget = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ sub: "Received files" | "Files" }>)
  .handler(async ({ context, data }) => (await import("./drive.server")).driveUploadTarget(context.userId, data.sub));

export const driveShare = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ fileId: string }>)
  .handler(async ({ context, data }) => (await import("./drive.server")).driveShare(context.userId, data.fileId));

export const driveDisconnect = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./drive.server")).driveDisconnect(context.userId));

export const deleteProject = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string; confirmName: string }>)
  .handler(async ({ context, data }) => (await import("./crud.server")).deleteProject(context.userId, data));

export const deleteTask = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./crud.server")).deleteTask(context.userId, data));

export const deleteChannel = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./crud.server")).deleteChannel(context.userId, data));

export const integrationStatus = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./integrations.server")).integrationStatus(context.userId));

export const saveIntegrationKey = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ provider: string; key: string; value: string }>)
  .handler(async ({ context, data }) => (await import("./integrations.server")).saveIntegrationKey(context.userId, data));

export const clearIntegrationKey = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ key: string }>)
  .handler(async ({ context, data }) => (await import("./integrations.server")).clearIntegrationKey(context.userId, data));

export const testIntegration = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ provider: string }>)
  .handler(async ({ context, data }) => (await import("./integrations.server")).testIntegration(context.userId, data));

export const hostingOverview = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./cpanel.server")).hostingOverview(context.userId));

export const installWordPress = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ label: string; rootDomain: string; useSoftaculous?: boolean }>)
  .handler(async ({ context, data }) => (await import("./cpanel.server")).installWordPress(context.userId, data));

export const hostingCall = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ op: string; params?: Record<string, string>; confirm?: boolean }>)
  .handler(async ({ context, data }) => (await import("./cpanel.server")).hostingCall(context.userId, data));

export const myHostingAccess = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./cpanel.server")).myHostingAccess(context.userId));

export const listHostingAccess = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./cpanel.server")).listHostingAccess(context.userId));

export const setHostingAccess = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ userId: string; level: "none" | "view" | "manage" }>)
  .handler(async ({ context, data }) => (await import("./cpanel.server")).setHostingAccess(context.userId, data));

export const listTrash = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./trash.server")).listTrash(context.userId));

export const restoreTrash = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./trash.server")).restoreTrash(context.userId, data));

export const purgeTrash = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./trash.server")).purgeTrash(context.userId, data));

// ---- Dashboard tokens (the plain HTML/JS dashboard on cPanel) ----
export const listDashTokens = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => (await import("./dash-token.server")).listDashTokens(context.userId));

export const createDashToken = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ name?: string; scope?: string; days?: number }>)
  .handler(async ({ context, data }) => (await import("./dash-token.server")).createDashToken(context.userId, data));

export const revokeDashToken = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ id: string }>)
  .handler(async ({ context, data }) => (await import("./dash-token.server")).revokeDashToken(context.userId, data.id));

/** Whether the signed-in member may see the Infrastructure area (owner or Super Admin). */
export const myInfraAccess = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => ({ allowed: await (await import("./infra/api.server")).hasInfraAccess(context.userId) }));

/** Infrastructure settings presence (names and on/off only) for the Integrations page. Infra users only. */
export const infraConfigurationStatus = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const { hasInfraAccess } = await import("./infra/api.server");
    if (!(await hasInfraAccess(context.userId))) return { allowed: false as const, groups: [] };
    const { hydrateSavedKeys } = await import("./integrations.server");
    const { applyEnvAliases } = await import("@/lib/infra/env-aliases");
    const { infraConfiguration } = await import("@/lib/infra/configuration");
    await hydrateSavedKeys();
    applyEnvAliases(process.env);
    return { allowed: true as const, groups: infraConfiguration(process.env) };
  });

/** A project's GitHub/Vercel/domain/cPanel links and Vercel deploy status. Owners and Super Admins only. */
export const projectInfraStatus = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<{ projectId: string }>)
  .handler(async ({ data }) => (await import("./infra/project-links.server")).getProjectInfra(data.projectId));

export const saveProjectInfraLinks = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(pass<Record<string, unknown>>)
  .handler(async ({ data }) => (await import("./infra/project-links.server")).saveProjectInfra(data));
