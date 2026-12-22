import { AiAssistantView } from "@/features/ai/components/AiAssistantView";

export default async function WorkspaceAiPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <AiAssistantView workspaceId={workspaceId} />;
}
