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

export default {
  async fetch(request, env, ctx) {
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
