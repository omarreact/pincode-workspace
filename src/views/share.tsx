import { useQuery } from "@tanstack/react-query";
import { Button, Empty, Page } from "@/components/ui";
import { downloadBase64, errText } from "@/lib/workspace/format";
import { fileDownloadUrl } from "@/lib/workspace/transfer";
import { openShare } from "@/server/fns";

export function SharePage({ token }: { token: string }) {
  const share = useQuery({ queryKey: ["share", token], queryFn: () => openShare({ data: { token } }) });
  if (share.isPending) return <div className="h-24 animate-pulse rounded-md bg-surface-2" />;
  if (share.isError || !share.data) return <Empty title="Link unavailable" body={share.error ? errText(share.error) : "Not found."} />;
  return (
    <Page title={share.data.name} lede="Shared inside the workspace. The link expires on the date the owner set.">
      {share.data.content ? (
        <Button onClick={() => downloadBase64(share.data!.name, share.data!.mime, share.data!.content)}>Download</Button>
      ) : (
        <a className="pin-btn-primary inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold" href={fileDownloadUrl(share.data.fileId)}>Download</a>
      )}
    </Page>
  );
}
