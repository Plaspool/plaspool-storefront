import { unstable_cache } from "next/cache";
import { ADDONS_TAG, CATALOG_TAG, MARKETING_TAG } from "@plaspool/shop";

export const dynamic = "force-dynamic";

/** When the shop was last changed. Cached under the tags a purge clears, so it moves only
 *  when one lands, and an open page can ask for it without touching the API. */
const lastChange = unstable_cache(async () => Date.now(), ["last-change"], {
  tags: [CATALOG_TAG, MARKETING_TAG, ADDONS_TAG],
  revalidate: false,
});

export async function GET() {
  return Response.json({ at: await lastChange() }, { headers: { "cache-control": "no-store" } });
}
