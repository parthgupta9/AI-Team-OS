import { z } from "zod";

export const createWorkflowSchema = z.object({
  name: z.string().trim().min(2).max(120),
  trigger: z.enum(["TASK_MOVED_TO_REVIEW", "TASK_CREATED", "MANUAL"]),
  action: z.enum(["AI_REVIEW_CHECKLIST", "NOTIFY_OWNER", "SYSTEM_LOG"]),
  isActive: z.boolean().default(true),
});

export const updateWorkflowSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  isActive: z.boolean().optional(),
});

export type CreateWorkflowInput = z.infer<typeof createWorkflowSchema>;
export type UpdateWorkflowInput = z.infer<typeof updateWorkflowSchema>;
