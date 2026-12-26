import { toApi } from "../../../lib/mcp/proxy";

export const dynamic = "force-dynamic";

const DOCUMENTS = new Set(["oauth-authorization-server", "oauth-protected-resource"]);

async function handle(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const [document, resource, ...rest] = (await params).path;
  if (!DOCUMENTS.has(document) || rest.length > 0 || (resource !== undefined && resource !== "mcp")) {
    return new Response(null, { status: 404 });
  }
  return toApi(request, `/api/oauth/shop/${document}`);
}

export { handle as GET, handle as OPTIONS };
