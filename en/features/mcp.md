---
title: "SQL Visualizer MCP Server (SQL Tools for AI Agents)"
description: 'Eleven read-only sqlv_* MCP tools for AI agents from IntelliJ IDEA: render SQL, restore logs, table schema, EXPLAIN plans, rollback plans and perf advice.'
---

<script setup>
import GeoFacts from '../../.vitepress/theme/components/GeoFacts.vue'
</script>

# MCP Server: SQL Tools for AI Agents

<GeoFacts />

The plugin registers eleven tools with IDEA's built-in MCP Server, letting external agents such as [Claude Code](https://code.claude.com/docs/en/overview), [Cursor](https://cursor.com/), [JetBrains AI Assistant](https://www.jetbrains.com/ai-ides/), [Codex](https://github.com/openai/codex), [ZCode](https://zcode.z.ai/cn) and [DeepSeek Harness](https://www.deepseek.com/harness/) call the plugin's SQL capabilities directly: render executable SQL, inspect table structures, fetch execution plans. You keep writing code in the IDE as usual while the agent works alongside — neither side interrupts the other.

![SQL Visualizer MCP Server: external agents connect over MCP to the IDE built-in MCP Server and call the eleven read-only tools the plugin registers — grouped by agent workflow into Get SQL (5), Inspect the database (2) and Pre-execution checks (4)](/demo/mcp-overview.svg)

## Quick Start

1. Make sure you run IDEA 2025.2 or later — the MCP Server is built into the platform, nothing extra to install
2. Add the IDE's MCP Server connection in your MCP-capable agent (e.g. `use_idea_mcp` in Claude Code); the eleven `sqlv_*` tools show up in its tool list
3. Call them. Feed a mapper XML fragment to `sqlv_render_sql` and you get real executable SQL back — parameters filled in, ready to run

No project code changes, no extra plugin configuration. To control which tools the agent can see, see "Settings and Gating" below.

## The Eleven Tools

Grouped the way an agent works: get the SQL first, then understand the database, then check before execution.

### Get the SQL

| Tool | Input | Output |
|------|-------|--------|
| `sqlv_render_sql` | `filePath` + `line` (project-relative, or absolute inside the project), or paste a mapper XML fragment as `xmlSnippet`; `paramsJson` when an external template renderer is configured | Real executable SQL — parameters filled in, with notes wherever rendering degraded |
| `sqlv_render_logs` | `logText`, the raw console log (optional custom `sqlPrefix` / `paramPrefix` etc.) | Executable SQL restored from MyBatis / Hibernate / JdbcTemplate logs |
| `sqlv_crud_sql` | `filePath` or `className` of a MyBatis-Plus entity | INSERT / UPDATE / SELECT / DELETE set |
| `sqlv_reverse_sql` | `sql`, one SQL statement | MyBatis-Plus Java code generated in reverse |
| `sqlv_history_search` | Four-way filters — keyword / regex / time range / source file (today only by default; `allDates=true` searches everything) | Match summaries and hit counts from the persisted SQL history (timestamp, SQL preview, source location, duration, mapper statement id), newest first, capped — never a full dump |

### Understand the Database

| Tool | Input | Output |
|------|-------|--------|
| `sqlv_schema_context` | `tables`, a list of table names (optional `dataSource`, `maxTables` — default 8, cap 20) | Compact context of the data source's real columns, types and comments |
| `sqlv_explain` | `selectSql`, a single SELECT (optional `dataSource`; omit `dialect` to auto-detect from the data source URL) | EXPLAIN plan text dispatched by dialect, with driver notices and index hints |

### Check Before Execution

| Tool | Input | Output |
|------|-------|--------|
| `sqlv_check_sql` | `sql`, one SQL statement | Static write-risk and type check results |
| `sqlv_mapper_check` | mapper XML as `xmlSnippet` or `filePath`, optional `simulate` | Mapper contract check; simulate mode analyzes rendered output for write risks and performance — evidence no static verifier can produce |
| `sqlv_rollback_plan` | `sql`, one INSERT / UPDATE / DELETE (optional `primaryKeyColumns`) | A rollback plan — produced only, never executed |
| `sqlv_perf_advice` | `sql`, one SQL statement | Advice from 21 built-in rules, capped at 30 entries and trimmed by severity when over |

## Verifiers Give Confidence, MCP Gives Evidence

The plugin's checks and hints produce confidence scores — "might be risky", "worth a look". The MCP tools take a different route: they hand the agent the actual executable SQL produced by the rendering chain. The agent doesn't have to guess; it edits code with evidence in hand.

For example, `sqlv_mapper_check` goes beyond static contract checking and can also analyze rendered output for write risks and performance — empirical evidence no static verifier can produce.

### Output tiers (saving AI context)

