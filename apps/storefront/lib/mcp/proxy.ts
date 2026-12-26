import { ENV } from "@plaspool/brand/environment";

const REQUEST_HEADERS = [
  "accept",
  "authorization",
  "content-type",
  "last-event-id",
  "mcp-method",
  "mcp-name",
  "mcp-protocol-version",
  "mcp-session-id",
  "origin",
  "access-control-request-headers",
  "access-control-request-method",
];

/**
 * Passes an assistant's request to the API so the shop's MCP server lives on the
 * shop's own domain. Cookies are never forwarded: these routes are bearer-only.
 */
export async function toApi(request: Request, path: string): Promise<Response> {
  const headers = new Headers();
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const hasBody = request.method !== "GET" && request.method !== "HEAD" && request.method !== "OPTIONS";
  const res = await fetch(`${ENV.api}${path}${new URL(request.url).search}`, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    redirect: "manual",
    cache: "no-store",
  });
  const out = new Headers(res.headers);
  for (const name of ["content-encoding", "content-length", "transfer-encoding", "set-cookie"]) out.delete(name);
  return new Response(res.body, { status: res.status, headers: out });
}
