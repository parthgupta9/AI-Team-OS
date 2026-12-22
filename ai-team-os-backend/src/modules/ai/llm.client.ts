export interface LlmCompletionOptions {
  systemPrompt: string;
  userPrompt: string;
  model?: string;
}

export interface LlmCompletionResult {
  content: string;
  provider: "openai" | "anthropic" | "local-fallback";
  model: string;
}

export async function generateLlmCompletion(
  options: LlmCompletionOptions,
): Promise<LlmCompletionResult> {
  const openAiKey = process.env.OPENAI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;

  if (openAiKey && openAiKey.trim().length > 10) {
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
      // Fall back to deterministic workspace synthesizer below
    }
  }

  if (anthropicKey && anthropicKey.trim().length > 10) {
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
      // Fall back to deterministic workspace synthesizer below
    }
  }

  return {
    content: options.userPrompt,
    provider: "local-fallback",
    model: "workspace-synthesizer-v1",
  };
}
