import { toApi } from "../../../lib/mcp/proxy";

export const dynamic = "force-dynamic";

const PATHS = new Set(["authorize", "register", "revoke", "token"]);

async function handle(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  return PATHS.has(path) ? toApi(request, `/api/oauth/shop/${path}`) : new Response(null, { status: 404 });
}

export { handle as GET, handle as OPTIONS, handle as POST };
