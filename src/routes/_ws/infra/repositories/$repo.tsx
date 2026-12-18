import { createFileRoute } from "@tanstack/react-router";
import { InfraRepositoryFilesPage } from "@/views/infra/repositories";

export const Route = createFileRoute("/_ws/infra/repositories/$repo")({ component: RepoPage });

function RepoPage() {
  const { repo } = Route.useParams();
  return <InfraRepositoryFilesPage repo={repo} />;
}
