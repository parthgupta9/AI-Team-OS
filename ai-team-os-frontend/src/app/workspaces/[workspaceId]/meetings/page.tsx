import { MeetingsView } from "@/features/meetings/components/MeetingsView";

export default async function WorkspaceMeetingsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <MeetingsView workspaceId={workspaceId} />;
}
