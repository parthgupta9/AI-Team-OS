import { z } from "zod";

export const createAiConversationSchema = z.object({
  title: z.string().trim().min(2).max(120).default("Workspace Assistant"),
});

export const sendAiMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(4000),
});

export const runAgentSchema = z.object({
  agentType: z.enum(["PROJECT_MANAGER", "TASK_PLANNER", "RESEARCH_AGENT"]),
  goal: z.string().trim().min(4, "Goal must be at least 4 characters").max(1000),
  projectId: z.uuid().optional(),
  requireApproval: z.boolean().default(true),
});

export type CreateAiConversationInput = z.infer<
  typeof createAiConversationSchema
>;
export type SendAiMessageInput = z.infer<typeof sendAiMessageSchema>;
export type RunAgentInput = z.infer<typeof runAgentSchema>;
