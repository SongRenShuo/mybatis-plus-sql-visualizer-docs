---
title: "Database Dialect Support Matrix"
description: '15-dialect matrix for IntelliJ IDEA SQL preview: MySQL, PostgreSQL, Oracle, SQL Server, DM, KingBase, GaussDB, OceanBase, GoldenDB and more, with EXPLAIN.'
---

<script setup>
import GeoFacts from '../../.vitepress/theme/components/GeoFacts.vue'
</script>

# Database Dialect Support Matrix

<GeoFacts />

The plugin ships 15 SQL dialects for rendering SQL from Wrappers, XML / annotation dynamic SQL, JPA / Hibernate and other sources (pagination, quoting, UPSERT, batch inserts), plus dialect detection for plans and enhanced capture.

**Will my database work?** Mainstream databases are covered — 15 dialects. Rendering follows your current dialect out of the box, zero configuration; the full set graduated from beta (since v2026.10.31 — per-dialect versions in the [changelog](/en/about/changelog)).

## Dialect quick reference

The "EXPLAIN" column is the plan's statement shape and verification degree (real engine / official image / community image / engine UT / docs-only); "Plan presentation" is how the panel shows it — table rows and JSON are structurally comparable, text is verbatim.

| Dialect | Pagination rendering | EXPLAIN | Plan presentation |
|---------|----------------------|---------|-------------------|
| MySQL | `LIMIT [offset,] count` | `EXPLAIN <sql>`, real engine | Table rows |
| MariaDB | `LIMIT [offset,] count` | `EXPLAIN <sql>`, real engine | Table rows |
| GoldenDB (ZTE) | `LIMIT [offset,] count` | — (no plan template) | — |
| PostgreSQL | `LIMIT count OFFSET offset` | `EXPLAIN (FORMAT JSON, VERBOSE) <sql>`, real engine | JSON |
| Oracle | `OFFSET n ROWS FETCH NEXT m ROWS ONLY` (`FETCH FIRST m ROWS ONLY` w/o offset) | `EXPLAIN PLAN FOR <sql>`, real engine | Text |
| SQL Server | `OFFSET {offset\|0} ROWS FETCH NEXT count ROWS ONLY` | `SET STATISTICS XML`, official image | Text |
| SQLite | `LIMIT count OFFSET offset` | `EXPLAIN QUERY PLAN <sql>`, engine UT | Text |
| H2 | `LIMIT count OFFSET offset` | `EXPLAIN PLAN FOR <sql>`, engine UT | Text |
| DM (Dameng) | `LIMIT [offset,] count` | — | Table rows |
| KingBase | `LIMIT count OFFSET offset` | `EXPLAIN (FORMAT JSON) <sql>`, real engine | JSON |
| OceanBase | `LIMIT [offset,] count` (MySQL mode) | `EXPLAIN <sql>`, community image | Text |
| openGauss | `LIMIT count OFFSET offset` | `EXPLAIN (FORMAT JSON) <sql>`, real engine | JSON |
| GaussDB | `LIMIT count OFFSET offset` | `EXPLAIN (FORMAT JSON) <sql>`, docs-only | JSON |
| HighGo | `LIMIT count OFFSET offset` | `EXPLAIN (FORMAT JSON) <sql>`, community image | JSON |
| Vastbase | `LIMIT count OFFSET offset` | `EXPLAIN (FORMAT JSON) <sql>`, community image | JSON |

## Usage notes

