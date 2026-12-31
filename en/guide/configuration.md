---
title: "Configuration Reference"
description: "Every plugin setting lives under Settings > Tools > SQL Visualizer; each option's default value and effect explained, no IDE restart needed."
---

<script setup>
import GeoFacts from '../../.vitepress/theme/components/GeoFacts.vue'
</script>

# Configuration

<GeoFacts />

All settings live under `Settings > Tools > SQL Visualizer` and apply immediately.

![Main settings page](/demo/settings.webp)

::: details Settings search, capability matrix, and when changes apply (When to read: you cannot find an entry, or want to know whether a restart is needed)
**Search**: the Settings dialog's search box finds these entries directly; the plugin landing page has its own page-local search (both index the same data). Some long Chinese labels also register short aliases (searching "模块名" or "启动类名" hits "Show module#main class before the source location"), and the alias index takes effect after an IDE restart.

**Capability matrix**: the bottom of the top-level "SQL Visualizer" settings page carries a **capability matrix** — four lines stating what the plugin does: runtime capture of real parameters and timings, static pre-execution reconstruction without a database, twelve MCP tools for AI agents, and where the compatibility matrix and docs live.

![Landing-page capability matrix](/demo/settings-landing.webp)

**When changes apply**: no IDE restart needed — re-trigger a preview and the new settings apply.
:::

## SQL Preview

| Setting | Default | Description |
|---------|---------|-------------|
| Database Dialect | Auto-infer | Pagination / upsert render per dialect |
| Replace `?` Placeholders | On | Off = variables render as `?` too |
| Formatted Output | On | Multi-line indent (Off = single line) |
| Vertical Layout Column Tags | On | Each vertical value line ends with `-- column` |
| Literal Parameter Recovery | On | Literals editable when there is no `?` |
| Auto-Fold Long Field Lists in SQL Preview | Off | Long field lists collapse to "… N columns" |
| Auto-Fold Field Threshold | 10 | Folds at this count, multi-line only |
| Logic Delete Injection | On | Appends `AND deleted = value` |
| Logic Delete Value | 0 | Value for the logic delete condition |
| Embedded column naming | Auto | Whether flattened columns get a component prefix |
| Tenant Injection | Off | Appends `AND tenant_id = ?` |
| Tenant Column Name | `tenant_id` | Column name used for tenant injection |
| Tenant Column Default | 1 | Literal default for appended tenant columns |
| Append Tenant Column on INSERT | On | INSERT only appends the tenant column |
| Simulate Pagination Interceptor (COUNT preview) | On | Appends pagination and emits a COUNT |
| Append paginated COUNT preview | On | Sub-switch: off = no COUNT statement |
| Enable JdbcTemplate string-SQL preview | On | String SQL gets a preview icon |
| In-house framework datasource language | Auto | Auto / SQL-only / HQL-only |
| Show DataPermissionInterceptor runtime-difference hint | Off | Warning area notes dynamic rewriting |
| Data-permission mock condition | empty | Hand-written WHERE fragment appended |
| Structured EXPLAIN rendering inside the preview panel | Off (experimental) | Renders the plan inside the panel |
| Keep raw EXPLAIN plans across sessions | Off | Off = comparable in this session only |
| Execution Timeout | 30 s | Timeout guard (0 = unlimited) |
| Calibrate Column Names from the Data Source | On | Corrects column names to real ones |
| Empty-Parameter Fill Strategy | Placeholder `?` | `?` / NULL / empty string |

::: details Full semantics of every SQL Preview row (When to read: you want to change a row, or understand why a default is what it is)

