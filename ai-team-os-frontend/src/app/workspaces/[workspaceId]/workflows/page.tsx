import { Suspense } from "react";
import { WorkflowsView } from "@/features/workflows/components/WorkflowsView";

async function WorkflowsContent({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <WorkflowsView workspaceId={workspaceId} />;
}

export default function WorkspaceWorkflowsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-500">
          Loading Agents &amp; Workflows...
        </div>
      }
    >
      <WorkflowsContent params={params} />
    </Suspense>
  );
}
