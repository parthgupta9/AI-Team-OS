export interface LlmCompletionOptions {
  systemPrompt: string;
  userPrompt: string;
  model?: string;
}

export interface LlmCompletionResult {
  content: string;
  provider: "gemini" | "openai" | "anthropic" | "local-fallback";
  model: string;
}

export async function generateLlmCompletion(
  options: LlmCompletionOptions,
): Promise<LlmCompletionResult> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();

  if (geminiKey && geminiKey.length > 10) {
    const model =
      options.model ??
      process.env.GEMINI_MODEL?.trim() ??
      "gemini-3.5-flash-lite";
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiKey,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: options.systemPrompt }],
            },
            contents: [
              {
                role: "user",
                parts: [{ text: options.userPrompt }],
              },
            ],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 1024,
            },
          }),
        },
      );

      if (response.ok) {
        const json = (await response.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const content = json.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("")
          .trim();
        if (content) {
          return { content, provider: "gemini", model };
        }
      } else {
        console.warn(
          `Gemini API returned status ${response.status} for model "${model}"`,
        );
      }
    } catch (error) {
      console.warn(
        "Gemini API call failed:",
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  if (openAiKey && openAiKey.length > 10) {
    const model = options.model ?? "gpt-4o-mini";
    try {
      const response = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: options.systemPrompt },
              { role: "user", content: options.userPrompt },
            ],
            temperature: 0.3,
          }),
        },
      );

      if (response.ok) {
        const json = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = json.choices?.[0]?.message?.content?.trim();
        if (content) {
          return { content, provider: "openai", model };
        }
      }
    } catch {
      // Fall back below
    }
  }

  if (anthropicKey && anthropicKey.length > 10) {
    const model = options.model ?? "claude-3-5-haiku-latest";
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": anthropicKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: 1024,
          system: options.systemPrompt,
          messages: [{ role: "user", content: options.userPrompt }],
        }),
      });

      if (response.ok) {
        const json = (await response.json()) as {
          content?: Array<{ text?: string }>;
        };
        const content = json.content?.[0]?.text?.trim();
        if (content) {
          return { content, provider: "anthropic", model };
        }
      }
    } catch {
      // Fall back below
    }
  }

  return {
    content: options.userPrompt,
    provider: "local-fallback",
    model: "workspace-synthesizer-v1",
  };
}

export async function generateGeminiEmbedding(
  text: string,
): Promise<number[] | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (!geminiKey || geminiKey.length <= 10) {
    return null;
  }

  const model =
    process.env.GEMINI_EMBEDDING_MODEL?.trim() ?? "gemini-embedding-001";

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:embedContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiKey,
        },
        body: JSON.stringify({
          content: {
            parts: [{ text: text.slice(0, 8000) }],
          },
        }),
      },
    );

    if (!response.ok) {
      return null;
    }

    const json = (await response.json()) as {
      embedding?: { values?: number[] };
    };
    const values = json.embedding?.values;
    if (!Array.isArray(values) || values.length === 0) {
      return null;
    }

    const norm = Math.sqrt(values.reduce((sum, v) => sum + v * v, 0));
    return norm === 0 ? values : values.map((v) => v / norm);
  } catch {
    return null;
  }
}
