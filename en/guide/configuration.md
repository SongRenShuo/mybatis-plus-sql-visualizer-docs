---
title: "Configuration Reference"
description: "Every plugin setting lives under Settings > Tools > SQL Visualizer; each option's default value and effect explained, no IDE restart needed."
---

<script setup>
import GeoFacts from '../../.vitepress/theme/components/GeoFacts.vue'
</script>

# Configuration

<GeoFacts />

All settings are located at `Settings > Tools > SQL Visualizer`. The search box at the top-left of the Settings dialog finds these entries directly — every plugin setting is registered with the IDE settings search index. The plugin landing page has its own search box on top of that; both index the same data and return the same hits. Some long Chinese labels also register short aliases (searching "模块名" or "启动类名" hits "Show module#main class before the source location"), and the alias index takes effect after an IDE restart.

![SQL Visualizer main settings page (Tools > SQL Visualizer)](/demo/settings.webp)

The bottom of the top-level "SQL Visualizer" settings page carries a **capability matrix** — four lines stating what the plugin does: runtime capture of real parameters and timings, static pre-execution reconstruction without a database, twelve MCP tools for AI agents, and where the compatibility matrix and docs live.

![Capability matrix at the bottom of the settings landing page (runtime capture / preview without a DB / twelve MCP tools / compatibility matrix and docs)](/demo/settings-landing.webp)

No IDE restart needed: re-trigger a preview and the new settings apply.

## SQL Preview

