import {
  FALLBACK_MODEL,
  OPENROUTER_URL,
  PRIMARY_MODEL,
  REQUEST_TIMEOUT_MS,
} from "@/lib/constants";
import { parseJsonObject } from "@/lib/json";
import type { ApiMeta } from "@/types/game";

export class ModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ModelError";
  }
}

function readApiKey(): string | undefined {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  return key ? key : undefined;
}

export function hasApiKey(): boolean {
  return Boolean(readApiKey());
}

export function mockMeta(): ApiMeta {
  return {
    model: null,
    usedFallback: false,
    mock: true,
    primaryModel: PRIMARY_MODEL,
    fallbackModel: FALLBACK_MODEL,
  };
}

async function completeOnce(
  model: string,
  system: string,
  user: string,
): Promise<Record<string, unknown>> {
  const apiKey = readApiKey();
  if (!apiKey) {
    throw new ModelError("OPENROUTER_API_KEY is not configured");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://xutureative.local",
        "X-Title": "Xutureative",
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        max_tokens: 4000,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new ModelError(`OpenRouter HTTP ${response.status} for ${model}`);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = payload.choices?.[0]?.message?.content;
    const text =
      typeof content === "string"
        ? content
        : Array.isArray(content)
          ? content
              .map((part) =>
                typeof part === "string"
                  ? part
                  : typeof part === "object" && part && "text" in part
                    ? String((part as { text: unknown }).text ?? "")
                    : "",
              )
              .join("")
          : "";

    if (!text.trim()) {
      throw new ModelError(`Empty completion from ${model}`);
    }

    return parseJsonObject(text);
  } catch (error) {
    if (error instanceof ModelError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new ModelError(`Timeout calling ${model}`);
    }
    throw new ModelError(
      error instanceof Error ? error.message : `Failed calling ${model}`,
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function completeJson(
  system: string,
  user: string,
): Promise<{ data: Record<string, unknown>; meta: ApiMeta }> {
  try {
    const data = await completeOnce(PRIMARY_MODEL, system, user);
    return {
      data,
      meta: {
        model: PRIMARY_MODEL,
        usedFallback: false,
        mock: false,
        primaryModel: PRIMARY_MODEL,
        fallbackModel: FALLBACK_MODEL,
      },
    };
  } catch {
    const data = await completeOnce(FALLBACK_MODEL, system, user);
    return {
      data,
      meta: {
        model: FALLBACK_MODEL,
        usedFallback: true,
        mock: false,
        primaryModel: PRIMARY_MODEL,
        fallbackModel: FALLBACK_MODEL,
      },
    };
  }
}
