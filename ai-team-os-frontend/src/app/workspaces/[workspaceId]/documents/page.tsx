import { Suspense } from "react";
import { DocumentsView } from "@/features/documents/components/DocumentsView";

async function DocumentsContent({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <DocumentsView workspaceId={workspaceId} />;
}

export default function WorkspaceDocumentsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-500">
          Loading Docs &amp; Knowledge...
        </div>
      }
    >
      <DocumentsContent params={params} />
    </Suspense>
  );
}
