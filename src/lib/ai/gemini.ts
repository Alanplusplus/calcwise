/**
 * Minimal Gemini client (generateContent over REST, no SDK). Server only.
 *
 * Env: GEMINI_API_KEY (required), GEMINI_MODEL (optional, defaults to the cheapest Flash-Lite model).
 * The key goes in the x-goog-api-key header so it never appears in URLs or logs.
 */

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const RETRYABLE = new Set([408, 429, 500, 502, 503, 504]);

export class GeminiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export interface GeminiUsage {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  totalTokenCount?: number;
}

export interface GeminiJsonResult {
  text: string;
  model: string;
  usage: GeminiUsage;
}

interface JsonRequest {
  system: string;
  user: string;
  /** Gemini responseSchema (OpenAPI subset). */
  schema: Record<string, unknown>;
  maxOutputTokens: number;
}

export function geminiModel(): string {
  return process.env.GEMINI_MODEL || DEFAULT_MODEL;
}

/** Older 2.5 models take a thinking token budget; newer ones take a level. Thinking is off or minimal: the task is short. */
function thinkingConfig(model: string): Record<string, unknown> {
  if (model.startsWith("gemini-2.5")) return { thinkingBudget: 0 };
  return { thinkingLevel: "minimal" };
}

async function callOnce(model: string, apiKey: string, request: JsonRequest): Promise<Response> {
  return fetch(`${API_BASE}/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: request.system }] },
      contents: [{ role: "user", parts: [{ text: request.user }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: request.maxOutputTokens,
        responseMimeType: "application/json",
        responseSchema: request.schema,
        thinkingConfig: thinkingConfig(model),
      },
    }),
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
}

export async function generateJson(request: JsonRequest): Promise<GeminiJsonResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new GeminiError("GEMINI_API_KEY is not configured", 503);
  const model = geminiModel();

  let response = await callOnce(model, apiKey, request).catch((err: unknown) => {
    throw new GeminiError(err instanceof Error ? err.message : "request failed", 504);
  });
  if (RETRYABLE.has(response.status)) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    response = await callOnce(model, apiKey, request).catch((err: unknown) => {
      throw new GeminiError(err instanceof Error ? err.message : "request failed", 504);
    });
  }

  const payload = (await response.json().catch(() => null)) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> }; finishReason?: string }>;
    promptFeedback?: { blockReason?: string };
    usageMetadata?: GeminiUsage;
    error?: { message?: string; status?: string };
  } | null;

  if (!response.ok) {
    const detail = payload?.error?.message || payload?.error?.status || "";
    throw new GeminiError(`Gemini HTTP ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`, response.status);
  }

  const candidate = payload?.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .filter((part) => !part.thought && part.text)
    .map((part) => part.text)
    .join("")
    .trim();
  if (!text) {
    const reason = payload?.promptFeedback?.blockReason || candidate?.finishReason || "no text";
    throw new GeminiError(`Gemini returned no text (${reason})`, 502);
  }

  return { text, model, usage: payload?.usageMetadata ?? {} };
}