- SQL Server's `OFFSET … FETCH` must follow `ORDER BY`: unsorted pagination gets an `ORDER BY (SELECT NULL)` placeholder, else it fails on a real engine
- OceanBase plans come back as an OB-specific ASCII plan tree (one `Query Plan` column), shown as text; text-tree rules detect full-scan shapes and give index advice (same as MySQL; advice on MCP `sqlv_explain`). The structured surface still only covers MySQL / PostgreSQL formats
- GoldenDB shapes come from vendor documentation plus driver-level comparison (vendor driver against MySQL 8.0 protocol, full 384-word sweep PASS); unverified on a GoldenDB engine. No plan template, so the matrix reports unsupported
- PanWeiDB: `jdbc:panwei:` / `jdbc:panweidb:` recognized, enhanced capture registered, log badge "Panwei"; rendering always follows Oracle — compatibility mode comes from the database creation parameter (factory default A = Oracle), so PG / MySQL-mode databases need a manual panel switch
- Enhanced capture (the SQL log's enhanced channel) has no attach end-to-end reading for KingBase / HighGo / Vastbase; rendering and preview unaffected
- openGauss / GaussDB render `DELETE ... LIMIT n` / `UPDATE ... LIMIT n` as written (semantics probed with a temporary table); KingBase / HighGo are unsupported — the `DELETE ... LIMIT` tail is dropped and the self-check warns the row cap was silently removed. Per-dialect truth is the capability matrix in the preview panel

::: details Evidence and verification records (When to read: to check verification scopes and evidence ids)

Internal verification scopes and evidence ids (commit short hashes, task codes, plugin-repo paths) for maintainers only.

**Level definitions**

| Level | Meaning |
|-------|---------|
| Real-engine | The plugin-rendered SQL suite (pagination / quoting / UPSERT / batch / per-keyword sweep) ran on a real database engine and passed in full |
| Community-image | The same verification ran only on a community-edition or community third-party image instance, not a vendor commercial release |
| Documentation-only | Implemented from official documentation only, never executed on a real engine |

**Support matrix (levels and evidence)**

The "Rendering" column is the dialect's full reserved-word sweep count (each word used as an identifier to create a column, then exercised with SELECT / INSERT / UPDATE); per-dialect evidence for "EXPLAIN" is in the `ExplainSupport.kt` row of the evidence index; "Capture" is the enhanced-capture (bytecode agent) depth — four tiers below.

| Dialect | Display name | Level | Rendering | EXPLAIN | Capture | Evidence |
|---------|--------------|-------|-----------|---------|---------|----------|
| MySql | — | Real-engine | PASS 262 words | Real engine | attach E2E | `afd3d091`, `20260828` |
| PostgreSQL | — | Real-engine | PASS 86 words | Real engine | attach E2E | `afd3d091`, `20261010-1535` |
| Oracle | — | Real-engine | PASS 109 words | Real engine | attach E2E | `afd3d091`, `20260828`, `20261010-1535` |
| SqlServer | SQL Server | Real-engine | PASS 180 words | Official image | attach E2E | `afd3d091`, `b0e79325`, `44c50cd2` |
| H2 | — | Real-engine | PASS TC suite (H2 2.3.232) | Engine unit test | Byte weaving | `DialectH2VerificationTest`, `20260828` |
| Sqlite | SQLite | Real-engine | PASS TC suite (SQLite 3.50.3) | Engine unit test | Weave+smoke | `DialectSqliteVerificationTest`, `20260828` |
| MariaDb | MariaDB | Real-engine | PASS 281 words | Real engine | Weave+smoke | `afd3d091`, `e767edc7`, `9409993a` |
| DM | DM (Dameng) | Real-engine | PASS 254 words | Real engine | attach E2E | `afd3d091`, `20260828`, `d14b15a` |
| KingBase | KingBase | Real-engine | PASS 118 words | Real engine | Weave+smoke | `b29ca61e`, `427f69c9` |
| OceanBase | — | Community-image | PASS 262 words | Community image | Weave+smoke | `afd3d091`, `58b8b5f3`, `9409993a` |
| OpenGauss | openGauss | Real-engine | PASS 186 words | Real engine | Byte weaving | `e767edc7`, `afd3d091` |
| GaussDb | GaussDB | Real-engine (Kernel 503) | PASS 197 words | Documentation-only | Byte weaving | `e767edc7`, `afd3d091`, `20261031-1512` |
| HighGo | HighGo | Community-image | PASS 153 words | Community image | Weave+smoke | `b29ca61e`, `427f69c9`, `20261030-1300` |
| Vastbase | Vastbase | Community-image | PASS 201 words | Community image | Weave+smoke | `b29ca61e`, `427f69c9`, `d9f9262e` |
| GoldenDb | GoldenDB (ZTE) | Documentation-only (driver-level substitute) | PASS 384 words (vendor driver × MySQL 8.0.46-protocol instance) | Not registered | Driver-byte registration | `20261109-1705` |

The four capture tiers:

- **attach end-to-end**: agent attached to a real app, SQL events flowing back to the IDE have readings.
- **Weave+smoke**: real driver bytes passed JVM link-time verification plus a premain / attach smoke test on a real JVM (`matched` / `woven` counts, no host cast exception); IDE round-trip unverified.
- **Byte weaving**: real driver bytes passed JVM link-time verification; no attach smoke test.
- **Driver-byte registration**: weaving faces registered from real vendor-driver bytes (connection / statement / prepare); no smoke or attach reading.

**Known limitations (level scope)**

- Level scope: "Real-engine" = rendering suite ran on a standalone instance (incl. official vendor images); "Community-image" is only community editions or community third-party images (not vendor commercial builds), e.g. HighGo (V6.0.1, not V9), Vastbase, OceanBase CE. H2 / SQLite are embedded — verified in-process, still counted real-engine.
- GaussDB / openGauss readings both come from GaussDB Kernel 503.1.0 (a 2023 kernel with legacy A/B/C/PG naming, not the new naming and keyword tables of openGauss 5.x / 6.x); the official openGauss 5.0.0 instance could not create fixture tables (public schema lacks CREATE privilege); commercial GaussDB needs Huawei authorization or a cloud instance, unverified.
- GoldenDB has only vendor documentation and a driver-level substitute comparison, no engine readings, so "all dialects verified on vendor official instances" does not hold.
- Enhanced capture has no attach end-to-end reading for KingBase / HighGo / Vastbase, so "enhanced capture verified" does not hold for those three.
- SQL Server pagination without ORDER BY gets an `ORDER BY (SELECT NULL)` placeholder (`b0e79325`, real-engine evidence).
- OceanBase `EXPLAIN` returns an OceanBase-specific ASCII plan tree (a single `Query Plan` column), handled as text (`58b8b5f3`, community-image evidence); text-tree index-advice rules completed (TABLE SCAN / TABLE FULL SCAN, same as MySQL, advice on `sqlv_explain`, `9219ca61`).
- The dialect list is `DialectRegistry.dialects` in the plugin repo (15 entries); the settings dropdown order matches this table.

**Evidence index**

| Reference | Conclusion |
|-----------|------------|
| `afd3d091` | T-DialectExternalGate: dialect verification moved to an external-instance gate, first matrix 13 entries (12 PASS / 1 SKIP); see `docs/变更记录.md`, 2026-10-31 entry |
| `e767edc7` | T-DialectDriverGap: three driver families added, six scaffolding defects fixed; real-engine readings closed for Dameng / openGauss / GaussDB / MariaDB |
| `b29ca61e` | T-XcDialects3 §7.6b: the rendered SQL suite passed on all three instances — HighGo, Vastbase, KingBase |
| `427f69c9` | T-XcDialects3 merge: KingBase promoted to real-engine, HighGo / Vastbase to community-image; attach end-to-end registered as open for all three |
| `58b8b5f3` | OceanBase EXPLAIN switched from TABLE to TEXT (real-engine evidence: single-column ASCII plan tree) |
| `b0e79325` | SQL Server rendered invalid T-SQL for pagination without ORDER BY; fixed with `ORDER BY (SELECT NULL)` (real-engine evidence) |
| `44c50cd2` | SQL Server EXPLAIN promoted to official-image engine-level evidence (SQL Server 2022 CU27-GDR on Linux) |
| `9409993a` | T-CaptureCoverage: byte-level hard assertions plus JVM premain / attach smoke tests for MariaDB / SQLite / OceanBase capture |
| `d14b15a` | T-DmWeave: Dameng enhanced-capture statement / prepare faces registered; real-database E2E went red to green |
| `d9f9262e` | T-XcDialects3 Vastbase decisions for upsert and DELETE LIMIT from mode-A real-engine evidence; Vastbase EXPLAIN community-image evidence |
| `ExplainSupport.kt` | `src/main/kotlin/cn/song/mybatisplus/visualizer/sql/ExplainSupport.kt`: EXPLAIN templates and per-entry evidence for 14 dialects |
| `20260828` report | `docs/调研报告/20260828-2000-P-立项-05-方言输出真实验证-报告.md`: Tier 2 real-engine matrix (MySQL / PostgreSQL / Oracle / SQL Server / MariaDB / Dameng / KingBase / H2 / SQLite) |
| `20261010-1535` release notes | `docs/发行说明/20261010-1535-编码期能力补齐与增强捕获方言扩面-发行说明.md`: enhanced capture attach weaving expanded to PG / Oracle / SQL Server / Dameng DM8 running apps |
| `20261030-1300` release notes | `docs/发行说明/20261030-1300-十四方言与采集方言无关化-发行说明.md`: 14 dialects and dialect-independent capture beta, with known limitations |
| `20261031-1512` release notes | `docs/发行说明/20261031-1512-十四方言转正与动态标签补全修复-发行说明.md`: official 14-dialect release, incl. GaussDB Kernel 503 and capture attach open caveats |
| `20261109-1705` release notes | `docs/发行说明/20261109-1705-内测-beta.1-iBatis2支持与GoldenDB方言与SQL列表提速-发行说明.md`: GoldenDB as the 15th dialect and three-face capture registration |
| `DialectH2VerificationTest` | `src/test/kotlin/cn/song/mybatisplus/visualizer/sql/verify/DialectH2VerificationTest.kt`: TC suite and reserved-word sweep on H2 2.3.232 |
| `DialectSqliteVerificationTest` | `src/test/kotlin/cn/song/mybatisplus/visualizer/sql/verify/DialectSqliteVerificationTest.kt`: TC suite and reserved-word sweep on SQLite 3.50.3 |

:::

> Have a suggestion or hit an issue with dialect support? [Go to the feedback pool](/en/about/feedback?category=other)
