"use client";

import { useEffect, useRef, useState } from "react";
import { SparklesIcon } from "./Icons";
import { Sources, type SourceLink } from "./Sources";
import { readSnapshot, snapshotPreview } from "@/lib/ai/snapshot";

interface Props {
  /** Calculator slug, sent so the server can attach the right reference data. */
  slug: string;
  /** Short calculator name for the button's accessible label. */
  name: string;
}

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; summary: string; points: string[]; sources: SourceLink[]; stale: boolean }
  | { status: "error"; message: string };

const ERROR_MESSAGES: Record<string, string> = {
  rate_limited: "You have used the AI analysis a lot in a short time. Please try again in a few minutes.",
  busy: "The AI analysis is busy right now. Your calculator results above are unaffected. Please try again shortly.",
  unavailable: "The AI analysis is not available right now. Your calculator results above are unaffected.",
};
const GENERIC_ERROR = "Something went wrong while writing the analysis. Your calculator results above are unaffected. Please try again.";

function findWidget(panel: HTMLElement | null): HTMLElement | null {
  let el = panel?.previousElementSibling ?? null;
  while (el) {
    if (el.classList.contains("calc-widget")) return el as HTMLElement;
    el = el.previousElementSibling;
  }
  return document.querySelector<HTMLElement>(".calc-widget");
}

/** Usage events go to the GTM data layer. Only the calculator slug is sent, never a number the visitor typed. */
function track(event: string, calculator: string) {
  const w = window as unknown as { dataLayer?: unknown[] };
  w.dataLayer?.push({ event, calculator });
}

export function AiAnalysis({ slug, name }: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const [state, setState] = useState<State>({ status: "idle" });
  const [preview, setPreview] = useState("");

  // Mark an existing analysis as out of date as soon as the visitor edits an input.
  useEffect(() => {
    const widget = findWidget(panelRef.current);
    if (!widget) return;
    const markStale = () =>
      setState((s) => (s.status === "done" && !s.stale ? { ...s, stale: true } : s));
    widget.addEventListener("input", markStale);
    widget.addEventListener("change", markStale);
    return () => {
      widget.removeEventListener("input", markStale);
      widget.removeEventListener("change", markStale);
    };
  }, []);

  function refreshPreview() {
    const widget = findWidget(panelRef.current);
    setPreview(widget ? snapshotPreview(readSnapshot(widget)) : "");
  }

  async function analyze() {
    const widget = findWidget(panelRef.current);
    if (!widget) {
      setState({ status: "error", message: GENERIC_ERROR });
      return;
    }
    const snapshot = readSnapshot(widget);
    setState({ status: "loading" });
    track("ai_analysis_request", slug);

    try {
      const res = await fetch("/api/ai-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, fields: snapshot.fields, results: snapshot.results }),
      });
      const data = (await res.json().catch(() => null)) as {
        summary?: string;
        points?: string[];
        sources?: SourceLink[];
        error?: string;
      } | null;

      if (!res.ok || !data?.summary || !Array.isArray(data.points)) {
        track("ai_analysis_error", slug);
        setState({ status: "error", message: ERROR_MESSAGES[data?.error ?? ""] ?? GENERIC_ERROR });
        return;
      }
      track("ai_analysis_result", slug);
      setState({
        status: "done",
        summary: data.summary,
        points: data.points,
        sources: data.sources ?? [],
        stale: false,
      });
    } catch {
      track("ai_analysis_error", slug);
      setState({ status: "error", message: "Could not reach the AI service. Check your connection and try again." });
    }
  }

  const loading = state.status === "loading";
  const done = state.status === "done";

  return (
    <section
      ref={panelRef}
      aria-labelledby={`ai-analysis-${slug}`}
      className="mt-6 rounded-xl border border-ink-200 border-l-[3px] border-l-gold-500 bg-white p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 id={`ai-analysis-${slug}`} className="eyebrow flex items-center gap-2 font-sans">
          <SparklesIcon className="h-4 w-4" />
          AI analysis
        </h2>
        <span className="rounded-full border border-gold-300 bg-gold-50 px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-gold-700">
          Beta
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <p className="font-serif text-[1.125rem] font-semibold leading-snug text-ink-900">
            Get a plain-English read of these numbers
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-600">
            Optional. When you click, your current inputs and results are sent to an AI model that
            writes a short summary. We do not store them.
          </p>
        </div>
        <button
          type="button"
          onClick={analyze}
          disabled={loading}
          aria-label={`Analyze my ${name} result with AI`}
          className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 disabled:cursor-wait disabled:opacity-70 ${
            done && !(state.status === "done" && state.stale)
              ? "border border-ink-300 bg-white text-ink-800 hover:border-brand-700 hover:text-brand-700"
              : "bg-brand-800 text-white hover:bg-brand-700"
          }`}
        >
          {loading ? (
            <svg className="h-4 w-4 animate-spin motion-reduce:animate-none" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" className="opacity-25" />
              <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          ) : (
            <SparklesIcon className="h-4 w-4" />
          )}
          {loading ? "Reading your numbers" : done ? "Analyze again" : "Analyze my result"}
        </button>
      </div>

      <details
        className="mt-3 text-xs text-ink-500"
        onToggle={(e) => {
          if (e.currentTarget.open) refreshPreview();
        }}
      >
        <summary className="cursor-pointer select-none font-medium text-ink-600 hover:text-brand-700">
          See exactly what would be sent
        </summary>
        <pre className="mt-2 max-h-52 overflow-auto whitespace-pre-wrap rounded-md border border-ink-200 bg-ink-50 p-3 font-sans text-xs leading-relaxed text-ink-700">
          {preview}
        </pre>
      </details>

      <div aria-live="polite">
        {state.status === "error" && (
          <p className="mt-4 rounded-md border border-ink-200 bg-ink-50 px-3.5 py-3 text-sm text-ink-700">
            {state.message}
          </p>
        )}

        {state.status === "done" && (
          <div className="mt-5 border-t border-ink-200 pt-5">
            {state.stale && (
              <p className="mb-3 text-xs font-medium text-gold-700">
                Your inputs changed after this analysis. Click Analyze again to refresh it.
              </p>
            )}
            <p className={`font-serif text-[1.125rem] leading-snug text-ink-900 ${state.stale ? "opacity-60" : ""}`}>
              {state.summary}
            </p>
            <ul className={`mt-3.5 space-y-2.5 ${state.stale ? "opacity-60" : ""}`}>
              {state.points.map((point, i) => (
                <li key={i} className="flex items-start gap-3 text-[0.9375rem] leading-relaxed text-ink-700">
                  <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-gold-500" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            {state.sources.length > 0 && <Sources items={state.sources} className="mt-5" />}
            <p className="mt-4 text-xs leading-relaxed text-ink-500">
              AI-generated for education. It can make mistakes and is not financial, tax, or legal
              advice. The calculator figures above are the source of truth.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
