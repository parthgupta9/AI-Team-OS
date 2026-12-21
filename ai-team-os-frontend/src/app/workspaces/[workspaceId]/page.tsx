import { WorkspaceDetailView } from "@/features/workspace/components/WorkspaceDetailView";

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;

  return <WorkspaceDetailView workspaceId={workspaceId} />;
}
