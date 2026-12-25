import { Suspense } from "react";
import { MeetingsView } from "@/features/meetings/components/MeetingsView";

async function MeetingsContent({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <MeetingsView workspaceId={workspaceId} />;
}

export default function WorkspaceMeetingsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-500">
          Loading meetings...
        </div>
      }
    >
      <MeetingsContent params={params} />
    </Suspense>
  );
}
