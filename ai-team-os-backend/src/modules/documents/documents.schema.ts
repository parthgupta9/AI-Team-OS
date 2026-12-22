import { z } from "zod";

export const createDocumentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Document title must be at least 2 characters")
    .max(200, "Document title must be at most 200 characters"),
  content: z
    .string()
    .trim()
    .min(1, "Document content cannot be empty")
    .max(50000, "Document content must be at most 50,000 characters"),
});

export const updateDocumentSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  content: z.string().trim().min(1).max(50000).optional(),
});

export const ragQuerySchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, "Query must be at least 2 characters")
    .max(1000),
  topK: z.number().int().min(1).max(10).default(4),
});

export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
export type RagQueryInput = z.infer<typeof ragQuerySchema>;
