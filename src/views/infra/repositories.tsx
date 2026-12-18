import { Link } from "@tanstack/react-router";
import { ArrowLeft, Github } from "lucide-react";
import GitHubFileBrowser from "@/components/infra/github/GitHubFileBrowser";
import RepositoryExplorer from "@/components/infra/github/RepositoryExplorer";
import RepositorySettings from "@/components/infra/github/RepositorySettings";
import { useInfraFlags } from "@/components/infra/use-flags";
import { InfraPage } from "./frame";

export function InfraRepositoriesPage() {
  return <InfraPage eyebrow="Source Control / GitHub" title="GitHub repository directory" lede="Browse and inspect the repositories available to your connected GitHub integration." icon={<Github size={29}/>}>
    <RepositoryExplorer mode="full"/>
  </InfraPage>;
}

export function InfraRepositoryFilesPage({ repo }: { repo: string }) {
  const flags = useInfraFlags();
  const valid = /^[A-Za-z0-9_.-]{1,100}$/.test(repo) && repo !== "." && repo !== "..";
  const back = <Link to="/infra/repositories" className="inline-flex items-center gap-2 text-sm text-[#006f4e]"><ArrowLeft size={16}/> All repositories</Link>;
  if (!valid) return <InfraPage eyebrow="Source Control / GitHub" title="GitHub File Manager" back={back}><p>Invalid repository name.</p></InfraPage>;
  return <InfraPage eyebrow="Source Control / GitHub" title="GitHub File Manager" lede={repo} back={back}>
    <GitHubFileBrowser repo={repo} writesEnabled={flags.data?.githubFileWrites === true}/>
    {flags.data && <RepositorySettings repository={`${flags.data.githubOwner}/${repo}`} enabled={flags.data.controlPlaneWrites && flags.data.githubConfigured}/>}
  </InfraPage>;
}