| Setting | Default | Description |
|---------|---------|-------------|
| Database Dialect | Auto-infer | Pagination / upsert clauses render per dialect; defaults to "Auto-infer", can be pinned manually, and leaving it empty at project level follows the global setting. See [Wrapper → SQL Preview · Dialect pagination](/en/features/wrapper-preview#dialect-pagination) |
| Replace `?` Placeholders | On | Off = variables also render as `?` |
| Formatted Output | On | Multi-line indent (Off = single line) |
| Vertical Layout Column Tags | On | In vertical layout, each INSERT value line end shows a pairing `-- column` annotation (the vertical-layout button tooltip likewise notes that this can be turned off here) |
| Literal Parameter Recovery | On | When log SQL has no `?` placeholders, string literals are identified as editable parameters; numeric constants are recognized only in comparison / IN / BETWEEN / VALUES contexts — `LIMIT` and projection-column constants are never mistaken for pagination parameters |
| Auto-Fold Long Field Lists in SQL Preview | Off | When enabled, preview editors collapse long field lists (SELECT / INSERT column lists, VALUES groups, UPDATE SET) into a "… N columns" placeholder — click the fold marker to expand; applies consistently across the main preview, single-click preview, history preview, Log → SQL results and the native console |
| Auto-Fold Field Threshold | 10 | A field list folds only when it has at least this many elements and spans multiple lines; editable only while auto-fold is enabled |
| Logic Delete Injection | On | `@TableLogic` auto appends `AND deleted = value` |
| Logic Delete Value | 0 | Value for the logic delete condition |
| Embedded column naming | Auto | Whether to prefix flattened `@Embeddable` fields with their component path (e.g. `qty_base_qty` rather than `base_qty`); "Auto" recognises the project's `ImplicitNamingStrategy` and falls back to no prefix when it cannot tell |
| Tenant Injection | Off | Entity queries / updates / deletes auto append `AND tenant_id = ?` (preview simulation, aligned with MP's tenant interceptor semantics) |
| Tenant Column Name | `tenant_id` | Column name used for tenant injection, adjustable per business (e.g. `org_id` / `shop_id`) |
| Tenant Column Default | 1 | Literal default appended to UPDATE SET / INSERT tenant columns |
| Append Tenant Column on INSERT | On | Sub-switch: the INSERT column list gets the tenant column appended (aligned with MP `TenantLineInnerInterceptor` INSERT semantics); INSERT only — requires Tenant Injection to be on, UPDATE / DELETE unaffected |
| Simulate Pagination Interceptor (COUNT preview) | On | For mapper methods / XML / annotation statements taking a `Page` / `IPage` argument, the preview **appends the pagination clause** and **emits a COUNT wrapper alongside** (`SELECT COUNT(*) FROM (...) TOTAL`), matching MyBatis-Plus `PaginationInnerInterceptor` runtime behaviour (skipped when `searchCount=false`). See [Wrapper → SQL Preview · pagination simulation](/en/features/wrapper-preview#dialect-pagination) |
| Append paginated COUNT preview | On | Sub-switch of the simulation: when off, only `LIMIT` is appended and no COUNT statement is produced; has no effect while the master switch is off (parent wins) |
| Enable JdbcTemplate string-SQL preview | On | Shows a preview icon for string SQL arguments of `queryForList` / `update` and friends, triggerable with `Alt+Shift+Q`; named parameters (`NamedParameterJdbcTemplate` `:name` placeholders) are filled in |
| In-house framework datasource language | Auto | Source language for the `<datasource>` of in-house `<pages>` page XML: Auto (judged by entityClass relevance) / SQL-only / HQL-only — pin with the latter two when Auto misjudges. See [XML / HQL Dynamic SQL Preview](/en/features/xml-preview) |
| Show DataPermissionInterceptor runtime-difference hint | Off | When on, the warning area of SELECT / UPDATE / DELETE previews notes that the interceptor appends conditions dynamically at runtime |
| Data-permission mock condition | empty | A hand-written WHERE fragment (e.g. `dept_id IN (1,2,3)`) appended to the end of SELECT / UPDATE / DELETE, for previewing the statement as data permissions would shape it |
| Structured EXPLAIN rendering inside the preview panel | Off (experimental) | By default the plan goes to the native database console; when on, MySQL-family (tabular rows) and PostgreSQL-family (FORMAT JSON tree) plans render structurally inside the preview panel with index suggestions, while other dialects and any failure path fall back to the native console (both channels coexist). To look once without changing settings, use "View Plan Tree" in the preview panel's "More" menu — see [Wrapper → SQL Preview · Real EXPLAIN Plan](/en/features/wrapper-preview.md#real-explain-plan) |
| Keep raw EXPLAIN plans across sessions | Off | Off means plans are only comparable within the current session. When on, snapshots are saved by "project + data source UUID + dialect + format + SQL fingerprint" for later comparison, up to 5 per history entry and 256 KiB each. **Off by default**: raw plans are not redacted and predicates may contain business values or credentials; clearing preview history deletes retained plans too. See [Wrapper → SQL Preview · Cross-Run Comparison and Plan History](/en/features/wrapper-preview#cross-run-comparison-and-plan-history-experimental) |
| Execution Timeout | 30 s | Timeout guard for the execute / EXPLAIN chain (0 = unlimited): a hung query no longer sits in loading forever — the statement is cancelled first, then an error is reported; multi-statement scripts get a budget scaled by statement count (capped at 8x) |
| Calibrate Column Names from the Data Source | On | When an entity field name differs from the real column name in the database, column names in the preview SQL are corrected against the data source's real column set; global and project-level switches each available. See [Wrapper → SQL Preview · Parameter Fill-in](/en/features/wrapper-preview#parameter-fill-in) |
| Empty-Parameter Fill Strategy | Placeholder `?` | How a parameter input row with signature info is filled when left empty — Placeholder `?` (default) / NULL literal / empty string, three options. See [XML / HQL Dynamic SQL Preview · Parameter Panel](/en/features/xml-preview#parameter-panel) |

::: details Full rules of dialect auto-inference (When to read: you need to pin a dialect or debug a dialect mismatch)
Inference only considers SQL data sources — non-SQL sources such as Redis are never taken as candidates dragging the consensus down. Configuration evidence is scoped per source module (multi-module projects each pointing at their own database no longer degrade into "no consensus"), test-resource directories are excluded from scanning (a main PostgreSQL plus a test H2 no longer cancel each other out), and the active profile wins (`spring.profiles.active` / `include`, with `${ENV:default}` resolving to its default); only when a module yields no conclusion does it fall back to project level. Double-click previews of log and history entries carry the dialect of that execution instead of always rendering as MySQL. The fallback no longer hard-codes MySQL: with no IDE data source available it takes the unique consensus of "JDBC URL in configuration → driver coordinates → SQL dialect features", then falls back one more step to project / global settings, with the status line showing the current inference result and its source. "Auto-infer" is the first entry of the dialect dropdown. Upgrade semantics: users who never touched the dialect setting enter inference mode automatically (the old default was MySQL), and manual values are preserved as-is. Reserved words of every dialect are calibrated against official docs / engine tests, and H2 upsert renders as the native `MERGE INTO ... KEY` form.

When inference hits a dead end it says so proactively: opening a file that contains SQL (Wrapper chains, annotation SQL, mapper XML, JPA `@Query`, JdbcTemplate, iBatis `sqlMap` and the like all count) runs one background inference pass, and only a true dead end — no data source, project configuration, dependency coordinates, nor syntactic features to go on — pops a single hint stating that previews render with the MySQL fallback and will differ on Oracle / PostgreSQL / SQL Server, with two actions: "Open dialect settings" jumps straight into the plugin settings and highlights the dialect row, and "Don't remind for this project" silences it permanently. At most one hint per machine; ambiguous or conflicting dialects never trigger it (the preview panel already handles those), and the "Show One-Time Hint When SQL Dialect Can't Be Determined" toggle in "UI & Actions" turns the hint off.
:::

::: details Basis for choosing a fill strategy (When to read: execution errors or a suspected unfilled parameter)
The default keeps `?` as a to-be-filled hint, avoiding NULL silently filtering rows (e.g. `amount >= NULL` never matches, and it is easy to miss that a parameter went unfilled); switch to the NULL / empty-string option when you need directly executable SQL. Users who had persisted NULL / empty string keep their choice.
:::

## Table Name Mapping

| Setting | Default | Description |
|---------|---------|-------------|
| Table Prefix / Suffix | Empty | Auto add prefix / suffix to inferred table names |
| Remove Table Prefix / Suffix | Empty | Strip prefix / suffix from inferred table names |
| Ignored Field Names | Empty | Fields excluded from SELECT expansion and completion |
| Table Name Strategy | SNAKE | SNAKE = camelCase to snake_case / CAMEL = preserve camelCase |

## Code Generation (SQL → Java)

| Setting | Default | Description |
|---------|---------|-------------|
| Default Wrapper Form | Auto | AUTO / QUERY / LAMBDA / WRAPPERS / MPJ |
| Allow Manual Entity Selection on Auto-Infer Failure | On | Off = pure auto-inference |
| Background scan of dependency libraries to reverse-look-up entities | On | When looking up an entity by table name, an entity inside a dependency JAR whose class name does not follow the table-name convention (e.g. `LegacyBooking` ↔ `t_booking`) can only be recognised through `@TableName`. When on, the scan runs once per project structure version in the background and is cached; when off it is not scheduled, and you can trigger it explicitly with "Find in dependency libraries" in the entity selection dialog |

## SQL Log

![Settings page, Source Location Capture group: enhanced capture switch, enhanced-capture redaction, display & export masking, call-stack snapshot frame count (12–64), attached status line and the two frame filter lists](/demo/settings-enhanced-capture.webp)

![Settings page groups for List Display / CRUD color marking / slow-query threshold: SQL display mode, per-statement color markers with reset, slow-query threshold, list cache and dedup window](/demo/settings-log-list.webp)

![Settings page "ORM Frameworks" group: enable Hibernate/JPA log capture (with SQL and parameter prefixes), enable Spring JdbcTemplate log capture, enable ShardingSphere log capture; the "Auto Save" group sits below](/demo/settings-orm-capture.webp)

| Setting | Default | Description |
|---------|---------|-------------|
| SQL / Param Prefix | `Preparing:` / `Parameters:` | Console log recognition prefix |
| Auto-start Listening on Project Launch | Off | Starts capture automatically when the project opens or runs (same as clicking "Capture"); enabling the setting itself does not start listening immediately — it triggers on the project run. A manual stop suppresses auto-start for the session, the next project run resumes it |
| Auto-Open Window on SQL Found | On | Auto-expands the log tool window when SQL is captured (60s debounce, never steals focus); a manual close suppresses auto-open for the session, restored by re-enabling the setting, restarting the IDE, or (with auto-start listening on) running the project again. A sub-switch, "Yield to the panel in use when auto-opening" (on by default, disabled while the parent switch is off), stops it expanding while another tool window occupies the same stripe — API debugging, the HTTP Client or the Database panel is not shoved aside, and SQL is still captured |
| Stop Capture on Tool Window Close | Off | Automatically stops capture when the log tool window is closed |
| Auto-Inject Source-Capture Interceptor | Off | Trigger-style switch: checking it immediately generates the `SqlSourceInterceptor` and config class in your project once (skipped if already present); after restarting your app, live logs carry the source location. See [SQL Log Tool Window · Jump to Source](/en/features/sql-log#jump-to-source) |
| Enhanced Capture | On | Bytecode-instrumentation capture channel, on by default and enabling it is the consent (no injection dialog): the very first run captures fully with the agent attached — no SQL logging setup needed on the application side, and real parameters, millisecond-accurate durations, affected rows and true source locations come out of the box; application processes already running are picked up by the rescan when listening starts; turning the switch off falls back to console capture; stopping listening also stops in-app collection |
| Enhanced Capture Desensitization | Off | Masks parameter values that look sensitive (real values collected by default) |
| Display and Export Masking | Off | Masks sensitive literals at the display layer: password-like column names and ID-card / mobile-number-shaped values become `***` in SQL log summaries, the click-preview overlay, and history / log export (CSV/TSV/TXT/SQL). Display text only — entry data, parameter presets and history files keep their original values, and turning it off restores the display. See [SQL Log Tool Window · Display Masking](/en/features/sql-log#display-masking) |
| Call-Stack Snapshot Frames | 24 | Total frames kept in the preview's call stack (range 12–64); sampled at both ends — JDBC / engine-side frames at the top, 8 business-side frames always kept at the bottom, joined by an omission marker. Changes are hot-pushed to the agent on save, no application restart. See [SQL Log Tool Window · Jump from the Call Stack](/en/features/sql-log#jump-from-the-call-stack) |
| Source-Capture Frame Skip Prefixes | Empty | Framework frame prefixes skipped when tracing enhanced-capture jumps up the call stack (one per line); live list and history panel share the same resolver |
| JAR Business-Frame Prefixes | Empty | Package prefixes of in-house business tool libraries that run as dependency JARs (one per line): once registered, source jumps land on the SQL line inside the tool class instead of the upper caller line; use together with "Source-Capture Frame Skip Prefixes" |
| Timestamp Display | On | Whether the time column appears in the entry list |
| Timestamp Source | Log time | "Log time" shows the original time parsed from the log line (common formats recognized automatically, falling back to capture time when absent); "Capture time" shows when the plugin captured the log. The timestamp format setting applies to both sources alike |
| Show class#method in source position | Off | Appends a method segment after each entry's source position (e.g. `[UserMapper#selectById]`): the console bridge takes the captured mapper statement id, enhanced capture takes the business method from the call stack; entries without method info stay unchanged; distinct from "Show module#main class before the source location" (before the source position). See [SQL Log](/en/features/sql-log) |
| SQL display mode | Keyword Wrap | Three modes — Single Line / Keyword Wrap / Formatted — applying to both the SQL Log and SQL History lists; right-click "Copy SQL (by Display Mode)" reshapes the copied text according to the current mode (no masking and no 160-character Single Line summary), while the old "Copy SQL" and Ctrl+C always copy plain SQL. See [SQL Log · Copy SQL (by Display Mode)](/en/features/sql-log#copy-sql-by-display-mode) |
| Dedup Window | 60000 ms | Same SQL (whitespace-insensitive) doesn't reappear within the window; toggling "Remove duplicate SQL" trims existing duplicates immediately |
| Duration Prefix | `Time:` | Custom prefix for parsing execution time from logs (compatible with p6spy / MyBatis-Plus timing output) |
| Slow Query Threshold | 1000 ms | Durations at or above this are flagged as slow queries in red |
| Auto-Save SQL History | Off | Captured entries are saved in full to the history file (not limited by the list's max-entry count) for the "History" tab |
| History Directory / File Name | Empty (default path) / `sql-history-$yyyy-MM-dd$.sql` | History save location and naming template, with date placeholders supported |
| History File Retention Limit | 30 | When the save directory holds more history files than this, the oldest are cleaned up automatically to keep the disk from growing without bound; 0 = keep everything |
| Remove Lines Containing | Empty | Filter log lines containing specified keywords |
| Show full data-source badge context | Off | Off (default) shows only the database type in the target badge (e.g. `[MySQL]`); on shows the full connection fact (`[MySQL · database@host:port]`). Applies to log and history entries immediately; persistence and search are unaffected, and entries without connection facts render unchanged |
| CRUD Color Markers | Left color bar | Log / history lists colored by statement type (default blue / green / orange / red); three styles (left color bar / full-row tint / off), four customizable colors with one-click restore to defaults; the "Type Filter" popup checkboxes carry color swatch legends. The two DDL tiers (CREATE/ALTER/RENAME and DROP/TRUNCATE) reuse the insert / delete colors with a dashed bar to tell them apart, and can be filtered separately |

::: details Scope of source-interceptor injection and project-type boundaries (When to read: injecting in a multi-module project or hitting an "unrecognized project type" dialog)
"Auto-Inject Source-Capture Interceptor": multi-module projects first show a dialog to pick the injection scope (all selected by default); when the project type can't be recognized (not a Spring Boot + MyBatis-Plus project), the dialog instead guides you to enable enhanced capture in one click (the enhanced channel does not depend on project type).
:::

::: details Format validation and activation of the two prefix fields (When to read: a format error appears after registering, or you want to confirm it took effect)
The "Source-Capture Frame Skip Prefixes" and "JAR Business-Frame Prefixes" fields are validated as you type (letters, digits, underscore, $ and dots only, a trailing dot recommended); invalid formats, duplicates within one field, or the same prefix registered in both fields are flagged below the inputs with a one-click fix (cross-field conflicts keep the skip side); changes take effect via hot push after save (no application restart needed).
:::

### Data Directory

History SQL and execution temp files live under `.idea/sql-visualizer/` in your project (history files in its `sql-history/` subdirectory). Since v2026.9.2 this directory is renamed from `mybatis-plus-sql-visualizer`; old directories are no longer read — history starts fresh in the new location after upgrading.

Below the "Auto-save" group there are three independent cleanup entries:

| Entry | Scope |
|---|---|
| Open capture history directory | Only opens the capture history directory in your file manager; **deletes nothing** |
| Clear preview SQL history… | Clears preview history (including favourites, tags and per-entry parameter snapshots); parameter history and named presets are untouched |
| Clear parameter history / presets… | Clears parameter history and named presets; stale caches and late write-backs in already-open panels are invalidated too |

The three are independent: clearing preview history does not delete parameter snapshots, and clearing parameter history does not touch history files.

## UI & Operations

| Setting | Default | Description |
|---------|---------|-------------|
| Show Preview SQL Icon in Gutter | On | Wrapper anchor line gutter icon entry |
| Detect SQL Embedded in Generic XML (leaf tag text/CDATA) | On | In-house framework XML (root element name not fixed, SQL inside custom tags as CDATA/text) also shows the preview icon: a leaf tag whose text starts with SELECT / INSERT / UPDATE / DELETE etc. is claimed, with no reliance on root element names |
| Show Whitespace in Plugin-Built Editors | Off | Show space, tab and line-end markers in the editors the plugin builds (SQL preview, Log → SQL, click preview, rollback SQL, SQL input, parameter import, SQL → Java, etc.), handy for spotting stray blanks in dynamically assembled SQL; display-only — the SQL text is untouched, and when off (the default) the IDE-wide "show whitespace" preference applies |
| Render JOIN Diagram with IDE-Native Graph Framework | On | JOIN diagrams use IDEA's native Diagrams engine (zoom / auto layout / fold / export); falls back to the built-in renderer when the Diagrams plugin is absent or rendering fails |
| Show One-Time Hint on First SQL Capture | On | The onboarding pointer to the SQL log tool window appears **at most once per machine**; it is skipped when the log window is already open, when this capture just auto-expanded it, or when the toggle is off |
| Also show preview icons at call sites (one level up) | Off | When on, the caller one level up gets an SQL preview icon too: iBatis call lines (such as `entity.qryXxx(...)`), call lines that forward HQL to a helper, and MyBatis lines where a Service calls a Mapper interface method; the output matches the definition site. Off by default: the lookup costs one extra method resolution, and when a method contains several statements clicking lets you choose. See [Preview and navigation icons at call sites](/en/features/xml-preview.md#preview-and-navigation-icons-at-call-sites-one-level-up) and [iBatis 2.x SQL Preview & Navigation](/en/features/ibatis-preview.md) |
| Also show navigation icons at call sites (one level up) | Off | When on, a Service line calling a Mapper interface method gains the navigation arrow too; clicking it lands on the matching XML statement with the caret on the statement `id`. Off by default for the same extra method resolution. Call sites do not take part in the peer-plugin yield (peers draw nothing on call lines, so there is no conflict). See [Preview and navigation icons at call sites](/en/features/xml-preview.md#preview-and-navigation-icons-at-call-sites-one-level-up) |
| Show One-Time Hint When SQL Dialect Can't Be Determined | On | Opening a file containing SQL runs one background dialect inference; only a true dead end (no data source, project configuration, dependency coordinates, nor syntactic features to go on) pops a hint — stating that previews render with the MySQL fallback and will differ on Oracle / PostgreSQL / SQL Server — with two actions: "Open dialect settings" (opens plugin settings and highlights the dialect row) and "Don't remind for this project" (permanent silence). At most one hint per machine; ambiguous or conflicting dialects never trigger it |
| Show module#main class before the source location | Off | On adds a `[module#MainClass]` fragment before the source file:line of each SQL entry, e.g. `[mybatis-plus-join-demo#JoinDemoApplication] [UserMapper.java:41]`. The module is the one containing the main class; the main class comes from the launched Java application (collected by the IDE at attach time on the enhanced-capture channel; console-bridge entries, old logs and unattached processes are shown as before). Distinct from "Show class#method in source position" (after the source position). See [SQL Log · Launch Identity & Filtering by Launch Class](/en/features/sql-log#launch-identity-filtering-by-launch-class) |
| Execution Console | Prepare on demand (with shortcut) | Opening a preview shows only the SQL; the execution console is built on first execution. Building it writes a dialect-mapped temp file that can briefly put the project into index mode, so by default that cost is deferred. To see the console first, or switch data source before running, click "Show execution console" on the preview panel's status row — it builds the console and runs nothing. The other two options: "Prepare on demand (no shortcut)" drops that link; "Prepare when the preview opens" restores the old behavior. Background: [Wrapper Preview · Execute SQL](/en/features/wrapper-preview.md#execute-sql) |
| UI Language | Simplified Chinese | Plugin UI language (English / Follow System selectable) |
| Shortcuts | `Alt+Shift+Q` / `Alt+Shift+J` | SQL preview / SQL → Java respectively |

**Gutter icons grouped by source**: beyond the table above, the preview icons in the left gutter are split into six independently toggled source groups (mapper XML statements / annotation SQL (@Select family) / JPA·HQL family / JdbcTemplate string SQL / generic embedded XML fallback / Wrapper chains and method-name string SQL) — switch a group off and that kind of code stops showing gutter icons, handy when you only care about one kind of SQL in a project.

![UI and Actions page: the six gutter source-group switches plus the mapper XML syntax-highlighting master switch](/demo/settings-gutter-groups.webp)

**Call-site icons**: the two "Also show … icons at call sites (one level up)" toggles in the table above are off by default and control the caller one level up — the Service line calling a Mapper interface method, iBatis DAO call lines, and HQL call lines that forward to a helper. When on, a call line carries both icons (preview left, navigation right). Call sites do not take part in the peer-plugin yield. See [XML Preview · Preview and navigation icons at call sites](/en/features/xml-preview.md#preview-and-navigation-icons-at-call-sites-one-level-up).

![Settings → UI and Actions: the two call-site toggles, both off by default, outlined in red](/demo/settings-callsite-icons.webp)

**mapper XML syntax highlighting**: the plugin injects its own syntax colouring into mapper XML — statement keywords, `#{}` / `${}` parameter placeholders and inline SQL text are coloured separately (the "mapper XML syntax highlighting (keywords + parameter placeholders)" checkbox in the screenshot above is its master switch). Turn it off and mapper XML falls back to the IDE's native XML colouring.

<figure>
  <video :src="'/demo/xml-syntax-highlight.mp4'" :poster="'/demo/xml-syntax-highlight-poster.webp'" aria-label="Injected colouring in OrderMapper.xml: select tags and SQL keywords coloured, ${orderBy} placeholder highlighted separately" autoplay muted loop playsinline preload="metadata"></video>
  <figcaption class="visually-hidden">Injected colouring in OrderMapper.xml: select tags and SQL keywords coloured, ${orderBy} placeholder highlighted separately</figcaption>
</figure>

**Mapper two-way navigation icons and peer yielding**: the gutter icons that jump between mapper XML statement lines and Mapper interface method lines (see [XML Preview · Mapper Two-Way Navigation](/en/features/xml-preview#mapper-two-way-navigation)) obey the master switch and the "mapper XML statements" group switch above. There is also a dedicated setting, "**Yield XML and Mapper navigation icons when a peer MyBatis navigation plugin is present**" (on by default, in the same block as the gutter group switches): when a peer MyBatis navigation plugin (currently MyBatisCodeHelperPro, MyBatisX and MyBatisPlus) is detected as enabled, the navigation icons hide so they don't stack with the peer's own arrow on one line. Yielding covers both XML statement lines and Mapper interface method lines, and toggling it recomputes open files immediately; turn it off to keep this plugin's icons even when the peer is present.

## MCP Tools

![Settings page, MCP subpage: the master switch, MCP output masking, and a per-tool enable checkbox for each of the twelve tools](/demo/settings-mcp.webp)

The plugin exposes 12 tools to AI agents (Claude Code / Cursor / AI Assistant, etc.) through the platform's MCP Server: 11 functionally read-only tools plus 1 stub (`sqlv_index_stats` is an OpenIDEA-edition-only index channel that always returns `unsupported` in the IntelliJ edition and produces no statistics). The "MCP Tools" subpage in settings provides gating for all 12:

For the tool surface and version requirements, see [MCP Server Tools](/en/features/mcp).

- Master switch: enable/disable the plugin's MCP functionality as a whole
- Per-tool enable/disable for all twelve tools (`sqlv_render_sql`, `sqlv_render_logs`, `sqlv_crud_sql`, `sqlv_reverse_sql`, `sqlv_history_search`, `sqlv_schema_context`, `sqlv_explain`, `sqlv_check_sql`, `sqlv_mapper_check`, `sqlv_rollback_plan`, `sqlv_perf_advice`, and the always-`unsupported` `sqlv_index_stats`), plus "Enable All / Disable All" quick buttons
- Changes take effect immediately — no IDE restart needed; disabled tools are not just removed from the list — the execution entry re-checks the switches before every call, so an external session calling a disabled tool by name gets a `tool_disabled` error (the old uppercase code is kept in `aliases`)
- These switches gate the plugin's own tools only; the IDE-wide "Enable MCP Server" toggle under Tools → MCP Server is the platform master switch (other plugins and platform tools share the same service), and the two are independent — with the plugin's switch off, the platform service keeps running, while the plugin removes the `sqlv_*` tools from the agent's tool list dynamically through the platform's tool-filter extension, no restart needed

## Project-Level Settings

`Settings > Tools > SQL Visualizer (Current Project)` offers 10 overrides below the master switch: database dialect, parameter substitution, SQL formatting, logic-delete injection, logic-delete value, table prefix / suffix, table-name inference strategy, ignored fields, and calibrate columns against the data source (4 of them are checkboxes). Enhanced capture is a global setting and is not part of the project-level overrides.

![SQL Visualizer project-level settings page (Tools > SQL Visualizer (Current Project)): with the master switch off, every row below grays out and shows the effective global values](/demo/settings-project.webp)

- When the "Use project settings" master switch is off, all 10 override rows gray out and show the effective global values — what you see is what runs; a "Reset to follow global" button clears this project's overrides in one click
- With the dialect on "Auto-infer", the project level takes precedence over the global decision
- Page-local search and the IDE settings search share one source: a setting is findable in both, covering global and project-page entries
- Import / export covers global settings only; project-level settings are not included

## Update & Diagnostics

The "About" subpage of settings is arranged as three grouped cards — **"Version & updates"** (which version is installed and whether a newer one exists), **"Local packages"** (intranet / offline: install a package from a folder) and **"Diagnostics & maintenance"** (useful when reporting an issue) — with "Early access: enable Gitee update channel" and the feedback entry on a bottom row; status lines are colour-coded with thin borders to distinguish states.

| Card | Setting | Default | Description |
|------|---------|---------|-------------|
| Version & updates | Update source | - | Shows the update source the platform has registered for the plugin: JetBrains Marketplace / custom repository / not registered. When not registered, "Fix source" writes the entry in one click; when pinned to a custom repository, "Use Marketplace updates" hands it back to the platform — a custom source excludes Marketplace stable releases, while beta builds keep working |
| Version & updates | Ignore This Version | - | Notification action to skip startup reminders for the current version (persisted across restarts); manual checks in settings are unaffected |
| Version & updates | Check Update / Download & Install | - | Manual check, download & install; "Check for Updates" also asks Marketplace for stable releases on top of the beta manifest and offers whichever is newer. **Routed by source**: the notification's "Install Now" and the settings install button for a Marketplace manifest hand off to the IDE's built-in plugin installer (T1 triggers the platform update directly; on failure or when the platform already has a pending update, it falls back to opening the IDE Plugins page); the Gitee direct-install channel is unchanged. When the hot-update pre-check finds the plugin cannot be loaded without a restart, it falls back to restart-to-apply — no "never restart" promise; a failed check distinguishes "network unreachable / update channel 404 / already up to date", with Marketplace and Gitee Releases fallback links in the 404 case |
| Local packages | Local install-package directory | empty | Points to a folder holding plugin zip packages; the plugin detects the highest usable version and can install it — restart-free when the platform supports it and the pre-check passes, otherwise falling back to restart-to-apply. See [Offline & Intranet · Local install-package directory](/en/guide/offline#local-install-package-directory) |
| Diagnostics & maintenance | Plugin Cache | - | Show cache size and entry count (entity lookup / resolution / Wrapper preview, all scopes), one-click clear |
| Diagnostics & maintenance | Report a Problem / Feedback Pool | - | Manual feedback entry, opening a report dialog straight to the [feedback pool](/en/about/feedback); type / category / description required; IDE and plugin versions are attached automatically |
| Diagnostics & maintenance | Internal Build Number | - | Unique per build, one-click copy for bug reports |
| Diagnostics & maintenance | Settings Import / Export | - | Import / export settings as JSON; covers global settings only (project-level settings are not included), with the result shown inline next to the buttons |
| Bottom row | Early access: enable Gitee update channel | Off | When enabled, silently checks the Gitee update channel (beta & early stable releases) on IDE launch and notifies only when an update is available; when off, stable updates come from JetBrains Marketplace |

The update notification drops the easily misread beta-channel paragraph and keeps a single "Install Now" install button (routed by source), while "Ignore This Version", "Later" and "View Gitee Releases" stay as before; the silent-upgrade hint banner inside the "Version & updates" card on the settings page remains. The Marketplace compatibility badge is an install-state fact and not an installation criterion.

::: details Dual-source check budget and hot-update pre-check (When to read: checks take a while, or you wonder why a restart is sometimes still required)
"Check for Updates" probes two sources with the Gitee manifest first: if the manifest already carries a version newer than the installed one, it short-circuits and skips the Marketplace probe; only when the manifest is up to date or unavailable does it probe Marketplace and take the higher version. The Marketplace probe fetches a small page first (`size=5`, falling back to `size=20` only when no compatible release is on the first page), with a 4s total budget. Installation first runs the platform's `validateCanLoadWithoutRestart` / `checkCanLoadWithoutRestart` pre-check: when loadable it hot-swaps into the running IDE, otherwise it falls back to restart-to-apply.
:::

::: details Same-id copies found during install (When to read: updates keep falling back to "restart required", or an old copy of the plugin refuses to uninstall)
When several directories under the plugins directory carry the same plugin id, the platform can only unload one of them, so an in-place update always falls back to a restart. The update page lists the copies and offers "Quarantine and retry": the extra copies are moved to a quarantine folder outside the plugins directory (kept, never deleted) and the install is retried once. When the copies were quarantined automatically this time, one restart is needed for the platform to forget the old registration; after that, later updates apply without a restart again.
:::

The "Diagnostics & maintenance" card (`Settings > Tools > SQL Visualizer > About`) gathers the feedback entry, and "Report a Problem…" opens this dialog:

![SQL Visualizer "Report to the feedback pool" dialog: title, type, category and description are required, an exception-stack .txt can be attached, nickname and email are optional, and it supports anonymous submission or handing off to the browser](/demo/feedback-dialog.webp)

::: details Privacy and dedup rules of the feedback dialog (When to read: you care about the upload scope or about duplicate reports)
"Report a Problem / Feedback Pool": by default only the exception class name and a stack-frame summary are prefilled; the full exception message and complete stack, plus the stack attachment, are opt-in checkboxes — uploaded only when checked, and they may contain local paths and class names. The same exception is deduplicated for 24 hours; the Help menu's "SQL Visualizer Feedback / Feedback Pool" entry and the IDE's internal error dialog offer one-click reporting too; reporting several entries selected in the IDE error list merges them into a single post (items beyond the rate-limit threshold are queued and sent staggered automatically); when a submission is rejected the dialog stays open and the status line shows the exact reason returned by the server — fix it and retry directly.
:::

> When a hot update succeeds and the IDE shows an info-level "plugin was not completely unloaded" notice: it is a one-time notice from the IDE's GC watch window over the old classloader — the new plugin instance has fully taken over (extension points / services all rebuilt), the old instance is only transiently memory-resident and clears on the next IDE restart, with no functional impact; if the hot-update pre-check says the plugin cannot be loaded without a restart, follow the platform prompt to restart.
