import { prisma } from "../../config/database.js";
import { AppError } from "../../utils/app-error.js";
import {
  generateGeminiEmbedding,
  generateLlmCompletion,
} from "../ai/llm.client.js";
import type {
  CreateDocumentInput,
  UpdateDocumentInput,
} from "./documents.schema.js";

const EMBEDDING_DIM = 64;

export function chunkText(text: string, maxChars = 500): string[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = "";

  for (const para of paragraphs) {
    if (current.length + para.length + 2 <= maxChars) {
      current = current ? `${current}\n\n${para}` : para;
    } else {
      if (current) chunks.push(current);
      if (para.length <= maxChars) {
        current = para;
      } else {
        for (let i = 0; i < para.length; i += maxChars) {
          chunks.push(para.slice(i, i + maxChars));
        }
        current = "";
      }
    }
  }

  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text.slice(0, maxChars)];
}

export function embedText(text: string): number[] {
  const vec = new Array<number>(EMBEDDING_DIM).fill(0);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);

  for (const token of tokens) {
    let hash = 2166136261;
    for (let i = 0; i < token.length; i++) {
      hash ^= token.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const idx = Math.abs(hash) % EMBEDDING_DIM;
    vec[idx] += 1;
  }

  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
  if (norm === 0) return vec;
  return vec.map((v) => v / norm);
}

async function computeEmbedding(text: string): Promise<number[]> {
  const geminiVec = await generateGeminiEmbedding(text);
  return geminiVec ?? embedText(text);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

const authorSelect = {
  id: true,
  name: true,
  email: true,
} as const;

export async function createDocument(
  workspaceId: string,
  authorId: string,
  input: CreateDocumentInput,
) {
  const chunks = chunkText(input.content);
  const embeddings = await Promise.all(chunks.map((c) => computeEmbedding(c)));

  return prisma.$transaction(async (tx) => {
    const doc = await tx.document.create({
      data: {
        workspaceId,
        authorId,
        title: input.title,
        content: input.content,
      },
      include: {
        author: { select: authorSelect },
        _count: { select: { chunks: true } },
      },
    });

    await tx.documentChunk.createMany({
      data: chunks.map((chunk, index) => ({
        documentId: doc.id,
        workspaceId,
        chunkIndex: index,
        content: chunk,
        embedding: embeddings[index],
      })),
    });

    return doc;
  });
}

export async function listWorkspaceDocuments(workspaceId: string) {
  return prisma.document.findMany({
    where: { workspaceId },
    include: {
      author: { select: authorSelect },
      _count: { select: { chunks: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getDocumentById(workspaceId: string, documentId: string) {
  const doc = await prisma.document.findFirst({
    where: { id: documentId, workspaceId },
    include: {
      author: { select: authorSelect },
      _count: { select: { chunks: true } },
    },
  });

  if (!doc) {
    throw new AppError("Document not found", 404);
  }

  return doc;
}

export async function updateDocument(
  workspaceId: string,
  documentId: string,
  input: UpdateDocumentInput,
) {
  const existing = await prisma.document.findFirst({
    where: { id: documentId, workspaceId },
  });

  if (!existing) {
    throw new AppError("Document not found", 404);
  }

  const chunks =
    input.content !== undefined ? chunkText(input.content) : null;
  const embeddings = chunks
    ? await Promise.all(chunks.map((c) => computeEmbedding(c)))
    : null;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.document.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.content !== undefined ? { content: input.content } : {}),
      },
      include: {
        author: { select: authorSelect },
        _count: { select: { chunks: true } },
      },
    });

    if (chunks && embeddings) {
      await tx.documentChunk.deleteMany({
        where: { documentId: existing.id },
      });
      await tx.documentChunk.createMany({
        data: chunks.map((chunk, index) => ({
          documentId: existing.id,
          workspaceId,
          chunkIndex: index,
          content: chunk,
          embedding: embeddings[index],
        })),
      });
    }

    return updated;
  });
}

export async function deleteDocument(workspaceId: string, documentId: string) {
  const existing = await prisma.document.findFirst({
    where: { id: documentId, workspaceId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Document not found", 404);
  }

  await prisma.document.delete({ where: { id: existing.id } });
}

export async function queryDocumentsWithRag(
  workspaceId: string,
  query: string,
  topK = 4,
) {
  const chunks = await prisma.documentChunk.findMany({
    where: { workspaceId },
    include: {
      document: {
        select: { id: true, title: true },
      },
    },
  });

  if (chunks.length === 0) {
    return {
      answer:
        "No knowledge documents exist in this workspace yet. Add a document first to query it with RAG.",
      citations: [],
    };
  }

  const queryVec = await computeEmbedding(query);
  const queryTerms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 2);

  const scored = chunks
    .map((chunk) => {
      const vecScore = cosineSimilarity(queryVec, chunk.embedding);
      const lower = chunk.content.toLowerCase();
      const keywordHits = queryTerms.filter((t) => lower.includes(t)).length;
      const score = vecScore + keywordHits * 0.15;
      return { chunk, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  const citations = scored.map(({ chunk, score }) => ({
    documentId: chunk.document.id,
    documentTitle: chunk.document.title,
    chunkIndex: chunk.chunkIndex,
    excerpt: chunk.content,
    score: Number(score.toFixed(3)),
  }));

  const contextBlock = citations
    .map(
      (c, i) =>
        `[${i + 1}] (${c.documentTitle}): ${c.excerpt}`,
    )
    .join("\n\n");

  const llm = await generateLlmCompletion({
    systemPrompt:
      "You are the AI Team OS knowledge assistant. Answer concisely using ONLY the provided workspace document excerpts and cite sources as [1], [2], etc.",
    userPrompt: `Question: ${query}\n\nWorkspace Sources:\n${contextBlock}`,
  });

  const answer =
    llm.provider === "local-fallback"
      ? `Based on ${citations.length} workspace source(s):\n\n${citations
          .map((c, i) => `[${i + 1}] **${c.documentTitle}**: ${c.excerpt}`)
          .join("\n\n")}`
      : llm.content;

  return { answer, citations };
}
