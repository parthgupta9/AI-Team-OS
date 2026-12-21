import { ProjectKanbanView } from "@/features/projects/components/ProjectKanbanView";

export default async function ProjectKanbanPage({
  params,
}: {
  params: Promise<{ workspaceId: string; projectId: string }>;
}) {
  const { workspaceId, projectId } = await params;

  return <ProjectKanbanView workspaceId={workspaceId} projectId={projectId} />;
}