`sqlv_render_logs` and `sqlv_history_search` accept an optional `detail` parameter. Omitting it keeps the previous behaviour exactly — every statement comes with its full restored SQL, so the historical contract is untouched. Passing `detail=false` yields the summary tier: one header line plus a 160-character SQL preview, handy when the context budget is tight and you only need to see what is there first. The unchanged default means calls in existing sessions need no edits at all.

## A Typical Workflow

<GifPlayer src="/demo/mcp-agent.gif" alt="The ACP agent in AI Assistant calling the plugin MCP tool sqlv_check_sql over the built-in MCP server: an mcp: idea/sqlv_check_sql call card appears, followed by a conclusion drawn from the returned statement type, dangerous flag and findings" />
Take "have the agent diagnose a slow SQL" as an example — the agent chains these tools as needed:

1. `sqlv_render_sql` fetches the real executable SQL by file and line (parameters filled in, not the `?` placeholders in source)
2. `sqlv_explain` gets the plan for that SELECT — if the tail hits full-table scans, filesort and similar patterns, `index hints` are appended
3. `sqlv_perf_advice` runs the 21-rule advisory; `sqlv_schema_context` pulls the table's column comments and structure as supporting evidence
4. After the fix, `sqlv_render_sql` re-renders to verify; before touching a write statement, `sqlv_rollback_plan` prepares a rollback plan

Every step is deterministic output: the SQL is a real rendering-chain product, the plan comes straight from the database, the advice traces back to rules — no "gut feeling" involved.

## Usage Notes

| Tool / Scenario | Behavior |
|-----------------|----------|
| `sqlv_render_sql` | One statement per call; when a location has multiple candidates it takes the first and says so — multi-statement logs belong to `sqlv_render_logs` |
| The three tools that take `filePath` (`sqlv_render_sql` / `sqlv_crud_sql` / `sqlv_mapper_check`) | Path semantics are identical across all three: project-relative paths (relative to the project root, e.g. `src/main/resources/mapper/UserMapper.xml`) and absolute paths inside the project are both accepted; paths outside the project and `..` traversal are rejected |
| `sqlv_schema_context` / `sqlv_explain` | With several data sources configured, pass `dataSource` explicitly — when the intended data source isn't connected and introspected in the Database tool window, same-named tables may resolve from a different one; a successful `sqlv_schema_context` response discloses the data source it hit on the first line (`source: …`), marked `auto-resolved` with a pin hint when `dataSource` was omitted — follow the hint to pin the intended database |
| `sqlv_render_logs` / `sqlv_rollback_plan` / `sqlv_mapper_check` | Statement headers carry the statement name (taken from a leading `-- Name:` log comment), keeping multi-statement output readable at a glance |
| `sqlv_perf_advice` | Overly long entries are truncated — no unbounded output |

## Error codes

Failures come back as structured `[CODE] message` text — no platform exception, no dialog in the IDE — so the agent can decide on its own whether to retry or change course:

