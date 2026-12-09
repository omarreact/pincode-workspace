export type ChannelAccessInput = {
  alreadyMember: boolean;
  isPrivate: boolean;
  projectId: string | null;
  projectMember: boolean;
  admin: boolean;
};

/**
 * Project channels are never joined just because they exist.
 * Company channels that are not private can still be joined on open.
 */
export function channelAccess(input: ChannelAccessInput): "member" | "join" | "deny" {
  if (input.alreadyMember) return "member";
  if (input.projectId) {
    if (input.admin || input.projectMember) return "join";
    return "deny";
  }
  if (input.isPrivate) return "deny";
  return "join";
}

export function fileActivityVisible(input: {
  admin: boolean;
  actorIsSelf: boolean;
  ownerIsSelf: boolean;
  projectVisible: boolean;
  hasGrant: boolean;
  fileMissing: boolean;
}): boolean {
  if (input.admin) return true;
  if (input.fileMissing) return input.actorIsSelf;
  return input.ownerIsSelf || input.projectVisible || input.hasGrant;
}