**Database Dialect**: defaults to "Auto-infer" and can be pinned manually; leaving it empty at project level follows the global setting. Full inference rules are in "Full rules of dialect auto-inference" below. See [Wrapper → SQL Preview · Dialect pagination](../features/wrapper-preview#dialect-pagination).

**Replace `?` Placeholders**: off = variables also render as `?`.

**Vertical Layout Column Tags**: in vertical layout, each INSERT value line end shows a pairing `-- column` annotation (the vertical-layout button tooltip likewise notes that this can be turned off here).

**Literal Parameter Recovery**: when log SQL has no `?` placeholders, string literals are identified as editable parameters; numeric constants are recognized only in comparison / IN / BETWEEN / VALUES contexts — `LIMIT` and projection-column constants are never mistaken for pagination parameters.

**Auto-Fold Long Field Lists in SQL Preview**: long field lists (SELECT / INSERT column lists, VALUES groups, UPDATE SET) collapse into a "… N columns" placeholder — click the marker to expand.

**Auto-Fold Field Threshold**: a field list folds only when it has at least this many elements and spans multiple lines; editable only while auto-fold is enabled.

**Embedded column naming**: whether to prefix flattened `@Embeddable` fields with their component path (e.g. `qty_base_qty` rather than `base_qty`); "Auto" recognises the project's `ImplicitNamingStrategy` and falls back to no prefix when it cannot tell.

**Tenant Injection**: entity queries / updates / deletes auto append `AND tenant_id = ?` (preview simulation, aligned with MP's tenant interceptor semantics). The tenant column name is adjustable per business (e.g. `org_id` / `shop_id`).

**Append Tenant Column on INSERT**: aligned with MP `TenantLineInnerInterceptor` INSERT semantics; INSERT only — requires Tenant Injection to be on.

**Simulate Pagination Interceptor / Append paginated COUNT preview**: matching MP `PaginationInnerInterceptor`, see [Wrapper → SQL Preview · pagination simulation](../features/wrapper-preview#dialect-pagination); the sub-switch has no effect while the master switch is off (parent wins).

**Enable JdbcTemplate string-SQL preview**: shows a preview icon for string SQL arguments of `queryForList` / `update` and friends, triggerable with `Alt+Shift+Q`; named parameters (`NamedParameterJdbcTemplate` `:name` placeholders) are filled in.

**In-house framework datasource language**: source language for the `<datasource>` of in-house `<pages>` page XML: Auto (judged by entityClass relevance) / SQL-only / HQL-only — pin with the latter two when Auto misjudges. See [XML / HQL Dynamic SQL Preview](../features/xml-preview).

**Data-permission mock condition**: a hand-written WHERE fragment (e.g. `dept_id IN (1,2,3)`) appended to the end of SELECT / UPDATE / DELETE, for previewing the statement as data permissions would shape it.

**Structured EXPLAIN rendering inside the preview panel**: by default the plan goes to the native console; when on, MySQL-family (tabular rows) and PostgreSQL-family (FORMAT JSON tree) plans render structurally with index suggestions, while other dialects and failure paths fall back to the native console. To look once without changing settings, use "View Plan Tree" in the "More" menu — see [Wrapper → SQL Preview · Real EXPLAIN Plan](../features/wrapper-preview.md#real-explain-plan).

**Keep raw EXPLAIN plans across sessions**: off means plans are only comparable within the current session. When on, snapshots are saved by "project + data source UUID + dialect + format + SQL fingerprint" for later comparison. **Off by default**: raw plans are not redacted and predicates may contain business values or credentials. See [Wrapper → SQL Preview · Cross-Run Comparison and Plan History](../features/wrapper-preview#cross-run-comparison-and-plan-history-experimental).

**Execution Timeout**: timeout guard for the execute / EXPLAIN chain (0 = unlimited): a hung query no longer sits in loading forever — the statement is cancelled first, then an error is reported; multi-statement scripts get a budget scaled by statement count (capped at 8x).

**Calibrate Column Names from the Data Source**: when an entity field name differs from the real column name in the database, column names in the preview SQL are corrected against the data source's real column set; global and project-level switches each available. See [Wrapper → SQL Preview · Parameter Fill-in](../features/wrapper-preview#parameter-fill-in).

**Empty-Parameter Fill Strategy**: how a parameter input row with signature info is filled when left empty — Placeholder `?` (default) / NULL literal / empty string, three options. See [XML / HQL Dynamic SQL Preview · Parameter Panel](../features/xml-preview#parameter-panel).

:::

::: details Full rules of dialect auto-inference (When to read: you need to pin a dialect or debug a dialect mismatch)

**Inference scope**

- Only SQL data sources count: non-SQL sources such as Redis are never taken as candidates dragging the consensus down
- Configuration evidence is scoped per source module (multi-module projects each pointing at their own database no longer degrade into "no consensus")
- Test-resource directories are excluded from scanning (a main PostgreSQL plus a test H2 no longer cancel each other out)
- The active profile wins (`spring.profiles.active` / `include`, with `${ENV:default}` resolving to its default); only when a module yields no conclusion does it fall back to project level

**Fallback and display**

- The fallback no longer hard-codes MySQL: with no IDE data source available it takes the unique consensus of "JDBC URL → driver coordinates → SQL dialect features", then falls back one more step to project / global settings
- The status line shows the current inference result and its source; "Auto-infer" is the first entry of the dialect dropdown
- Double-click previews of log and history entries carry the dialect of that execution instead of always rendering as MySQL
- Reserved words of every dialect are calibrated against official docs / engine tests, and H2 upsert renders as the native `MERGE INTO ... KEY` form

**Upgrade semantics**: users who never touched the dialect setting enter inference mode automatically (the old default was MySQL), and manual values are preserved as-is.

**When inference hits a dead end**: opening a file that contains SQL (Wrapper chains, annotation SQL, mapper XML, JPA `@Query`, JdbcTemplate, iBatis `sqlMap` and the like all count) runs one background inference pass, and only a true dead end — no data source, project configuration, dependency coordinates, nor syntactic features to go on — pops a single hint stating that previews render with the MySQL fallback and will differ on Oracle / PostgreSQL / SQL Server, with two actions: "Open dialect settings" jumps straight into the plugin settings and highlights the dialect row, and "Don't remind for this project" silences it permanently. At most one hint per machine; ambiguous or conflicting dialects never trigger it, and the "Show One-Time Hint When SQL Dialect Can't Be Determined" toggle in "UI & Operations" turns the hint off.
:::

::: details Basis for choosing a fill strategy (When to read: execution errors or a suspected unfilled parameter)
The default keeps `?` as a to-be-filled hint, avoiding NULL silently filtering rows (e.g. `amount >= NULL` never matches, and it is easy to miss that a parameter went unfilled); switch to the NULL / empty-string option when you need directly executable SQL. Users who had persisted NULL / empty string keep their choice.
:::

## Table Name Mapping

| Setting | Default | Description |
|---------|---------|-------------|
| Table Prefix / Suffix | Empty | Adds prefix / suffix to inferred names |
| Remove Table Prefix / Suffix | Empty | Strips prefix / suffix from inferred names |
| Ignored Field Names | Empty | Fields excluded from expansion and completion |
| Table Name Strategy | SNAKE | camelCase to snake_case / keep camelCase |

## Code Generation (SQL → Java)

| Setting | Default | Description |
|---------|---------|-------------|
| Default Wrapper Form | Auto | AUTO / QUERY / LAMBDA / WRAPPERS / MPJ |
| Allow Manual Entity Selection on Auto-Infer Failure | On | Off = pure auto-inference |
| Background scan of dependency libraries to reverse-look-up entities | On | Finds entities by `@TableName` |

::: details When the dependency scan runs, and how to trigger it manually (When to read: an entity whose class name does not follow the table-name convention is not found)
When looking up an entity by table name, an entity inside a dependency JAR whose class name does not follow the table-name convention (e.g. `LegacyBooking` ↔ `t_booking`) can only be recognised through `@TableName`. When on, the scan runs once per project structure version in the background and is cached; when off it is not scheduled, and you can trigger it explicitly with "Find in dependency libraries" in the entity selection dialog.
:::

## SQL Log

![Source Location Capture group](/demo/settings-enhanced-capture.webp)

![List and slow-query groups](/demo/settings-log-list.webp)

![ORM Frameworks group](/demo/settings-orm-capture.webp)

| Setting | Default | Description |
|---------|---------|-------------|
| SQL / Param Prefix | `Preparing:` / `Parameters:` | Console log recognition prefix |
| Auto-start Listening on Project Launch | Off | Starts capture when the project runs |
| Auto-Open Window on SQL Found | On | Auto-expands when SQL is captured |
| Stop Capture on Tool Window Close | Off | Stops capture when the window closes |
| Auto-Inject Source-Capture Interceptor | Off | Generates the interceptor once on tick |
| Enhanced Capture | On | Bytecode-instrumentation capture channel |
| Enhanced Capture Desensitization | Off | Masks values that look sensitive |
| Display and Export Masking | Off | Display-layer masking with `***` |
| Call-Stack Snapshot Frames | 24 | Frames kept (12–64), 8 at the bottom |
| Source-Capture Frame Skip Prefixes | Empty | Framework frame prefixes skipped on jumps |
| JAR Business-Frame Prefixes | Empty | Lands jumps inside the tool class |
| Timestamp Display | On | Whether the time column appears |
| Timestamp Source | Log time | Log time / capture time |
| Show class#method in source position | Off | Appends the method after the source |
| SQL display mode | Keyword Wrap | Single Line / Keyword Wrap / Formatted |
| Dedup Window | 60000 ms | Same SQL is not repeated in the window |
| Duration Prefix | `Time:` | Custom prefix for parsing durations |
| Slow Query Threshold | 1000 ms | At or above this is flagged slow |
| Auto-Save SQL History | Off | Saves every entry in full |
| History Directory / File Name | Empty (default path) / `sql-history-$yyyy-MM-dd$.sql` | Location and naming template |
| History File Retention Limit | 30 | Cleans the oldest beyond this limit |
| Remove Lines Containing | Empty | Filters lines containing keywords |
| Show full data-source badge context | Off | Badge shows the full connection fact |
| CRUD Color Markers | Left color bar | Colors entries by statement type |

::: details Full semantics of every SQL Log row (When to read: you want to change capture, masking, timestamps or list display)

**Auto-start Listening on Project Launch**: same as clicking "Capture"; enabling the setting itself does not start listening immediately — it triggers on the project run. A manual stop suppresses auto-start for the session, the next project run resumes it.

**Auto-Open Window on SQL Found**: auto-expands the log tool window when SQL is captured (60s debounce, never steals focus); a manual close suppresses auto-open for the session, restored by re-enabling the setting, restarting the IDE, or running the project again. A sub-switch, "Yield to the panel in use when auto-opening" (on by default, disabled while the parent switch is off), stops it expanding while another tool window occupies the same stripe — API debugging, the HTTP Client or the Database panel is not shoved aside, and SQL is still captured.

**Stop Capture on Tool Window Close**: automatically stops capture when the log tool window is closed.

**Auto-Inject Source-Capture Interceptor**: trigger-style switch: checking it immediately generates the `SqlSourceInterceptor` and config class in your project once (skipped if already present); after restarting your app, live logs carry the source location. See [SQL Log Tool Window · Jump to Source](../features/sql-log#jump-to-source).

**Enhanced Capture**: bytecode-instrumentation capture channel, on by default and enabling it is the consent (no injection dialog): the very first run captures fully with the agent attached — no SQL logging setup needed on the application side, and real parameters, millisecond-accurate durations, affected rows and true source locations come out of the box; application processes already running are picked up by the rescan when listening starts; turning the switch off falls back to console capture; stopping listening also stops in-app collection.

**Enhanced Capture Desensitization**: masks parameter values that look sensitive (real values collected by default).

**Display and Export Masking**: masks sensitive literals at the display layer — password-like column names and ID-card / mobile-number-shaped values become `***` in SQL log summaries, the click-preview overlay, and history / log export (CSV/TSV/TXT/SQL). Display text only — entry data, parameter presets and history files keep their original values. See [SQL Log Tool Window · Display Masking](../features/sql-log#display-masking).

**Call-Stack Snapshot Frames**: total frames kept in the preview's call stack (range 12–64); sampled at both ends — JDBC / engine-side frames at the top, 8 business-side frames always kept at the bottom, joined by an omission marker. Changes are hot-pushed to the agent on save, no application restart. See [SQL Log Tool Window · Jump from the Call Stack](../features/sql-log#jump-from-the-call-stack).

**Source-Capture Frame Skip Prefixes**: framework frame prefixes skipped when tracing enhanced-capture jumps up the call stack (one per line); live list and history panel share the same resolver.

**JAR Business-Frame Prefixes**: package prefixes of in-house business tool libraries that run as dependency JARs (one per line): once registered, source jumps land on the SQL line inside the tool class instead of the upper caller line; use together with "Source-Capture Frame Skip Prefixes".

**Timestamp Display / Timestamp Source**: "Log time" shows the original time parsed from the log line (common formats recognized automatically, falling back to capture time when absent); "Capture time" shows when the plugin captured the log. The timestamp format setting applies to both sources alike.

**Show class#method in source position**: appends a method segment after each entry's source position (e.g. `[UserMapper#selectById]`): the console bridge takes the captured mapper statement id, enhanced capture takes the business method from the call stack; entries without method info stay unchanged; distinct from "Show module#main class before the source location" (before the source position). See [SQL Log](../features/sql-log).

**SQL display mode**: applies to both the SQL Log and SQL History lists; right-click "Copy SQL (by Display Mode)" reshapes the copied text according to the current mode (no masking and no 160-character Single Line summary), while the old "Copy SQL" and Ctrl+C always copy plain SQL. See [SQL Log · Copy SQL (by Display Mode)](../features/sql-log#copy-sql-by-display-mode).

**Dedup Window**: same SQL (whitespace-insensitive) does not reappear within the window; toggling "Remove duplicate SQL" trims existing duplicates immediately.

**Duration Prefix**: custom prefix for parsing execution time from logs (compatible with p6spy / MyBatis-Plus timing output).

**Auto-Save SQL History**: captured entries are saved in full to the history file (not limited by the list's max-entry count) for the "History" tab.

**History Directory / File Name**: history save location and naming template, with date placeholders supported.

**History File Retention Limit**: when the save directory holds more history files than this, the oldest are cleaned up automatically to keep the disk from growing without bound; 0 = keep everything.

**Show full data-source badge context**: off (default) shows only the database type in the target badge (e.g. `[MySQL]`); on shows the full connection fact (`[MySQL · database@host:port]`). Applies to log and history entries immediately; persistence and search are unaffected, and entries without connection facts render unchanged.

**CRUD Color Markers**: log / history lists colored by statement type (default blue / green / orange / red); three styles (left color bar / full-row tint / off), four customizable colors with one-click restore to defaults; the "Type Filter" popup checkboxes carry color swatch legends. The two DDL tiers (CREATE/ALTER/RENAME and DROP/TRUNCATE) reuse the insert / delete colors with a dashed bar to tell them apart, and can be filtered separately.

:::

::: details Scope of source-interceptor injection and project-type boundaries (When to read: injecting in a multi-module project or hitting an "unrecognized project type" dialog)
"Auto-Inject Source-Capture Interceptor": multi-module projects first show a dialog to pick the injection scope (all selected by default); when the project type can't be recognized (not a Spring Boot + MyBatis-Plus project), the dialog instead guides you to enable enhanced capture in one click (the enhanced channel does not depend on project type).
:::

::: details Format validation and activation of the two prefix fields (When to read: a format error appears after registering, or you want to confirm it took effect)
The "Source-Capture Frame Skip Prefixes" and "JAR Business-Frame Prefixes" fields are validated as you type (letters, digits, underscore, $ and dots only, a trailing dot recommended); invalid formats, duplicates within one field, or the same prefix registered in both fields are flagged below the inputs with a one-click fix (cross-field conflicts keep the skip side); changes take effect via hot push after save (no application restart needed).
:::

### Data Directory

History SQL and execution temp files live under `.idea/sql-visualizer/` in your project, with three independent cleanup entries below.

| Entry | Scope |
|---|---|
| Open capture history directory | Opens the directory only, **deletes nothing** |
| Clear preview SQL history… | Clears preview history (favourites, tags included) |
| Clear parameter history / presets… | Clears parameter history and named presets |

::: details What this directory is and how the three cleanup entries differ (When to read: history is missing after upgrading, or you fear a cleanup spills over)
History files sit in its `sql-history/` subdirectory. Since v2026.9.2 this directory is renamed from `mybatis-plus-sql-visualizer`, and old directories are no longer read — see [FAQ · Where did my SQL history go after upgrading?](./faq#where-did-my-sql-history-go-after-upgrading).

The three entries are independent: **Clear preview SQL history** leaves parameter history and named presets untouched; **Clear parameter history / presets** also clears parameter history and named presets, and stale caches and late write-backs in already-open panels are invalidated too. Clearing preview history does not delete parameter snapshots, and clearing parameter history does not touch history files.
:::

## UI & Operations

| Setting | Default | Description |
|---------|---------|-------------|
| Show Preview SQL Icon in Gutter | On | Gutter icon entry on Wrapper lines |
| Detect SQL Embedded in Generic XML (leaf tag text/CDATA) | On | SQL inside custom tags gets an icon too |
| Show Whitespace in Plugin-Built Editors | Off | Shows spaces and line-end markers |
| Render JOIN Diagram with IDE-Native Graph Framework | On | Native Diagrams engine rendering |
| Show One-Time Hint on First SQL Capture | On | At most once per machine |
| Also show preview icons at call sites (one level up) | Off | The caller above shows a preview icon |
| Also show navigation icons at call sites (one level up) | Off | The caller above shows a navigation arrow |
| Show One-Time Hint When SQL Dialect Can't Be Determined | On | Only a dead end pops the hint |
| Show module#main class before the source location | Off | Prepends module and main class |
| Execution Console | Prepare on demand (with shortcut) | Console is built on first execution |
| UI Language | Simplified Chinese | English / Follow System selectable |
| Shortcuts | `Alt+Shift+Q` / `Alt+Shift+J` | Preview / SQL → Java |

::: details Full semantics of every UI & Operations row (When to read: you want to know which switch governs an icon or an entry)

**Detect SQL Embedded in Generic XML**: in-house framework XML (root element name not fixed, SQL inside custom tags as CDATA/text) also shows the preview icon: a leaf tag whose text starts with SELECT / INSERT / UPDATE / DELETE etc. is claimed, with no reliance on root element names.

**Show Whitespace in Plugin-Built Editors**: show space, tab and line-end markers in the editors the plugin builds (SQL preview, Log → SQL, click preview, rollback SQL, SQL input, parameter import, SQL → Java, etc.), handy for spotting stray blanks in dynamically assembled SQL; display-only — the SQL text is untouched, and when off (the default) the IDE-wide "show whitespace" preference applies.

**Render JOIN Diagram with IDE-Native Graph Framework**: JOIN diagrams use IDEA's native Diagrams engine (zoom / auto layout / fold / export); falls back to the built-in renderer when the Diagrams plugin is absent or rendering fails.

**Show One-Time Hint on First SQL Capture**: the onboarding pointer to the SQL log tool window appears **at most once per machine**; it is skipped when the log window is already open, when this capture just auto-expanded it, or when the toggle is off.

**Also show preview / navigation icons at call sites (one level up)**: the caller one level up gets an SQL preview icon too: iBatis call lines, HQL forwarded through a helper, and Service lines calling a Mapper interface method; output matches the definition site. The navigation arrow makes a Service line calling a Mapper interface method clickable straight through to the XML statement with the caret on its `id`. Both are off by default because the lookup costs one extra method resolution; call sites do not take part in the peer-plugin yield. See [Preview and navigation icons at call sites](../features/xml-preview.md#preview-and-navigation-icons-at-call-sites-one-level-up).

**Show One-Time Hint When SQL Dialect Can't Be Determined**: opening a file containing SQL runs one background dialect inference; only a true dead end (no data source, project configuration, dependency coordinates, nor syntactic features to go on) pops a hint — stating that previews render with the MySQL fallback and will differ on Oracle / PostgreSQL / SQL Server — with two actions: "Open dialect settings" (opens plugin settings and highlights the dialect row) and "Don't remind for this project" (permanent silence). At most one hint per machine; ambiguous or conflicting dialects never trigger it. Rules are in "Full rules of dialect auto-inference" above.

**Show module#main class before the source location**: on adds a `[module#MainClass]` fragment before the source file:line of each SQL entry, e.g. `[mybatis-plus-join-demo#JoinDemoApplication] [UserMapper.java:41]`. The module is the one containing the main class; the main class comes from the launched Java application (console-bridge entries, old logs and unattached processes are shown as before). Distinct from "Show class#method in source position" (after the source position). See [SQL Log · Launch Identity & Filtering by Launch Class](../features/sql-log#launch-identity-filtering-by-launch-class).

**Execution Console**: opening a preview shows only the SQL; the execution console is built on first execution (building it writes a dialect-mapped temp file that can briefly put the project into index mode). To see the console first, or switch data source before running, click "Show execution console" on the preview panel's status row — it builds the console and runs nothing. The other two options: "Prepare on demand (no shortcut)" drops that link; "Prepare when the preview opens" restores the old behavior. See [Wrapper Preview · Execute SQL](../features/wrapper-preview.md#execute-sql).

:::

::: details Gutter groups / call sites / XML highlighting / Mapper navigation (When to read: you want to know which switch governs a kind of icon)

**Six gutter source groups** (switch one off and that kind of code stops showing gutter icons): mapper XML statements / annotation SQL (@Select family) / JPA·HQL family / JdbcTemplate string SQL / generic embedded XML fallback / Wrapper chains and method-name string SQL.

![Six gutter switches and the highlight master switch](/demo/settings-gutter-groups.webp)

**Call-site icons**: when on, a Service line calling a Mapper interface method, an iBatis DAO call line and an HQL call line forwarding to a helper all carry both icons (preview left, navigation right), and call sites do not take part in the peer-plugin yield. See [XML Preview · Preview and navigation icons at call sites](../features/xml-preview.md#preview-and-navigation-icons-at-call-sites-one-level-up).

![The two call-site toggles](/demo/settings-callsite-icons.webp)

**mapper XML syntax highlighting**: statement keywords, `#{}` / `${}` parameter placeholders and inline SQL text are coloured separately; the master switch is "mapper XML syntax highlighting (keywords + parameter placeholders)", and turning it off falls back to the IDE's native XML colouring.

<figure>
  <video :src="'/demo/xml-syntax-highlight.mp4'" :poster="'/demo/xml-syntax-highlight-poster.webp'" aria-label="Injected colouring in OrderMapper.xml: select tags and SQL keywords coloured, ${orderBy} placeholder highlighted separately" autoplay muted loop playsinline preload="metadata"></video>
  <figcaption class="visually-hidden">Injected colouring in OrderMapper.xml: select tags and SQL keywords coloured, ${orderBy} placeholder highlighted separately</figcaption>
</figure>

**Mapper two-way navigation icons and peer yielding**: the gutter icons that jump between mapper XML statement lines and Mapper interface method lines obey the master switch and the "mapper XML statements" group switch above; a dedicated setting, "Yield XML and Mapper navigation icons when a peer MyBatis navigation plugin is present" (on by default, in the same block as the gutter group switches), hides the icons when a peer plugin (currently MyBatisCodeHelperPro, MyBatisX and MyBatisPlus) is detected as enabled, so the two arrow sets do not stack on one line. The mechanics and boundaries are in [XML Preview · Mapper Two-Way Navigation](../features/xml-preview#mapper-two-way-navigation).

:::

## MCP Tools

![MCP subpage](/demo/settings-mcp.webp)

The plugin exposes 12 tools to AI agents through the platform's MCP Server, gated per tool on the "MCP Tools" subpage.

::: details The four gating rules and where the tool list lives (When to read: you want to switch tools off for an agent, or debug `tool_disabled`)

Tool surface: 11 functionally read-only tools plus 1 stub (`sqlv_index_stats` is an OpenIDEA-edition-only index channel that always returns `unsupported` in the IntelliJ edition and produces no statistics).

- Master switch: enable/disable the plugin's MCP functionality as a whole
- Per-tool enable/disable for all twelve tools (the list is in [MCP Server Tools · The 12 Tools](../features/mcp#the-12-tools)), plus "Enable All / Disable All" quick buttons
- Changes take effect immediately — no IDE restart needed; disabled tools are not just removed from the list — the execution entry re-checks the switches before every call, so an external session calling a disabled tool by name gets a `tool_disabled` error (the old uppercase code is kept in `aliases`)
- These switches gate the plugin's own tools only; the IDE-wide "Enable MCP Server" toggle under Tools → MCP Server is the platform master switch (other plugins and platform tools share the same service), and the two are independent — with the plugin's switch off, the platform service keeps running, while the plugin removes the `sqlv_*` tools from the agent's tool list dynamically through the platform's tool-filter extension, no restart needed

:::

## Project-Level Settings

`Settings > Tools > SQL Visualizer (Current Project)` offers 10 overrides below the master switch.

![Project-level settings page](/demo/settings-project.webp)

::: details The 10 overrides and three usage rules (When to read: you want to change a few settings for this project only, or check what is not covered)

**The 10 overrides**: database dialect, parameter substitution, SQL formatting, logic-delete injection, logic-delete value, table prefix / suffix, table-name inference strategy, ignored fields, and calibrate columns against the data source (4 of them are checkboxes). Enhanced capture is a global setting and is not part of the project-level overrides.

- When the "Use project settings" master switch is off, all 10 override rows gray out and show the effective global values — what you see is what runs; "Reset to follow global" clears this project's overrides in one click
- With the dialect on "Auto-infer", the project level takes precedence over the global decision
- Import / export covers global settings only; project-level settings are not included

:::

## Update & Diagnostics

The "About" subpage is split into three cards — **"Version & updates"**, **"Local packages"**, **"Diagnostics & maintenance"** — with the Gitee channel switch and the feedback entry on a bottom row.

| Card | Setting | Default | Description |
|------|---------|---------|-------------|
| Version & updates | Update source | - | Shows the source, fixable or switchable back |
| Version & updates | Ignore This Version | - | Skips the startup reminder |
| Version & updates | Check Update / Download & Install | - | Manual check and install, routed by source |
| Local packages | Local install-package directory | empty | Picks the highest usable version |
| Diagnostics & maintenance | Plugin Cache | - | One-click clear |
| Diagnostics & maintenance | Report a Problem / Feedback Pool | - | Straight to the feedback pool |
| Diagnostics & maintenance | Internal Build Number | - | Unique per build, copyable |
| Diagnostics & maintenance | Settings Import / Export | - | Global settings only |
| Bottom row | Early access: enable Gitee update channel | Off | Silently checks on IDE launch |

::: details Row-by-row notes on the three cards and update notifications (When to read: the update source is wrong, you want an offline install, or you want to report an issue)

**Update source**: JetBrains Marketplace / custom repository / not registered. When not registered, "Fix source" writes the entry in one click; when pinned to a custom repository, "Use Marketplace updates" hands it back to the platform — a custom source excludes Marketplace stable releases, while beta builds keep working.

**Ignore This Version**: notification action to skip startup reminders for the current version (persisted across restarts); manual checks in settings are unaffected.

**Check Update / Download & Install**: "Check for Updates" also asks Marketplace for stable releases on top of the beta manifest and offers whichever is newer. **Routed by source**: a Marketplace source hands off to the IDE's built-in plugin installer, while the Gitee direct-install channel is unchanged; when the hot-update pre-check finds the plugin cannot be loaded without a restart, it falls back to restart-to-apply — no "never restart" promise. A failed check distinguishes "network unreachable / update channel 404 / already up to date", with a fallback link in the 404 case. Details are in the collapsed block below.

**Local install-package directory**: points to a folder holding plugin zip packages; the plugin detects the highest usable version and can install it — restart-free when the pre-check passes, otherwise falling back to restart-to-apply. See [Offline & Intranet · Local install-package directory](./offline#local-install-package-directory).

**Plugin Cache**: shows cache size and entry count (entity lookup / resolution / Wrapper preview, all scopes), one-click clear.

**Report a Problem / Feedback Pool**: manual feedback entry, opening a report dialog straight to the [feedback pool](/en/about/feedback); type / category / description required; IDE and plugin versions are attached automatically.

**Internal Build Number**: unique per build, one-click copy for bug reports.

**Settings Import / Export**: import / export settings as JSON; covers global settings only (project-level settings are not included), with the result shown inline next to the buttons.

**Early access: enable Gitee update channel**: when enabled, silently checks the Gitee update channel (beta & early stable releases) on IDE launch and notifies only when an update is available; when off, stable updates come from JetBrains Marketplace.

**Update notification**: keeps a single "Install Now" button (routed by source), while "Ignore This Version", "Later" and "View Gitee Releases" stay as before; the Marketplace compatibility badge is an install-state fact and not an installation criterion. Status lines are colour-coded with thin borders to distinguish states.

:::

::: details Dual-source check budget and hot-update pre-check (When to read: checks take a while, installation is routed by source, or you wonder why a restart is sometimes still required)

**Dual-source probe**: "Check for Updates" probes with the Gitee manifest first — if the manifest already carries a version newer than the installed one, it short-circuits and skips the Marketplace probe; only when the manifest is up to date or unavailable does it probe Marketplace and take the higher version. The Marketplace probe fetches a small page first (`size=5`, falling back to `size=20` only when no compatible release is on the first page), with a 4s total budget.

**Routed by source**: the notification's "Install Now" and the settings install button for a Marketplace manifest hand off to the IDE's built-in plugin installer (T1 triggers the platform update directly; on failure or when the platform already has a pending update, it falls back to opening the IDE Plugins page); the Gitee direct-install channel is unchanged.

**Hot-update pre-check**: installation first runs the platform's `validateCanLoadWithoutRestart` / `checkCanLoadWithoutRestart` pre-check: when loadable it hot-swaps into the running IDE, otherwise it falls back to restart-to-apply.

**The "plugin was not completely unloaded" notice**: when a hot update succeeds and the platform shows this info-level notice, it is a one-time notice from the IDE's GC watch window over the old classloader — the new plugin instance has fully taken over (extension points / services all rebuilt), the old instance is only transiently memory-resident and clears on the next IDE restart, with no functional impact.
:::

::: details Same-id copies found during install (When to read: updates keep falling back to "restart required", or an old copy refuses to uninstall)
When several directories under the plugins directory carry the same plugin id, the platform can only unload one of them, so an in-place update always falls back to a restart. The update page lists the copies and offers "Quarantine and retry": the extra copies are moved to a quarantine folder outside the plugins directory (kept, never deleted) and the install is retried once. When the copies were quarantined automatically this time, one restart is needed for the platform to forget the old registration; after that, later updates apply without a restart again.
:::

"Report a Problem…" opens this dialog:

![Report to the feedback pool dialog](/demo/feedback-dialog.webp)

::: details Privacy and dedup rules of the feedback dialog (When to read: you care about the upload scope or about duplicate reports)
"Report a Problem / Feedback Pool": by default only the exception class name and a stack-frame summary are prefilled; the full exception message and complete stack, plus the stack attachment, are opt-in checkboxes — uploaded only when checked, and they may contain local paths and class names. The same exception is deduplicated for 24 hours; the Help menu's "SQL Visualizer Feedback / Feedback Pool" entry and the IDE's internal error dialog offer one-click reporting too; reporting several entries selected in the IDE error list merges them into a single post (items beyond the rate-limit threshold are queued and sent staggered automatically); when a submission is rejected the dialog stays open and the status line shows the exact reason returned by the server — fix it and retry directly.
:::
