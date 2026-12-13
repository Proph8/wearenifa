"use client";

import { RefreshRouteOnSave } from "@payloadcms/live-preview-react";
import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";

const never = () => () => {};
/** The page's origin, and whether it sits in the CMS's preview pane; empty on the server. */
const useOrigin = () => useSyncExternalStore(never, () => window.location.origin, () => "");
const useFramed = () => useSyncExternalStore(never, () => window.self !== window.top, () => true);

/**
 * Shown only in Draft Mode (live preview). While someone edits in the CMS, every autosave posts a
 * message to this page, which refreshes so the new draft shows. Opened outside the CMS (the same
 * browser later visiting the site), a bar says these are drafts and offers a way out.
 */
export default function LivePreview() {
  const router = useRouter();
  const path = usePathname();
  const origin = useOrigin();
  const framed = useFramed();

  return (
    <>
      {origin && <RefreshRouteOnSave refresh={() => router.refresh()} serverURL={origin} />}
      {!framed && (
        <div className="preview-bar" role="status">
          Previewing drafts <a href={`/preview/exit?path=${encodeURIComponent(path)}`}>Exit preview</a>
        </div>
      )}
    </>
  );
}
