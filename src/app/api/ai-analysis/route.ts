import { NextResponse } from "next/server";
import { getCalculator } from "@/lib/calculators";
import { ANALYSIS_SCHEMA, buildPrompt, parseRequest, parseResult } from "@/lib/ai/analysis";
import { GeminiError, generateJson } from "@/lib/ai/gemini";
import { cacheGet, cacheKey, cacheSet, clientIp, originAllowed, takeDailyBudget, takeIpToken } from "@/lib/ai/guard";
import { referenceFor } from "@/lib/ai/reference";
import type { SourceLink } from "@/components/Sources";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_BODY_BYTES = 30_000;

interface AnalysisPayload {
  summary: string;
  points: string[];
  sources: SourceLink[];
}

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!originAllowed(req)) return fail("forbidden", 403);

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return fail("too_large", 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("bad_request", 400);
  }
  const request = parseRequest(body);
  if (!request) return fail("bad_request", 400);

  const calc = getCalculator(request.slug);
  if (!calc) return fail("unknown_calculator", 404);
  if (!process.env.GEMINI_API_KEY) return fail("unavailable", 503);

  // Identical numbers (for example the calculator defaults) get the same answer without a model call.
  const key = cacheKey(request.slug, JSON.stringify(request.fields), request.results);
  const cached = cacheGet<AnalysisPayload>(key);
  if (cached) return NextResponse.json({ ...cached, cached: true }, { headers: { "Cache-Control": "no-store" } });

  if (!takeIpToken(clientIp(req))) return fail("rate_limited", 429);
  if (!takeDailyBudget()) return fail("busy", 503);

  const reference = referenceFor(request.slug);
  const prompt = buildPrompt(calc, request, reference);
  const startedAt = Date.now();

  try {
    const result = await generateJson({
      system: prompt.system,
      user: prompt.user,
      schema: ANALYSIS_SCHEMA,
      maxOutputTokens: 400,
    });
    const parsed = parseResult(result.text);
    if (!parsed) return fail("bad_model_output", 502);

    // Token counts and timing only: never the visitor's numbers.
    console.info(
      `[ai-analysis] ${request.slug} ${result.model} in=${result.usage.promptTokenCount ?? "?"} out=${result.usage.candidatesTokenCount ?? "?"} ${Date.now() - startedAt}ms`,
    );

    const payload: AnalysisPayload = { ...parsed, sources: reference.sources };
    cacheSet(key, payload);
    return NextResponse.json({ ...payload, cached: false }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const status = err instanceof GeminiError ? err.status : 500;
    console.error(`[ai-analysis] ${request.slug} failed:`, err instanceof Error ? err.message : "unknown error");
    return fail(status === 429 ? "busy" : "upstream_error", 502);
  }
}
