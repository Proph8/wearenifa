import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { getPayload } from "payload";
import config from "@payload-config";

/**
 * Entry to live preview: /preview?path=/posts/we-got-married. The CMS editor's preview pane loads it.
 * Only a signed-in CMS user may turn on Draft Mode (the admin's login cookie comes with the request),
 * then the page itself shows the latest drafts. /preview/exit turns it off.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const path = url.searchParams.get("path") ?? "/";
  // Only paths on this site: no "//other.host" or full URLs.
  const safe = path.startsWith("/") && !path.startsWith("//") ? path : "/";

  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: req.headers });
  if (!user) return new Response("Sign in to the CMS to preview drafts.", { status: 401 });

  (await draftMode()).enable();
  redirect(safe);
}
