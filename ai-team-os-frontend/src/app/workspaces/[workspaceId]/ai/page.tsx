import { Suspense } from "react";
import { AiAssistantView } from "@/features/ai/components/AiAssistantView";

async function AiContent({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <AiAssistantView workspaceId={workspaceId} />;
}

export default function WorkspaceAiPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-500">
          Loading AI Assistant...
        </div>
      }
    >
      <AiContent params={params} />
    </Suspense>
  );
}
