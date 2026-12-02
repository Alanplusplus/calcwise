/**
 * Abuse and cost guards for the AI analysis endpoint: origin check, per-IP rate limit, a global
 * daily call budget, and a short-lived result cache. Server only.
 *
 * State lives in module memory, so on serverless hosting each warm instance keeps its own counters.
 * That is enough to stop casual abuse and to cap a launch-day spike per instance; a hard
 * spending cap belongs in the Google Cloud budget for the API key.
 */

import { createHash } from "node:crypto";
import { site } from "@/lib/site";

const TEN_MINUTES = 10 * 60 * 1000;
const ONE_DAY = 24 * 60 * 60 * 1000;
const PER_IP_PER_WINDOW = 8;
const PER_IP_PER_DAY = 40;
const MAX_TRACKED_IPS = 5000;

const CACHE_TTL = 12 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;

const ipHits = new Map<string, number[]>();
const budget = { day: "", used: 0 };
const cache = new Map<string, { at: number; value: unknown }>();

/** The browser calls from our own pages; reject other origins (and bare scripts) before spending anything. */
export function originAllowed(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  let host: string;
  try {
    host = new URL(origin).hostname;
  } catch {
    return false;
  }
  const siteHost = new URL(site.url).hostname;
  if (host === siteHost || host === siteHost.replace(/^www\./, "")) return true;
  // Vercel sets VERCEL_ENV on every deployment; local `next dev` / `next start` has none.
  if (process.env.VERCEL_ENV === "production") return false;
  if (host === "localhost" || host === "127.0.0.1") return true;
  return process.env.VERCEL_ENV === "preview" && host.endsWith(".vercel.app");
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

/** Record one model call for this IP. Returns false when the IP is over its limit. */
export function takeIpToken(ip: string, now = Date.now()): boolean {
  const recent = (ipHits.get(ip) ?? []).filter((t) => now - t < ONE_DAY);
  const inWindow = recent.filter((t) => now - t < TEN_MINUTES).length;
  if (inWindow >= PER_IP_PER_WINDOW || recent.length >= PER_IP_PER_DAY) {
    ipHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipHits.set(ip, recent);

  if (ipHits.size > MAX_TRACKED_IPS) {
    for (const [key, times] of ipHits) {
      if (times.every((t) => now - t >= ONE_DAY)) ipHits.delete(key);
    }
  }
  return true;
}

/** Count one model call against today's global budget. Returns false once the daily cap is reached. */
export function takeDailyBudget(now = new Date()): boolean {
  const limit = Number(process.env.AI_DAILY_LIMIT) || 3000;
  const day = now.toISOString().slice(0, 10);
  if (budget.day !== day) {
    budget.day = day;
    budget.used = 0;
  }
  if (budget.used >= limit) return false;
  budget.used += 1;
  return true;
}

export function cacheKey(...parts: string[]): string {
  return createHash("sha256").update(parts.join("\u0000")).digest("hex");
}

export function cacheGet<T>(key: string, now = Date.now()): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (now - entry.at > CACHE_TTL) {
    cache.delete(key);
    return undefined;
  }
  return entry.value as T;
}

export function cacheSet(key: string, value: unknown, now = Date.now()): void {
  cache.set(key, { at: now, value });
  if (cache.size > MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
}
