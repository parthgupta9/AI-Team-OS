import { WorkflowsView } from "@/features/workflows/components/WorkflowsView";

export default async function WorkspaceWorkflowsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <WorkflowsView workspaceId={workspaceId} />;
}
