import type { MetadataRoute } from "next";
import { isIndexable } from "@/lib/env";
import { PRIVATE_PATHS, SITE } from "@/lib/site";

/*
 * robots.txt. Until launch (and on every non-production deployment) everything is disallowed;
 * the meta robots tag and the X-Robots-Tag header say noindex as well. In production with
 * SITE_INDEXABLE=1: everything public is allowed, the private areas are not (both locales,
 * the APIs and the sandbox form), and the sitemap index (/sitemap-index.xml) is announced.
 *
 * AEO v3 (2026-12-12): answer-engine crawlers and their user-triggered fetchers are named
 * explicitly with the same rules as everyone else, so no default or future "*" change can shut
 * them out by accident. They get the same pages browsers get (no cloaking, no middleware).
 */
export const AI_USER_AGENTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "Google-Extended",
  "Applebot",
  "Applebot-Extended",
  "Bingbot",
  "DuckAssistBot",
  "MistralAI-User",
  "cohere-ai",
  "Meta-ExternalAgent",
  "Meta-ExternalFetcher",
  "Amazonbot",
  "YouBot",
] as const;

export default function robots(): MetadataRoute.Robots {
  if (!isIndexable()) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  const disallow = [...new Set<string>([...PRIVATE_PATHS, "/api/", "/sandbox/"])];
  return {
    rules: [
      { userAgent: [...AI_USER_AGENTS], allow: "/", disallow },
      { userAgent: "*", allow: "/", disallow },
    ],
    sitemap: `${SITE.url}/sitemap-index.xml`,
    host: SITE.url,
  };
}
