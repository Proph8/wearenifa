import type { AdminViewServerProps } from "payload";
import { DefaultTemplate } from "@payloadcms/next/templates";
import { Gutter } from "@payloadcms/ui";

/**
 * /admin/mcp: how a family member connects their own AI agent over MCP (cms/mcp.ts). The endpoint is
 * built from the request, so the steps show the right address on every deployment.
 */
export default function McpGuide({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, locale, permissions, visibleEntities } = initPageResult;
  const admin = req.payload.config.routes.admin;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "localhost:3000";
  const proto = req.headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const endpoint = `${proto}://${host}/api/mcp`;
  const code = { background: "var(--theme-elevation-50)", padding: "1rem", borderRadius: 6, overflowX: "auto" as const, whiteSpace: "pre" as const };

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      searchParams={searchParams}
      user={req.user ?? undefined}
      visibleEntities={visibleEntities}
    >
      <Gutter>
        <div style={{ maxWidth: 760, padding: "2rem 0 4rem", lineHeight: 1.6 }}>
          <p style={{ textTransform: "uppercase", letterSpacing: "0.08em", opacity: 0.6 }}>AI agents</p>
          <h1>Write and edit from your own AI agent.</h1>
          <p>
            Connect Claude Code, Codex, Claude Desktop or any app that speaks MCP. The agent can read every post,
            profile and project and save changes as drafts. It can never publish: you check its draft in Live Preview
            here and press Publish yourself.
          </p>

          <h2>1. Make an API key</h2>
          <p>
            Go to <a href={`${admin}/collections/payload-mcp-api-keys/create`}>MCP › API Keys › Create new</a>. Name it
            (for example &ldquo;Claude Code, my laptop&rdquo;), then tick <em>Find</em> on what it may read and{" "}
            <em>Create</em>/<em>Update</em> on what it may change, and tick the tools <code>savePostDraft</code>,{" "}
            <code>saveMemberDraft</code>, <code>saveProjectDraft</code> and <code>saveFamilyDraft</code>. Tick{" "}
            <em>Enable API key</em>, save, and copy the key. Treat it like a password.
          </p>

          <h2>2. Connect your agent</h2>
          <p>
            The server address is <code>{endpoint}</code>; the key goes in an <code>Authorization: Bearer</code> header.
          </p>
          <h3>Claude Code</h3>
          <pre style={code}>{`claude mcp add --transport http nifa ${endpoint} \\
  --header "Authorization: Bearer YOUR_KEY"`}</pre>
          <h3>Codex</h3>
          <p>
            In <code>~/.codex/config.toml</code>, then set <code>NIFA_MCP_KEY</code> to your key:
          </p>
          <pre style={code}>{`[mcp_servers.nifa]
url = "${endpoint}"
bearer_token_env_var = "NIFA_MCP_KEY"`}</pre>
          <h3>Claude Desktop and other apps</h3>
          <pre style={code}>{`{
  "mcpServers": {
    "nifa": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "${endpoint}", "--header", "Authorization:\${AUTH}"],
      "env": { "AUTH": "Bearer YOUR_KEY" }
    }
  }
}`}</pre>

          <h2>3. Ask in plain words</h2>
          <ul>
            <li>&ldquo;Turn these notes into a blog post by Fazna and save it as a draft.&rdquo;</li>
            <li>&ldquo;Add this poem by Nisham. Keep my line breaks exactly.&rdquo;</li>
            <li>&ldquo;Add my new job to my Path, newest first.&rdquo;</li>
          </ul>
          <p>
            The agent writes long text in Markdown; it is turned into the editor&rsquo;s format when saved. It can use
            photos already in the library but can&rsquo;t upload new ones.
          </p>

          <h2>4. Review and publish</h2>
          <p>
            The agent replies with a link here. Open it, check Live Preview, then Publish. Every save stays in Version
            history. To cut an agent off, delete its key or untick <em>Enable API key</em>.
          </p>
        </div>
      </Gutter>
    </DefaultTemplate>
  );
}
