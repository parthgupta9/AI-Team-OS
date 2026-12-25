import { Suspense } from "react";
import { ProjectsListView } from "@/features/projects/components/ProjectsListView";

async function ProjectsContent({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <ProjectsListView workspaceId={workspaceId} />;
}

export default function WorkspaceProjectsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-500">
          Loading projects...
        </div>
      }
    >
      <ProjectsContent params={params} />
    </Suspense>
  );
}
