import { draftMode } from "next/headers";
import { redirect } from "next/navigation";

/** Leaves live preview: the site shows published content again. */
export async function GET(req: Request) {
  (await draftMode()).disable();
  const path = new URL(req.url).searchParams.get("path") ?? "/";
  redirect(path.startsWith("/") && !path.startsWith("//") ? path : "/");
}
