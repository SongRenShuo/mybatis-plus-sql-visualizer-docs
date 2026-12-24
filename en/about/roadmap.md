---
title: Roadmap
description: "Roadmap for MyBatis SQL Visualizer: planned MPJ fill rendering, a second batch of ORMs, JPA derived-query gaps, plus the full list of shipped features."
---

# Roadmap

What's shipped and what's next. Per-feature details live in [Features](/en/features/wrapper-preview); full per-release notes are in the [Changelog](./changelog).

## Planned

| Area | Notes |
| --- | --- |
| MPJ `fill` association rendering | Render the results of `fill`-populated associations |
| Second batch of ORM support | Candidates: jOOQ / Jimmer / Fluent MyBatis / dbVisitor — research matrix ready |
| Remaining JPA derived-query shapes | Wrapping up the long tail |
| Large Wrapper chains and log rendering | Ongoing performance work |
| MyBatis-Flex support | Research on hold; re-evaluate on demand |

## Done

### Preview & diagnostics

- Wrapper → SQL static parsing (Lambda / string / MPJ / Kotlin / self-developed Wrapper subclasses), plus XML and annotation dynamic-SQL preview (OGNL panel)
- Standalone SQL preview workbench: paste SQL / mapper XML / iBatis fragments and they are recognised, then formatted, filled, copied or executed — with performance advice on paste
- iBatis 2.x sqlMap preview, interactive parameters and two-way navigation (dedicated render chain, golden-checked against the official engine)
- MBG Example statement preview with conditions restored from call sites (column names and operators resolved backwards from the call site, fillable rows named after the conditions)
- Fill-in values for runtime-concatenated SQL; HQL recognition for in-house `<pages>` datasources
- HQL / JPQL / JPA Criteria preview, `.hbm.xml` named queries, JPA Repository derived queries and CRUD write paths
- Gutter anchor: left-click preview, right-click recent executions (editable / multi-select in a dialog)
- Real EXPLAIN plans, cross-session plan history and side-by-side comparison; "View Plan Tree" for a one-off structured plan without changing settings
- Early warning when an IN list exceeds the dialect's hard limit (Oracle family 1000 / SQL Server 2100 / PostgreSQL family 65535)
- Annotation SQL as a template (`${ew.customSqlSegment}` filled from the Wrapper at the call site), JPA Map-parameter suffix operators
- Preview icons at call sites (one level up): iBatis DAO call lines and HQL forwarded through a helper
- JOIN relationship diagram, SQL performance advice, Wrapper chain complexity score
- Paging / upsert rendering for 15 database dialects, with dialect inference
- Logical delete / multi-tenancy / dynamic table name / data-permission simulation
- DML impact rehearsal, execution guardrails (timeout / unbounded-write confirmation / full-table write-risk banner), rollback snapshots and replay-script export
- One-click diagnostic report, pre-execution schema check with dialect capability self-test, copy as AI context

See [Wrapper preview](/en/features/wrapper-preview) · [XML preview](/en/features/xml-preview) · [Annotation preview](/en/features/annotation-preview) · [JPA preview](/en/features/jpa-preview) · [Dialect support](/en/features/dialect-support)

### Conversion & completion

- SQL → Java reverse conversion (five default forms, multi-table JOIN)
- SQL completion (table / column names, comments, parameter names) and Wrapper chain completion
- Right-click CRUD SQL generation from an entity class or database table
- Batch-operation parameter panel with per-column checkboxes
- One-click rollback SQL from the preview, portable CRUD / rollback SQL export
- Commenting inside injected `<select>` bodies: Ctrl+/ line comment `-- ` (press again to strip) and Ctrl+Shift+/ block comment `/* */`; Ctrl+J custom template context (`cd` / `co`) inside `<select>` bodies and `<if test>` attributes

See [SQL → Java](/en/features/sql-to-java) · [Code completion](/en/features/code-completion) · [CRUD SQL](/en/features/crud-sql) · [Batch operations](/en/features/batch-operation)

### Logs & history

- Multi-framework log capture (Log → SQL restoration), including ShardingSphere two-segment logs and iBatis 2.x three-line groups
- Optional class#method in the source position, cross-channel dedup folding, storm catch-up and dropped counters
- Duration display with slow-query detection, same-shape counter badge and a "suspected N+1" action badge that opens a filtered aggregate view
- Precise source jump, call-stack popup with click-to-frame navigation, scheduled-task thread stacks
- Persistent SQL history tab: two-level navigation, favorites and pins, regex search, history diff
- Three display modes, multi-select bulk copy, masking on display and export
- Enhanced capture (premain capture-from-start, JDBC interface matching as fallback)
- Launch identity and filtering by launch class: `showLaunchIdentityInLogList` off by default; when on, `[module#mainClass]` prefixes the source position and the type popup can filter by launch class

See [SQL log](/en/features/sql-log)

### Platform & ecosystem

- MCP Server with 12 MCP tools: 11 functional read-only + 1 always returning unsupported (`sqlv_index_stats` is OpenIDEA-edition only); unified JSON envelope (`data.text` preserves the legacy text, lowercase error codes with `aliases`)
- SQL sharing (Markdown / HTML / executable SQL)
- Settings import / export with per-project overrides
- Gitee early-access channel, restart-free self-update, local install-package directory (install from an intranet folder of zips)
- Three-state update source (Marketplace / custom repository / not registered), "Check for Updates" comparing against Marketplace stable releases, quarantine-and-retry for duplicate copies with the same id
- Beta channel: register the custom plugin repository in the IDE's own Plugins page to receive beta builds
- One-click error and feedback reporting to the feedback pool

See [MCP tools](/en/features/mcp)

---

Feature suggestions welcome via the [Feedback Pool](/en/about/feedback).
