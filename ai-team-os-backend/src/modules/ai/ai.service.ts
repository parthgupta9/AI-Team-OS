import { prisma } from "../../config/database.js";
import { AppError } from "../../utils/app-error.js";
import { queryDocumentsWithRag } from "../documents/documents.service.js";
import { generateLlmCompletion } from "./llm.client.js";
import type {
  CreateAiConversationInput,
  RunAgentInput,
} from "./ai.schema.js";

async function gatherWorkspaceContext(workspaceId: string) {
  const [projects, tasks, channels, docsCount] = await Promise.all([
    prisma.project.findMany({
      where: { workspaceId },
      select: { id: true, name: true, key: true },
      take: 10,
    }),
    prisma.task.findMany({
      where: { workspaceId },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        project: { select: { key: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 20,
    }),
    prisma.channel.findMany({
      where: { workspaceId },
      select: { id: true, name: true, type: true },
      take: 10,
    }),
    prisma.document.count({ where: { workspaceId } }),
  ]);

  return { projects, tasks, channels, docsCount };
}

export async function createAiConversation(
  workspaceId: string,
  userId: string,
  input: CreateAiConversationInput,
) {
  return prisma.aiConversation.create({
    data: {
      workspaceId,
      userId,
      title: input.title,
    },
  });
}

export async function listAiConversations(workspaceId: string, userId: string) {
  return prisma.aiConversation.findMany({
    where: { workspaceId, userId },
    orderBy: { updatedAt: "desc" },
    take: 25,
  });
}

export async function getAiConversation(
  workspaceId: string,
  userId: string,
  conversationId: string,
) {
  const conversation = await prisma.aiConversation.findFirst({
    where: { id: conversationId, workspaceId, userId },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!conversation) {
    throw new AppError("AI conversation not found", 404);
  }

  return conversation;
}

export async function sendAiMessage(
  workspaceId: string,
  userId: string,
  conversationId: string,
  content: string,
) {
  const conversation = await prisma.aiConversation.findFirst({
    where: { id: conversationId, workspaceId, userId },
    select: { id: true },
  });

  if (!conversation) {
    throw new AppError("AI conversation not found", 404);
  }

  const userMsg = await prisma.aiMessage.create({
    data: {
      conversationId: conversation.id,
      role: "user",
      content,
    },
  });

  const toolCalls: Array<{ tool: string; summary: string }> = [];
  const context = await gatherWorkspaceContext(workspaceId);
  toolCalls.push({
    tool: "get_workspace_snapshot",
    summary: `${context.projects.length} projects, ${context.tasks.length} tasks, ${context.channels.length} channels, ${context.docsCount} docs`,
  });

  let ragSnippet = "";
  if (context.docsCount > 0) {
    const rag = await queryDocumentsWithRag(workspaceId, content, 2);
    if (rag.citations.length > 0) {
      toolCalls.push({
        tool: "search_knowledge_base",
        summary: `Matched ${rag.citations.length} document chunk(s)`,
      });
      ragSnippet = rag.citations
        .map((c) => `- ${c.documentTitle}: ${c.excerpt}`)
        .join("\n");
    }
  }

  const taskSummaryLines = context.tasks
    .slice(0, 8)
    .map((t) => `- [${t.project.key}] ${t.title} (${t.status}, ${t.priority})`)
    .join("\n");

  const llm = await generateLlmCompletion({
    systemPrompt:
      "You are the AI Team OS assistant. Help the user using the live workspace context below.",
    userPrompt: `User question: ${content}\n\nWorkspace Projects (${context.projects.length}): ${context.projects.map((p) => `${p.key} (${p.name})`).join(", ") || "None"}\n\nRecent Tasks:\n${taskSummaryLines || "No tasks yet"}\n\nKnowledge Snippets:\n${ragSnippet || "None"}`,
  });

  const assistantText =
    llm.provider === "local-fallback"
      ? [
          `Workspace summary: **${context.projects.length}** project(s), **${context.tasks.length}** recent task(s), **${context.channels.length}** channel(s), and **${context.docsCount}** knowledge doc(s).`,
          taskSummaryLines
            ? `\nRecent tasks:\n${taskSummaryLines}`
            : "\nNo tasks created yet.",
          ragSnippet ? `\nRelevant knowledge:\n${ragSnippet}` : "",
        ]
          .filter(Boolean)
          .join("\n")
      : llm.content;

  const assistantMsg = await prisma.aiMessage.create({
    data: {
      conversationId: conversation.id,
      role: "assistant",
      content: assistantText,
      toolCalls,
    },
  });

  await prisma.aiConversation.update({
    where: { id: conversation.id },
    data: { updatedAt: new Date() },
  });

  return { userMessage: userMsg, assistantMessage: assistantMsg };
}

export async function runWorkspaceAgent(
  workspaceId: string,
  userId: string,
  input: RunAgentInput,
) {
  const context = await gatherWorkspaceContext(workspaceId);
  const steps: Array<{ node: string; status: string; detail: string }> = [
    {
      node: "inspect_workspace",
      status: "completed",
      detail: `Loaded ${context.projects.length} projects and ${context.tasks.length} tasks`,
    },
  ];

  const targetProjectId = input.projectId ?? context.projects[0]?.id ?? null;

  if (input.agentType === "TASK_PLANNER" && targetProjectId) {
    const proposedTasks = [
      {
        title: `Scope & requirements: ${input.goal.slice(0, 80)}`,
        priority: "HIGH" as const,
        status: "TODO" as const,
      },
      {
        title: `Implement core deliverable: ${input.goal.slice(0, 80)}`,
        priority: "MEDIUM" as const,
        status: "TODO" as const,
      },
      {
        title: `Verify & review: ${input.goal.slice(0, 80)}`,
        priority: "MEDIUM" as const,
        status: "BACKLOG" as const,
      },
    ];

    steps.push({
      node: "plan_tasks",
      status: "completed",
      detail: `Generated ${proposedTasks.length} structured task proposals`,
    });

    if (input.requireApproval) {
      steps.push({
        node: "human_approval_gate",
        status: "waiting",
        detail: "Waiting for human approval before creating tasks",
      });

      return prisma.agentRun.create({
        data: {
          workspaceId,
          userId,
          agentType: input.agentType,
          goal: input.goal,
          status: "PENDING_APPROVAL",
          steps,
          proposal: {
            projectId: targetProjectId,
            tasks: proposedTasks,
          },
        },
      });
    }

    const createdTasks = await prisma.$transaction(
      proposedTasks.map((t, index) =>
        prisma.task.create({
          data: {
            workspaceId,
            projectId: targetProjectId,
            title: t.title,
            priority: t.priority,
            status: t.status,
            position: index,
            reporterId: userId,
          },
          select: { id: true, title: true },
        }),
      ),
    );

    steps.push({
      node: "execute_tool_create_tasks",
      status: "completed",
      detail: `Created ${createdTasks.length} tasks`,
    });

    return prisma.agentRun.create({
      data: {
        workspaceId,
        userId,
        agentType: input.agentType,
        goal: input.goal,
        status: "COMPLETED",
        steps,
        result: { createdTasks },
      },
    });
  }

  const rag =
    context.docsCount > 0
      ? await queryDocumentsWithRag(workspaceId, input.goal, 3)
      : { answer: "No documents indexed yet.", citations: [] };

  steps.push({
    node: "synthesize_report",
    status: "completed",
    detail: `Synthesized workspace status for "${input.agentType}"`,
  });

  return prisma.agentRun.create({
    data: {
      workspaceId,
      userId,
      agentType: input.agentType,
      goal: input.goal,
      status: "COMPLETED",
      steps,
      result: {
        summary: `Agent ${input.agentType} analyzed ${context.projects.length} project(s), ${context.tasks.length} task(s), and ${rag.citations.length} knowledge source(s).`,
        ragAnswer: rag.answer,
      },
    },
  });
}

export async function listAgentRuns(workspaceId: string) {
  return prisma.agentRun.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
    take: 25,
  });
}

export async function approveAgentRun(
  workspaceId: string,
  userId: string,
  runId: string,
) {
  const run = await prisma.agentRun.findFirst({
    where: { id: runId, workspaceId },
  });

  if (!run) {
    throw new AppError("Agent run not found", 404);
  }

  if (run.status !== "PENDING_APPROVAL") {
    throw new AppError("Agent run is not awaiting approval", 400);
  }

  const proposal = run.proposal as {
    projectId?: string;
    tasks?: Array<{
      title: string;
      priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
      status: "BACKLOG" | "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
    }>;
  } | null;

  if (!proposal?.projectId || !proposal.tasks?.length) {
    throw new AppError("Agent run has no executable proposal", 400);
  }

  const createdTasks = await prisma.$transaction(
    proposal.tasks.map((t, index) =>
      prisma.task.create({
        data: {
          workspaceId,
          projectId: proposal.projectId!,
          title: t.title,
          priority: t.priority,
          status: t.status,
          position: index,
          reporterId: userId,
        },
        select: { id: true, title: true },
      }),
    ),
  );

  const existingSteps = Array.isArray(run.steps) ? run.steps : [];

  return prisma.agentRun.update({
    where: { id: run.id },
    data: {
      status: "COMPLETED",
      steps: [
        ...existingSteps,
        {
          node: "execute_approved_tasks",
          status: "completed",
          detail: `Approved & created ${createdTasks.length} tasks`,
        },
      ],
      result: { createdTasks },
    },
  });
}
