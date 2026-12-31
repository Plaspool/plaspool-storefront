import handler from "./.open-next/worker.js";

export { BucketCachePurge, DOQueueHandler, DOShardedTagCache } from "./.open-next/worker.js";

const isVisit = (request) =>
  request.method === "GET" && (request.headers.get("accept") ?? "").includes("text/html") && !request.headers.has("rsc");

/** The framework answers a failed page with bare text. A person gets a page that explains itself. */
async function calmPage(request, env, fallback) {
  const page = await env.ASSETS.fetch(new URL("/offline.html", request.url)).catch(() => null);
  if (!page?.ok) return fallback ?? new Response("PlaSpool will be right back.", { status: 503 });
  return new Response(page.body, {
    status: 503,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "retry-after": "60",
      "x-plaspool-page": "down",
    },
  });
}

/**
 * A browser can show its saved copy of a page from an earlier release, whose stylesheet is gone.
 * Such a page gets words and no broken layout. Pages with the style guard show its panel instead.
 */
const OLD_PAGE = `html:not(:has(#style-guard)){background:#fff}
html:not(:has(#style-guard)) body{display:none}
html:not(:has(#style-guard))::before{content:"PlaSpool has been updated\\A Refresh this page to carry on.";white-space:pre-line;display:block;padding:35vh 24px 0;color:#0a0a0a;font:18px/1.8 ui-monospace,Menlo,Consolas,monospace;text-align:center}`;

const lostStyle = (request) => {
  const { pathname } = new URL(request.url);
  return pathname.startsWith("/_next/static/") && pathname.endsWith(".css");
};

export default {
  async fetch(request, env, ctx) {
    if (lostStyle(request)) {
      const kept = await env.ASSETS.fetch(request);
      if (kept.status !== 404) return kept;
      return new Response(OLD_PAGE, {
        headers: { "content-type": "text/css; charset=utf-8", "cache-control": "no-store", "x-plaspool-style": "gone" },
      });
    }
    let response;
    try {
      response = await handler.fetch(request, env, ctx);
    } catch (err) {
      if (!isVisit(request)) throw err;
      console.error("[worker] page failed", err instanceof Error ? err.name : typeof err);
      return calmPage(request, env, null);
    }
    return response.status >= 500 && isVisit(request) ? calmPage(request, env, response) : response;
  },
};
