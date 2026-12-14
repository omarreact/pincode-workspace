export type Member = {
  userId: string;
  name: string;
  email: string;
  jobTitle: string;
  department: string;
  role: string;
  status: string;
  avatarColor: string;
  notifyTasks: boolean;
  notifyMentions: boolean;
  notifyFiles: boolean;
  lastActiveAt: string | null;
};

export type Boot = {
  needsSetup: boolean;
  /** How first-run setup is protected: no code needed, a setup code is required, or setup is locked. */
  setupMode?: "open" | "token" | "locked";
  suggestedName: string;
  suggestedEmail: string;
  workspaceName: string;
  member: Member | null;
  unread: number;
  chatUnread: number;
  online: { userId: string; name: string }[];
  running: {
    id: string;
    startedAt: string;
    taskId: string | null;
    projectId: string | null;
    taskTitle: string;
    projectName: string;
  } | null;
};

export type Project = {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  ownerId: string;
  ownerName: string;
  status: string;
  priority: string;
  category: string;
  startDate: string | null;
  targetDate: string | null;
  technologies: string;
  githubRepo: string;
  isSample: boolean;
  taskTotal: number;
  taskDone: number;
  overdue: number;
  health: string;
  memberCount: number;
  updatedAt: string;
};

export type Task = {
  id: string;
  projectId: string;
  projectName: string;
  projectCode: string;
  parentId: string | null;
  title: string;
  description: string;
  kind: string;
  status: string;
  priority: string;
  assigneeId: string | null;
  assigneeName: string | null;
  creatorId: string;
  startDate: string | null;
  dueDate: string | null;
  estimateMinutes: number;
  actualMinutes: number;
  tags: string;
  recur: string;
  githubRef: string;
  position: number;
  subtaskTotal: number;
  subtaskDone: number;
  createdAt: string;
  updatedAt: string;
};

export type Channel = {
  id: string;
  name: string;
  kind: string;
  projectId: string | null;
  description: string;
  isPrivate: boolean;
  isSample: boolean;
  unread: number;
  memberIds: string[];
  display: string;
  lastBody?: string | null;
  lastAt?: string | null;
  lastAuthor?: string | null;
};

export type ChatMessage = {
  id: string;
  channelId: string;
  userId: string;
  author: string;
  body: string;
  replyToId: string | null;
  fileId: string | null;
  fileName: string | null;
  pinned: boolean;
  editedAt: string | null;
  deleted: boolean;
  createdAt: string;
  reactions: { emoji: string; userIds: string[] }[];
};

export type Doc = {
  id: string;
  projectId: string | null;
  parentId: string | null;
  title: string;
  category: string;
  body: string;
  ownerId: string;
  ownerName: string;
  starred: boolean;
  updatedAt: string;
};

export type FileItem = {
  id: string;
  folderId: string | null;
  projectId: string | null;
  name: string;
  mime: string;
  sizeBytes: number;
  ownerId: string;
  ownerName: string;
  starred: boolean;
  version: number;
  trashedAt: string | null;
  updatedAt: string;
};

export type FolderItem = {
  id: string;
  parentId: string | null;
  name: string;
  projectId: string | null;
  ownerId: string;
};
