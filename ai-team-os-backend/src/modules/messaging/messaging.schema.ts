import { z } from "zod";

export const createChannelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Channel name must be at least 2 characters")
    .max(60, "Channel name must be at most 60 characters"),
  type: z.enum(["PUBLIC", "PRIVATE"]).default("PUBLIC"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be at most 500 characters")
    .optional(),
  memberIds: z.array(z.uuid()).max(50).optional(),
});

export const createDirectChannelSchema = z.object({
  targetUserId: z.uuid("Valid targetUserId is required"),
});

export const sendMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(4000, "Message must be at most 4000 characters"),
});

export const listMessagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type CreateChannelInput = z.infer<typeof createChannelSchema>;
export type CreateDirectChannelInput = z.infer<typeof createDirectChannelSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
