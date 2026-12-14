import { useQuery } from "@tanstack/react-query";
import { User } from "lucide-react";
import { useState } from "react";
import { boot, getMyAvatar } from "@/server/fns";

/**
 * One avatar for the whole workspace: the member's profile picture when they
 * have one, otherwise a plain user icon. Pictures come from /api/avatar/<id>,
 * so lists never carry the image data themselves.
 */
export function UserAvatar({ userId, name, size = 40, online, className = "" }: { userId?: string | null; name?: string; size?: number; online?: boolean; className?: string }) {
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot(), staleTime: 30_000 });
  const mine = useQuery({ queryKey: ["avatar"], queryFn: () => getMyAvatar(), staleTime: 5 * 60_000 });
  const [failed, setFailed] = useState<string | null>(null);
  const isMe = Boolean(userId) && session.data?.member?.userId === userId;
  const version = isMe ? String(mine.data?.length ?? 0) : "";
  const src = userId ? `/api/avatar/${encodeURIComponent(userId)}${version ? `?v=${version}` : ""}` : "";
  const showImage = Boolean(src) && failed !== src && !(isMe && mine.isSuccess && !mine.data);
  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }} title={name}>
      <span className="grid size-full place-items-center overflow-hidden rounded-full bg-accent-soft text-accent-ink">
        {showImage ? (
          <img src={src} alt="" loading="lazy" draggable={false} className="size-full object-cover" onError={() => setFailed(src)} />
        ) : (
          <User style={{ width: size * 0.55, height: size * 0.55 }} aria-hidden />
        )}
      </span>
      {online ? <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-surface bg-ok" /> : null}
    </span>
  );
}
