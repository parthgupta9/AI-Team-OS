import { Suspense } from "react";
import { ProjectKanbanView } from "@/features/projects/components/ProjectKanbanView";

async function ProjectKanbanContent({
  params,
}: {
  params: Promise<{ workspaceId: string; projectId: string }>;
}) {
  const { workspaceId, projectId } = await params;
  return <ProjectKanbanView workspaceId={workspaceId} projectId={projectId} />;
}

export default function ProjectKanbanPage({
  params,
}: {
  params: Promise<{ workspaceId: string; projectId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-500">
          Loading Kanban board...
        </div>
      }
    >
      <ProjectKanbanContent params={params} />
    </Suspense>
  );
}
