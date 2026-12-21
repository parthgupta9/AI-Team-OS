import { ProjectsListView } from "@/features/projects/components/ProjectsListView";

export default async function WorkspaceProjectsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;

  return <ProjectsListView workspaceId={workspaceId} />;
}
