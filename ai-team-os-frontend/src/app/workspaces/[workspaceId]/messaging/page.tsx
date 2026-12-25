import { Suspense } from "react";
import { MessagingView } from "@/features/messaging/components/MessagingView";

async function MessagingContent({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <MessagingView workspaceId={workspaceId} />;
}

export default function WorkspaceMessagingPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-500">
          Loading messaging...
        </div>
      }
    >
      <MessagingContent params={params} />
    </Suspense>
  );
}
