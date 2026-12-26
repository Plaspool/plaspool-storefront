import { toApi } from "../../lib/mcp/proxy";

export const dynamic = "force-dynamic";

const handle = (request: Request) => toApi(request, "/api/mcp/shop");

export { handle as DELETE, handle as GET, handle as OPTIONS, handle as POST };
