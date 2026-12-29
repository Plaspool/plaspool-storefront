/** The short order link in our emails. A relative address keeps the shopper on the host they opened. */
export async function GET(_req: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  return new Response(null, {
    status: 302,
    headers: { location: `/account/orders/${encodeURIComponent(orderNumber)}`, "cache-control": "no-store" },
  });
}