| Code | Meaning |
|------|---------|
| `MCP_READ_ONLY` | The statement itself writes — entries that hit the database only accept SELECT; this is the first structural verdict |
| `SQL_BLOCKED` | Statement shape rejected: multiple statements, locking reads (`FOR UPDATE` / `FOR SHARE`), `SELECT … INTO`, or a parse failure (if it can't be judged, it is refused rather than allowed) |
| `INVALID_ARGUMENT` | Missing or malformed arguments (incomplete path, `line` out of range, unknown dialect name, …) |
| `DATASOURCE_NOT_FOUND` | The data-source alias doesn't match, or the project has none yet; the message lists the available names |
| `DATASOURCE_UNREACHABLE` | Connect or execute failed (unreachable, authentication failure, …) |
| `SCHEMA_NOT_AVAILABLE` | No metadata for the table in any data source (source not connected, or introspection unfinished) |
| `DIALECT_UNSUPPORTED` | No EXPLAIN rendering for the current dialect |
| `SOURCE_NOT_FOUND` | No recognisable SQL source at the given location: not a statement line, path outside the project, file missing, or a template format the plugin doesn't support yet |
| `TOOL_DISABLED` | The tool is disabled in Settings; an external session that remembers the tool name and calls it directly gets this code too, and no tool logic runs |
| `PROJECT_NOT_READY` | Project indexing unfinished or the project is closing — retry shortly |

## Requirements

- IDEA 2025.2+: the MCP Server is built into the platform, nothing extra to install
- IDEA 2024.3 ~ 2025.1 do not support this feature set (the platform has no built-in MCP Server); all other plugin features are unaffected
- Environments without the MCP Server plugin see zero impact: the plugin's MCP registration is not loaded at all, and every other feature works as usual

### Version compatibility (read when: you want to know whether the settings-page gating applies on your IDE)

The platform's tool-filter extension point has a different shape on each release line; the plugin probes it and adapts:

| IDEA version (build tested) | Platform filter extension point | MCP server | Settings gating |
|---|---|---|---|
| 2024.3 ~ 2025.1 | No built-in MCP Server | Not supported | — |
| 2025.2 / 2025.3 (253.31033) | None | Works | Not applied |
| 2026.1.x early (261.17801) | None | Works | Not applied |
| 2026.1.x intermediate (261.22158) | Present, returns `StateFlow` | Works | Not applied |
| 2026.1.x (261.24374 / 261.25134) | Present, `getFilters` form | Works | Applied |
| 2026.2 / 2026.3 (262.10968 / 263.7307) | Present, `applyFilters` form | Works | Applied |

On the versions marked "Not applied", the plugin's tools are listed and callable exactly like any other tool; the only difference is that tools you disable on the settings page are not hidden from the agent's tool list — that platform generation simply has no matching extension point, so this is not a plugin fault.

::: warning IDEA 2026.1.x (261) upgrade notice
Plugin versions 2026.10.29 and earlier make the **built-in MCP Server unusable for every client** on IDEA 2026.1.x (261.22158 and later): any client connection returns 500, tools registered by other plugins disappear too, and turning off the plugin's own MCP master switch does not help (uninstalling the plugin is the only workaround). Upgrading to a fixed version restores it — no configuration change needed.
:::

## Settings and Gating

<GifPlayer src="/demo/mcp.gif" alt="Gating on the plugin's MCP Tools settings page: the banner reports 11 registered AI tools; turning the master switch off greys out all eleven; after switching it back on, disabling sqlv_rollback_plan alone flips the banner to '1 tool disabled — disabled tools do not appear in the AI assistant tool list'; the platform Tools > MCP Server > Exposed Tools entry is visible in the same tree" />
Settings → the "MCP Tools" page provides a gating area:

- Master switch: enable or disable the plugin's MCP functionality as a whole
- Per-tool enable / disable for all eleven tools
- "Enable all" / "Disable all" shortcuts

Every change takes effect immediately: the next tool-list refresh or tool call follows the new configuration — no IDE restart needed. Applying changes on this sub-page broadcasts them, so the filter provider attached to the platform extension point is hot-registered or hot-removed on the spot instead of waiting for a restart.

Whether gating actually engaged is answered by a read-only status line in the MCP area of settings: engaged / platform contract not recognised / off / not available / circuit-broken / not probed yet — no need to dig through `idea.log`. Should the platform's filter contract shift again, probing follows a whitelist policy: any unregistered method shape means nothing gets registered at all. And if an unknown method is somehow invoked at runtime, the proxy returns a safe value by return type and immediately detaches itself from the platform extension point — the worst outcome is gating not taking effect, never an unusable MCP service. For an escape hatch you can disable just the filter registration without uninstalling the plugin.

Disabling is not just "disappearing from the list": the shared execution entry re-checks the switches before every call — an external session that remembers a tool's name and calls it directly gets a `TOOL_DISABLED` error, and no tool logic runs.

::: details Relationship with the platform MCP switch (When to read: the agent still sees other tools after you turn off the plugin's switch, or you want to shut down the MCP service entirely)
These switches only control whether the plugin's eleven tools are visible to the agent. They are independent of the "Enable MCP Server" toggle under Tools → MCP Server — the latter is the master switch for the platform's built-in MCP service (127.0.0.1:64342), which also serves tools from other plugins and the platform itself. Turning off the plugin's switch leaves that service running: through the platform's tool-filter extension (`mcpToolFilterProvider`), the plugin removes the `sqlv_*` tools from the agent's tool list — effective at the next listing refresh or new session, visible to connected clients once they refresh.
:::

## Read-Only and Safety

All eleven tools declare themselves to the agent as read-only, idempotent and non-destructive — safe to let the agent call them autonomously. On top of that:

- SELECT whitelist: entry points that hit the database accept SELECT only — structural judgment plus keyword scanning as two independent checks; anything undecidable is rejected rather than allowed through. String literals are stripped before checking so keywords inside literals can't cause false passes
- Zero dialogs: the MCP call chain never pops a dialog in your IDE — non-compliant requests come back to the agent as error messages, and database connections never prompt for passwords
- Audit trail: every tool call writes an `[MCP-AUDIT]` entry to the IDE log (idea.log)

## Plan and Advice Output

Outputs that touch the database carry a few extras:

| Tool | Extra information |
|------|-------------------|
| `sqlv_explain` | Stale driver messages are drained from the connection before executing; PostgreSQL NOTICE / WARNING messages come back alongside the plan in a `notices` section; the plan tail appends `index hints` for common inefficiency patterns (full scans on large tables, filesort / temporary, PG Seq Scan) — advisory only, never modifies or executes |
| Database-backed queries | Queries against non-existent tables (AI-generated hallucinated table names are a frequent case) are negatively cached per data source for 30 seconds, so long sessions don't re-scan the whole database for the same phantom name |

> Suggestions or issues with the MCP tools? [Feedback pool](/en/about/feedback?category=mcp)
