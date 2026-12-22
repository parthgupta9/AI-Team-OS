import { MessagingView } from "@/features/messaging/components/MessagingView";

export default async function WorkspaceMessagingPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;

  return <MessagingView workspaceId={workspaceId} />;
}
