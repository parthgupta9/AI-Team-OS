import { Suspense } from "react";
import { WorkspaceDetailView } from "@/features/workspace/components/WorkspaceDetailView";

async function WorkspaceContent({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <WorkspaceDetailView workspaceId={workspaceId} />;
}

export default function WorkspacePage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-500">
          Loading workspace...
        </div>
      }
    >
      <WorkspaceContent params={params} />
    </Suspense>
  );
}
