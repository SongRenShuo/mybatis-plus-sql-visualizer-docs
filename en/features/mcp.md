---
title: "SQL Visualizer MCP Server (SQL Tools for AI Agents)"
description: '12 MCP tools for AI agents from IntelliJ IDEA: render SQL, restore logs, table schema, EXPLAIN plans, rollback plans and perf advice.'
---

<script setup>
import GeoFacts from '../../.vitepress/theme/components/GeoFacts.vue'
</script>

# MCP Server: SQL Tools for AI Agents

<GeoFacts />

The plugin registers 12 MCP tools with IDEA 2025.2+'s built-in MCP Server, so external AI agents can call the plugin's SQL capability directly. You keep writing code in the IDE while the agent works alongside.

![MCP Server overview: external agents call the plugin's SQL tools over MCP](/demo/mcp-overview.svg?v=20261224)

## Quick Start

1. Use IDEA 2025.2+ — the MCP Server is built into the platform
2. Add the IDE's MCP Server connection in your agent (e.g. `use_idea_mcp` in Claude Code); `sqlv_*` then appear in its tool list
3. Call them — feed a mapper XML fragment to `sqlv_render_sql` and get real executable SQL with parameters filled in

No project code or extra config; to control tool visibility, see "Settings and Gating".

## The 12 Tools

Grouped by agent workflow: Get SQL 5 / inspect DB 2 / pre-exec checks 5.

| Tool | Input | Output |
|------|-------|--------|
| `sqlv_render_sql` | `filePath` + `line`, or `xmlSnippet`; `paramsJson` with an external template renderer | Executable SQL with parameters filled in, notes where rendering degraded |
| `sqlv_render_logs` | `logText`, the raw console log (optional `sqlPrefix` / `paramPrefix`) | SQL restored from MyBatis / Hibernate / JdbcTemplate logs |
| `sqlv_crud_sql` | `filePath` or `className` (entity class) | INSERT / UPDATE / SELECT / DELETE set |
| `sqlv_reverse_sql` | `sql` | MyBatis-Plus Java code, reverse-generated |
| `sqlv_history_search` | Keyword / regex / time range / source file (today by default, `allDates=true` for all) | Match summaries from persisted SQL (timestamp, preview, source location, duration, mapper statement id), newest first, capped |
| `sqlv_schema_context` | `tables` list (optional `dataSource`, `maxTables` — default 8, cap 20) | Compact context of columns, types and comments |
| `sqlv_explain` | `selectSql`, one SELECT (optional `dataSource`; omit `dialect` to auto-detect from the URL) | EXPLAIN text dispatched by dialect, with notices and index hints |
| `sqlv_check_sql` | `sql` | Static write-risk and type checks |
| `sqlv_mapper_check` | mapper XML (`xmlSnippet` or `filePath`), optional `simulate` | Contract check; simulate also analyzes rendered output for write risks and performance — evidence no static verifier gives |
| `sqlv_rollback_plan` | `sql`, one INSERT / UPDATE / DELETE (optional `primaryKeyColumns`) | A rollback plan — produced only, never executed |
| `sqlv_perf_advice` | `sql` | Advice from 21 built-in rules, max 30 entries, trimmed by severity when over |
| `sqlv_index_stats` | - | Index statistics (OpenIDEA-only channel; this edition always returns `unsupported`) |

Only `sqlv_index_stats` is a placeholder returning `unsupported`; the rest are genuinely read-only

### Verifiers Give Confidence, MCP Gives Evidence

The plugin's checks produce confidence scores — "might be risky", "worth a look". MCP tools take another route: they hand the agent the actual SQL the rendering chain produced, so it needn't guess. `sqlv_mapper_check` is the example: beyond contract checking it also analyzes rendered output for write risks and performance.

**Output tiers**: `sqlv_render_logs` and `sqlv_history_search` accept an optional `detail` — omitting it keeps prior behaviour (every statement with full SQL); `detail=false` gives the summary tier: one header line + a 160-character SQL preview.

::: details Usage notes (When to read: multiple data sources / paths / output truncation)

| Tool / Scenario | Behavior |
|-----------------|----------|
| `sqlv_render_sql` | One statement per call; multiple candidates take the first (and say so) — multi-statement logs belong to `sqlv_render_logs` |
| The three tools taking `filePath` (`sqlv_render_sql` / `sqlv_crud_sql` / `sqlv_mapper_check`) | Project-relative (e.g. `src/main/resources/mapper/UserMapper.xml`) or in-project absolute paths both work; paths outside the project and `..` traversal are rejected |
| `sqlv_schema_context` / `sqlv_explain` | With several sources, pass `dataSource` explicitly — if the target isn't connected and introspected in the Database window, same-named tables may resolve elsewhere; a successful response discloses the source on line one (`source: …`), marked `auto-resolved` with a pin hint when omitted |
| `sqlv_render_logs` / `sqlv_rollback_plan` / `sqlv_mapper_check` | Statement headers carry the name (from a leading `-- Name:` log comment) |
| `sqlv_perf_advice` | Overly long entries are truncated — no unbounded output |

:::

## Unified JSON Envelope

All 12 tools return a unified JSON envelope: success `ok: true` with `confidence` (`exact` / `partial` / `unresolved`, only ever down) and `data`; failure `ok: false` with `error{code, messageKey, detail, aliases}`. Argument names unchanged, `data.text` preserves the legacy text verbatim.

::: details Envelope examples and coverage self-attestation (When to read: writing client code or checking field meanings)

```json
{"ok":true,"confidence":"exact|partial|unresolved","data":{"…":"…","text":"<legacy text, verbatim>"}}
{"ok":false,"confidence":"unresolved","error":{"code":"…","messageKey":"…","detail":"…","aliases":["…"]}}
```

**Success**: structured fields sit alongside `data.text` in `data`; `confidence` only goes down — unresolved parameters, render warnings or degradation are marked `partial` / `unresolved`.

**Failure**: `messageKey` is the message key, `detail` an agent-readable reason; no platform exception, no dialog, so the agent decides whether to retry or change course.

**Coverage self-attestation**: `checksExecuted` / `checksSkipped` attach only to successful `sqlv_explain` and `sqlv_mapper_check` responses, appended to the text body — the former lists codes actually executed, the latter skipped ones with reasons.

:::

`error.code` takes a lowercase contract code; `aliases` also carries the legacy uppercase code (the uppercase form).

::: details Error codes (When to read: a call returned ok:false)

| Lowercase contract code | Meaning |
|-------------------------|---------|
| `mcp_read_only` | The statement writes — database entries only accept SELECT |
| `sql_blocked` | Shape rejected: multiple statements, locking reads (`FOR UPDATE` / `FOR SHARE`), `SELECT … INTO`, parse failure (unjudgeable is refused) |
| `invalid_argument` | Missing or malformed args (incomplete path, `line` out of range, unknown dialect) |
| `datasource_not_found` | Alias mismatch or no data source; the message lists available names |
| `datasource_unreachable` | Connect or execute failed (unreachable, auth) |
| `schema_not_available` | No table metadata in any source (not connected, or introspection unfinished) |
| `dialect_unsupported` | No EXPLAIN rendering for the current dialect |
| `source_not_found` | No usable SQL source here: not a statement line, path outside the project, missing file, or unsupported template |
| `tool_disabled` | Disabled in Settings; a direct call gets this code too, and no logic runs |
| `project_not_ready` | Indexing unfinished or project closing — retry later |
| `unsupported` | This host doesn't provide it |

:::

## A Typical Workflow

<GifPlayer src="/demo/mcp-agent.gif" alt="The agent calls sqlv_check_sql over MCP; a call card shows the verdict" />

Take "diagnose a slow SQL" — the agent chains these tools as needed, every step deterministic (SQL is a real rendering-chain product, the plan comes from the database, advice traces to rules):

1. `sqlv_render_sql` fetches real executable SQL by file and line (parameters filled in, not the `?` in source)
2. `sqlv_explain` gets the plan — full scans, filesort and similar get `index hints` appended
3. `sqlv_perf_advice` runs the 21-rule advisory; `sqlv_schema_context` pulls column comments and structure as evidence
4. After the fix `sqlv_render_sql` re-renders to verify; before a write statement `sqlv_rollback_plan` prepares a plan

## Requirements

- IDEA 2025.2+: the MCP Server is built into the platform
- IDEA 2024.3 ~ 2025.1 don't support this feature set (no built-in MCP Server); other features are unaffected
- In LightEdit single-file mode the `sqlv_` tools are registered too
- Without the MCP Server plugin there is zero impact: MCP registration isn't loaded at all

## Settings and Gating

<GifPlayer src="/demo/mcp.gif" alt="MCP Tools settings page: master switch greys out all tools; disabling one updates the banner" />

Settings → the "MCP Tools" page: a master switch for MCP as a whole, per-tool enable / disable for all 12, and "Enable all" / "Disable all" shortcuts.

Every change takes effect immediately, no IDE restart: applying broadcasts it, so the filter provider is hot-registered or hot-removed on the spot. Disabling is not just "disappearing from the list" — the shared entry re-checks switches before every call, so a session that remembers a tool name and calls it directly gets `tool_disabled`.

::: details Gating status and probe whitelist (When to read: how to read the status line, or if the platform contract changes again)

**Status line**: one read-only line answers whether gating engaged — engaged / platform contract not recognised / off / not available / circuit-broken / not probed yet, no digging in `idea.log`.

**Probing**: if the contract shifts again, probing follows a whitelist — any unregistered method shape means nothing is registered at all.

**Runtime fallback**: if an unknown method is invoked, the proxy returns a safe value by return type and immediately detaches itself; the worst outcome is gating not applying, never an unusable service.

**Escape hatch**: you can disable just the filter registration without uninstalling the plugin.

:::

::: details Relationship with the platform MCP switch (When to read: the agent still sees other tools after you turn off the plugin switch, or you want to shut MCP down entirely)

**Independent**: these switches only control whether the plugin's 12 tools are visible, independent of "Enable MCP Server" under Tools → MCP Server.

**Platform switch**: the latter is the master switch for the built-in MCP service (`127.0.0.1:64342`), which also serves other plugins and platform tools.

**Turning the plugin off**: leaves that service running — via `mcpToolFilterProvider` the plugin removes `sqlv_*` from the tool list, effective next refresh or new session.

:::

### Version compatibility

The tool-filter extension point differs per release line; the plugin probes and adapts.

::: details Version compatibility matrix (When to read: to confirm whether settings-page gating applies on your IDE)

| IDEA version (build tested) | Platform filter extension point | MCP server | Settings gating |
|---|---|---|---|
| 2024.3 ~ 2025.1 | No built-in MCP Server | Not supported | — |
| 2025.2 / 2025.3 (253.31033) | None | Works | Not applied |
| 2026.1.x early (261.17801) | None | Works | Not applied |
| 2026.1.x intermediate (261.22158) | Present, returns `StateFlow` | Works | Not applied |
| 2026.1.x (261.24374 / 261.25134) | Present, `getFilters` form | Works | Applied |
| 2026.2 / 2026.3 (262.10968 / 263.7307) | Present, `applyFilters` form | Works | Applied |

On "Not applied" versions the plugin's tools are listed and callable like any other; only tools you disable aren't hidden from the agent's list — that platform generation lacks the extension point, so it isn't a plugin fault.

:::

::: warning IDEA 2026.1.x (261) upgrade notice
Plugin versions 2026.10.29 and earlier make the **built-in MCP Server unusable for every client** on IDEA 2026.1.x (261.22158 and later): any client connection returns 500, tools registered by other plugins disappear too, and turning off the plugin's own MCP master switch does not help (uninstalling the plugin is the only workaround). Upgrading to a fixed version restores it — no configuration change needed.
:::

## Read-Only and Safety

All tools declare themselves read-only, idempotent and non-destructive, so the agent can call them autonomously. Three lines of defense:

- **SELECT whitelist**: database entries accept SELECT only — structural judgment plus keyword scanning; anything undecidable is rejected. String literals are stripped first so keywords inside them can't cause false passes
- **Zero dialogs**: the call chain never pops a dialog — non-compliant requests come back as errors, and connections never prompt for passwords
- **Audit trail**: every call writes an `[MCP-AUDIT]` entry to idea.log

Database-backed outputs carry extras:

- `sqlv_explain`: stale driver messages are drained before executing; PostgreSQL NOTICE / WARNING come back in a `notices` section; the plan tail appends `index hints` for common inefficiencies (full scans on large tables, filesort / temporary, PG Seq Scan) — advisory only, nothing executed
- Database-backed queries: queries against non-existent tables (hallucinated names are frequent) are negatively cached per data source for 30 seconds, so long sessions don't re-scan everything

> Suggestions or issues with the MCP tools? [Feedback pool](/en/about/feedback?category=mcp)
