import { z } from "zod";

export const createMeetingSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).optional(),
  scheduledAt: z.iso.datetime().nullable().optional(),
  notes: z.string().trim().max(20000).optional(),
});

export const updateMeetingSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  status: z.enum(["SCHEDULED", "LIVE", "ENDED"]).optional(),
  notes: z.string().trim().max(20000).nullable().optional(),
});

export type CreateMeetingInput = z.infer<typeof createMeetingSchema>;
export type UpdateMeetingInput = z.infer<typeof updateMeetingSchema>;
