"use client";

import { Link, useConfig } from "@payloadcms/ui";

/** A link under the admin nav to the AI agents guide (/admin/mcp). */
export default function McpNavLink() {
  const { config } = useConfig();
  return (
    <Link className="nav__link" href={`${config.routes.admin}/mcp`} id="nav-mcp-guide" prefetch={false}>
      <span className="nav__link-label">AI agents (MCP) guide</span>
    </Link>
  );
}
