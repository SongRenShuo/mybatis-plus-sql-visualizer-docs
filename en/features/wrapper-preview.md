---
title: "MyBatis-Plus Wrapper SQL Preview (No App or Database Needed)"
description: "See the SQL your MyBatis-Plus Wrapper / LambdaQueryWrapper generates — static preview without launching the app or a database, 15-dialect pagination."
---

<script setup>
import GeoFacts from '../../.vitepress/theme/components/GeoFacts.vue'
</script>

# Wrapper → SQL Preview
<GifPlayer src="/demo/wrapper-preview.gif" alt="Wrapper → SQL Preview Demo" />

<GeoFacts />

See the SQL your MyBatis-Plus Wrapper / LambdaQueryWrapper generates — calls in Java source are **statically parsed into previewable SQL**, no need to launch the project or connect to a database.

## Trigger Methods

| Method | Action |
|--------|--------|
| Gutter icon | **Left-click** the icon at the Wrapper anchor line to preview instantly; **right-click** for a menu with "Preview SQL" and "Recent Executions" |
| Right-click menu | Place cursor on Wrapper → Right-click → `Convert to SQL` |
| Shortcut | `Alt+Shift+Q` (macOS `Option+Shift+Q`) |

Other preview icons (annotation SQL, XML, JPA/HQL, and more) keep the single-click-to-preview behavior.

## Supported Styles

### Wrapper Types

- `LambdaQueryWrapper` / `LambdaUpdateWrapper` / `LambdaDeleteWrapper`
- String-based `QueryWrapper` / `UpdateWrapper` / `DeleteWrapper`
- `MPJLambdaWrapper` / `MPJQueryWrapper` JOIN queries
- `service.lambdaQuery()` / `service.lambdaUpdate()` and similar service chains
- Self-developed Wrapper subclasses (MPJ shells): wrappers such as `CustomJoinWrapper extends AbstractLambdaJoinBaseWrapper<…>` — a copy of MPJ renamed wholesale, or another layer wrapped around it — are recognised along the type's parent chain (fully-qualified name prefix and interface-name combination, falling back to chain-method detection when dependencies are not indexed); both the declaration line and the `selectJoinList` / `selectJoinOne` / `selectJoinMap` / `selectJoinCount` call lines preview directly
- The join-consuming family also has a guard: when the wrapper is not recognised, no SQL with invented conditions such as `WHERE id IN (?, ...)` is produced

::: details Edge shapes (When to read: a declaration has no generic parameter, or a no-argument call such as `delete(null)`)
**Entity inference without generics**: a string-based `QueryWrapper` with no generic parameter in either the declaration or constructor (`QueryWrapper qw = new QueryWrapper()`) infers its entity from the consuming method's parameter (such as `search(QueryWrapper<XxEntity> wrapper)`), producing real SQL as usual; the panel's meta line states "Entity source: method parameter `QueryWrapper<XxEntity>` (search line N)", distinguishing it from generics written explicitly in source.

**No-argument calls get anchors too**: `mapper.delete(null)` / `service.remove(null)` / `mapper.update(entity, null)` — calls with no conditions attached — carry a gutter icon, and the panel shows a red full-table delete/update warning; non-MyBatis-Plus / JPA receivers (e.g. `redisTemplate.delete(null)`) stay unlit.
:::

### Other ORM / JDBC Styles

Also triggered by inline gutter icons, with the same preview experience (all covered in the first batch, MVP; rarer method shapes follow what the plugin actually recognizes):

| Style | Example |
|-------|---------|
| [JdbcTemplate](https://docs.spring.io/spring-framework/reference/data-access/jdbc/core.html) string SQL | `jdbcTemplate.queryForList("select * from user where id = ?", 1L)` |
| Custom DAO string SQL | `beanCruder.selectList(User.class, "select ...")` |
| [xbatis](https://xbatis.cn/) (formerly mybatis-mp) | `QueryChain.of(userDao, UserEntity.class).eq(UserEntity::getStatus, 1).toList()` |
| [Easy-Query](https://www.easy-query.com/) (proxy style) | `easyEntityQuery.queryable(Topic.class).where(o -> o.id().eq("123")).toList()` |
| [MyBatis Dynamic SQL](https://mybatis.org/mybatis-dynamic-sql/) | `SelectDSL.select(...).from(userTable).where(id, isEqualTo(1)).build().render(...)` |
| [Querydsl](https://github.com/querydsl/querydsl) | `queryFactory.selectFrom(QUser.user).where(QUser.user.status.eq(1)).fetch()` |

::: details How string SQL is parsed (When to read: a parameter was not filled in, or a call line shows no icon)
**JdbcTemplate string SQL**: named params `:name` are filled by name, and `StringBuilder` chains are aggregated.

**Custom DAO string SQL**: call lines with string arguments show an icon; method-name lines whose body contains such calls show one too.
:::

::: details What happens when something cannot be parsed (When to read: red text shows in the preview, or the SQL is missing a section you wrote)
A construct the parser does not recognise is never dropped silently — if you wrote it and it is absent from the SQL, the panel names it in red, arguments included (`eq(badCol, 2)` rather than a bare `eq`); entries with different arguments are reported separately, identical ones are merged.

- When every condition of a query chain is lost and no known condition remains, no preview is produced and the panel states it: the output would otherwise be a full-table SELECT with no WHERE. A chain with nothing unparsed (an empty chain such as `new LambdaQueryWrapper<>()`) or with other known conditions still previews as usual, though the latter also gets a red note that a method was not parsed
- UPDATE / DELETE whose conditions are all lost still render, with a red banner saying the whole table will be updated or deleted
- `last(...)` written several times keeps only the last one, matching MyBatis-Plus' single-slot override; a `last("AND …")` tail on the delete family and `last(...)` on entity-update statements render as usual
- In MPJ's `selectAll(Address.class, "a")` the columns of the passed entity are expanded and the second string is their table alias; with a single argument the main-table alias is used
:::

## Features

Grouped by panel area: parameters → rendering → execution → export.

### Statement Type & Preview Target

The meta line at the top of the preview panel states how the statement type was determined: "Type basis: `remove()` consumption (line 235)" — the evidence is right there in the open, no need to dig through source code.

When the same wrapper variable is consumed in several places (common in real projects: the variable goes through `update(entity, w)` first, gets reassigned, then hits `delete(w)`), the toolbar shows a "Statement: UPDATE" switch entry listing every consumption site of that variable (with method name and line number) — switch the preview target as needed, and hovering also reveals all candidates.

The boundaries of type inference are equally visible:

- Inference picks the consumption closest to the cursor — calls inside the anchor's own statement win, otherwise the nearest one after the anchor; a "declaration and consumption separated" shape (`w = new …; service.remove(w);`) resolves to DELETE
- Reassignment starts a new segment: the anchor only collects conditions from its own segment, so conditions assembled before a reassignment never leak into the statement after it
- Same-named calls on JDK containers (`list.remove(wrapper)` / `map.remove(k, wrapper)`) don't count as SQL consumption — a method-name collision is not a MyBatis-Plus consumption

::: details Entity-update SET parameters are split per column (When to read: you want to change the value of a single column in an UPDATE)
For `update(entity, wrapper)` previews the SET section gets a parameter source per column: one row each (e.g. `patch.order_no`), fill whichever column you want to change.

`setEntity(entity)` splits the same way: every condition expanded from the entity's columns gets its own parameter key (`query.id`, `query.password`, …), so editing one input in the parameter panel affects only that one condition, and "Clear" acts on that condition alone. The full-column SET of `setUpdateEntity` and `updatable(entity)` follows the same rule.
:::

### Dynamic Condition Toggles

<GifPlayer src="/demo/wrapper-params.gif" alt="Unticking the username condition in the preview panel drops a WHERE clause in real time, ticking it back restores it; typing values (tom / 1, unquoted) replaces the placeholders with 'tom' / 1 instantly — quoting is decided by the plugin from the column type" />

A condition written without a boolean flag, such as `eq("status", 1)`, is a **fixed condition**: it always takes part at runtime. When the panel holds both fixed and dynamic conditions, the section header gains a "Fixed too" checkbox, unchecked by default: while unchecked, "Select all / select none" only touches dynamic conditions; tick it to include the fixed ones in the bulk action. The tick is remembered across previews for the lifetime of the IDE session.

### Parameter Fill-in

- `?` placeholders replaced with actual values
- LIKE params auto-append `%`, producing `LIKE '%value%'`
- Quote wrapping based on field type (numbers unquoted, strings quoted)
- With a data source configured, column names can be calibrated against the data source's real columns (the "Calibrate column names from the data source" setting, on by default)

::: details Column-name calibration boundaries (When to read: entity field names differ from database column names)
When an entity field name differs from the real column name (field `orderID`, column `order_id`), the name is rewritten only when it maps to exactly one column — ambiguous matches stay untouched. With no usable data source, the behavior is identical to having the option off.
:::

#### Multi-value input and collection literal expansion

An IN parameter's value box has a list icon embedded on its right (tooltip: "Edit multiple values: open the dialog on the value this box holds now (one value per line)"). Clicking it opens the multi-value dialog to enter several values at once: the title is "Paste multiple values" for an empty box and "Edit multiple values" when the box already has content, carrying the current value over; the dialog **does not read the system clipboard** — press `Ctrl+V` yourself to paste. The footer shows "N value(s) recognized" live, or "Only the first N of M values will be used" when over the limit. One value per line, also accepting comma separation, `'single-quoted'` / `"double-quoted"` values and a whole `IN (...)` clause; `Ctrl+Enter` or OK writes them back as a single comma-separated line.

The icon appears only on value boxes that really split multiple values — IN parameters, XML `<foreach>` and iBatis `<iterate>` — never on single-value boxes; see [XML Preview · Parameter Panel](/en/features/xml-preview#parameter-panel) and [iBatis Preview · Parameter panel](/en/features/ibatis-preview#parameter-panel). The dialog's OK / Cancel buttons follow the plugin language (7 dialogs in that batch).

::: details How collection literals expand (When to read: `in()` holds a `List.of(...)` or an empty collection)
`in(col, List.of(1, 2, 3))` and similar collection literals expand element by element into multiple `?` placeholders; an empty collection like `List.of()` / `Arrays.asList()` omits the condition but leaves a red note in the panel instead of silently dropping it.
:::

#### Condition Maps and soft-wrapped long SQL

Condition Maps assembled through local `put` calls and `putAll` are restored by merging initialization entries with later changes in source order, so the WHERE clause comes out complete instead of collapsing to an empty Map or just the first fragment. Shapes that cannot be resolved statically (`put` inside a conditional block or loop, reassignment or hand-off to another method, an unresolvable `putAll` source) are never guessed: the known entries still produce SQL, accompanied by a non-blocking degradation note (write previews carry it too); Map-parameter queries on a generic superclass resolve as well — see [JPA / Hibernate SQL Preview · Map-Parameter Condition Queries](/en/features/jpa-preview#map-parameter-condition-queries-suffix-operators).

::: details Soft-wrapping of long SQL (When to read: the SQL is long and you wonder whether wrapping affects what you copy)
Long SQL soft-wraps to the panel width instead of scrolling horizontally; wrapping affects display only, leaving the SQL text and copied output byte-for-byte unchanged.
:::

#### Parameter presets and parameter history

The parameter area can store named parameter sets ("Manage Presets"), and the values you type are remembered automatically ("default preset"). Both kinds of memory are **scoped per declaring method**: the key includes the method signature, so two methods never share values; **presets are permanently bound to the method** — a preset remembers the method it was saved under, so renaming parameters or restructuring the statement still resolves by method. Presets carried over from older versions are migrated into method scope automatically on first hit.

<GifPlayer src="/demo/preset-method-binding.gif" alt="Parameter presets are permanently bound to their method: in the preview of WrapperExtServiceImpl.listByNotAndNested, switching the preset dropdown to tom-query fills the username parameter with tom and updates the SQL to username LIKE '%tom%' in real time; after hand-editing the SQL text (deleted = 0 to 1), switching the preset again still fills the parameters — the binding lives on the declaring method and survives text rewrites" />

### Fill in runtime-concatenated SQL

Statements assembled at runtime in Java (string variables, ternaries, loop `append`) are more than a comment placeholder — the parameter area builds a "runtime value #N · type" row for each runtime placeholder, with controls matched to the semantics:

| Placeholder shape | Control |
|-------------------|---------|
| Single value | string / number / boolean / NULL |
| Loop | a list of values, expanded via the template found in your code |
| Ternary | pick the true / false branch |
| Optional fragment | check "include this segment" to splice it into the statement |

Once filled, **preview / copy executable SQL / export replay script / execute directly** all draw from the same text; values render as literals (`O'Brien` → `'O''Brien'`). **Leaving them empty changes nothing**.

::: details What a degraded loop placeholder says (When to read: the placeholder row shows a digest instead of a concrete value)
A template digest is built from the `append` string literals, with variables / calls / ternary conditions replaced by `…`, so the placeholder carries real information rather than a bare "repeats at runtime".
:::

<GifPlayer src="/demo/ib3_runtime_fill.gif" alt="Fill in runtime-concatenated SQL: typing 111 into the keyword row of the listByOptionalIf preview and hitting Refresh makes AND order_no LIKE '%111%' appear; minAmount filled with 111 adds AND amount >= 111 in place; unchecking minAmount's &quot;include this segment&quot; and refreshing collapses that whole segment while ORDER BY id DESC stays" />

### Dialect pagination

The pagination clause is rendered in whatever form your current dialect actually accepts — 15 dialects in total; the verification record lives in the [Dialect Support Matrix](./dialect-support).

| Dialect | Syntax |
|---------|--------|
| MySQL / MariaDB / GoldenDB | `LIMIT [offset,] count` |
| OceanBase (MySQL mode) | `LIMIT [offset,] count` |
| DM (Dameng) | `LIMIT [offset,] count` |
| PostgreSQL / openGauss | `LIMIT count OFFSET offset` |
| KingBase | `LIMIT count OFFSET offset` |
| GaussDB / HighGo / Vastbase | `LIMIT count OFFSET offset` |
| SQLite / H2 | `LIMIT count OFFSET offset` |
| Oracle | Tiered by Hibernate major version: 5.x → `ROWNUM` wrapping; 6.x + 12c → `OFFSET … FETCH` (details below) |
| SQL Server | `OFFSET {offset\|0} ROWS FETCH NEXT count ROWS ONLY` |

::: details Oracle tiering and SQL Server ORDER BY padding (When to read: the pagination shape differs from what you expect, or the rendered SQL fails with a syntax error on a real server)
**Oracle is tiered by Hibernate major version**: 5.x (including `Oracle12cDialect`) wraps the whole statement in a `ROWNUM` subquery (`SELECT * FROM (…) WHERE ROWNUM <= m`; double-wrapped with an outer `WHERE rownum_ > n` when there is an offset) — Hibernate 5.x's `LimitHandler` never emits `FETCH FIRST` for Oracle, and 11g has no such syntax anyway; 6.x + 12c uses `OFFSET n ROWS FETCH NEXT m ROWS ONLY` (or `FETCH FIRST m ROWS ONLY` when there is no offset). The tier comes from three probes — the `hibernate-core` version, the `javax` / `jakarta.persistence` namespace and the `hibernate.dialect` configuration; when none resolves, it renders `OFFSET … FETCH` (legal on 12c+) and shows an informational note in the panel saying the pagination shape is undecided.

**One thing to know about SQL Server**: the `OFFSET … FETCH NEXT` clause must follow an `ORDER BY`. With no ordering in the statement, the preview appends an `ORDER BY (SELECT NULL)` placeholder (the community-standard way to say "no particular order"), without which the rendered SQL fails on a real server with `Incorrect syntax near '0'.`; no placeholder is added when an ORDER BY is present.

Upsert conflict clauses for OceanBase and openGauss also render in their real forms (openGauss uses the MySQL-style `ON DUPLICATE KEY UPDATE`, not PG's `ON CONFLICT`).
:::

::: details How dialect families split (When to read: you want to know which dialect a driver belongs to)
- **GaussDB is its own dialect**: carved out of the merged openGauss form — the settings dropdown, log badges and MCP dialect names all show GaussDB
- **HighGo**: `jdbc:highgo:`, a separate dialect
- **Vastbase**: `jdbc:vastbase:` / `jdbc:dws:iam:`, a separate dialect
- **KingBase is not misread**: its PostgreSQL-protocol driver (`postgresql-for-kingbase`) is not mistaken for PostgreSQL
- **GoldenDB**: `jdbc:goldendb://` joins as the 15th dialect in the MySQL family row — pagination `LIMIT [offset,] count`, backtick identifiers, upsert `ON DUPLICATE KEY UPDATE`, and grammar-level `DELETE ... LIMIT`
- **Preview mode**: GaussDB / DM / HighGo / Vastbase previews run in full mode, with table/column completion available
:::

<GifPlayer src="/demo/dialect-pagination.gif" alt="Dialect pagination: after switching the settings-page database dialect from MySQL to Oracle, re-previewing at the same place turns the pagination clause from LIMIT 5, 5 into ORDER BY id DESC OFFSET 5 ROWS FETCH NEXT 5 ROWS ONLY, and the table quoting changes from backticks to double quotes" />

Statements taking a `Page` / `IPage` argument simulate pagination the way MyBatis-Plus' `PaginationInnerInterceptor` behaves at runtime: the preview **appends the pagination clause** to the original statement.

::: details When a COUNT product appears, and the switches behind it (When to read: the bottom of the panel shows no COUNT statement, or it shows one where you don't want it)
**Emitted alongside**: a paginated preview also emits a COUNT wrapper (`SELECT COUNT(*) FROM (original SQL) TOTAL`, annotated with its origin); it sits at the bottom of the panel, so you have to scroll to see it. The settings page's "SQL Preview" tab can switch the whole simulation off, or drop just the COUNT half via "append paginated COUNT preview".

**`searchCount=false`** and statements with a handwritten LIMIT produce only one of the two.

**Only real pagination consumption counts**: calls such as `service.page(Page, wrapper)` / `selectPage`, or a mapper method taking an `IPage` parameter. A LIMIT glued on with `wrapper.last("limit 20")` is not pagination — the preview still renders that LIMIT (its parameter shows as a `?` placeholder awaiting a value) but appends no COUNT, because appending a string to the condition builder cannot trigger MyBatis-Plus' COUNT query.
:::

<GifPlayer src="/demo/pagination-sim.gif" alt="Pagination interceptor simulation: for an XML statement taking an IPage argument, the preview appends LIMIT to the original SQL and emits an annotated COUNT wrapper alongside it — SELECT COUNT(*) FROM (…) TOTAL" />

The `LIMIT` tail of write statements follows dialect capability the same way: a `last("LIMIT 5")` shows up at the end of an `UPDATE` / `DELETE` on openGauss / GaussDB; KingBase and HighGo do not support it, so the tail is dropped and the pre-execution self-check says so; a joined UPDATE renders no `LIMIT` and leaves a comment saying why.

### JOIN Diagram

JOIN query previews ship with a relationship diagram rendered by IDEA's native Diagrams engine (the built-in renderer can be restored in settings).

<GifPlayer src="/demo/join-diagram.gif" alt="JOIN diagram: switching an MPJ join preview to the JOIN Diagram tab renders the user / user_address / area tables as nodes (columns, types and database comments) wired by their ON relations with IDEA's native Diagrams engine, switchable back and forth with the SQL tab" />

::: details Node column scope and rendering behavior (When to read: diagram nodes show incomplete columns or rendering misbehaves)
JOIN tables are drawn with the same full entity column list as the main table — wide tables over 50 columns keep only primary-key columns, and columns referenced by the SQL are appended after the entity columns. Columns that exist in the data source but are not mapped by the entity are added to the node as well, with the database COMMENT and real type. Column comments come from two sources — entity comments and database COMMENTs — falling back to the database when the entity has none. A loading indicator is visible while rendering; if rendering fails, an error page shows a summary of the cause.
:::

### Safety Warning

<GifPlayer src="/demo/danger-warning.gif" alt="Editing the previewed SQL into a WHERE-less UPDATE and clicking Execute SQL escalates the confirm dialog into an unbounded-write warning that lists each matched trait" />

When an UPDATE / DELETE lacks an effective filter, the Execute SQL confirmation is escalated into an unbounded-write warning: the title and buttons stay the same (still Confirm Execution with Yes / No — no extra step), while the body lists each trait the static check matched:

- No WHERE clause — the statement will hit the whole table
- A tautology such as `1=1` — WHERE does not filter anything
- An OR branch containing a tautology — every row matches
- A pure-wildcard LIKE such as `'%'` — equivalent to no filtering
- A WHERE made only of constant expressions — no column reference at all

The verdict comes from static analysis of the SQL syntax tree (the same source as the weak-predicate warning in the rollback view); a parse failure is treated as the highest risk, but it is still this one single confirmation. Without any of the traits above the message stays unchanged.

::: details The other two kinds of finding in the pre-execution self-check (When to read: the confirm dialog lists a dialect capability gap or an unrecognised column)
The same confirmation dialog also runs a **pre-execution self-check** and lists two further kinds of finding:

- **Dialect capability gaps** — the statement uses a shape the current dialect does not support: `DELETE ... LIMIT n` (the row cap is silently dropped, so the delete may touch far more rows than expected), no native UPSERT form (the preview degrades to a plain INSERT, which fails when the row already exists), or a `SET IDENTITY_INSERT` wrapper (this dialect does not use it — likely a leftover from another dialect)
- **Unrecognised columns** — column names that do not match the data source's real columns, each with a "did you mean xxx?" suggestion

Both kinds share the one dialog with the unbounded-write traits and add no extra step; when none of them match, the message is byte-for-byte unchanged.
:::

### Static Performance Advice

<GifPlayer src="/demo/perf-advice.gif" alt="Previewing a single-table LAMBDA_QUERY shows a static performance-advice segment right below the panel meta row: the red ⚠ entry reads LIKE '%xxx' with a leading wildcard — the B-Tree index cannot be used, consider full-text search or suffix matching; hovering the meta row reveals the full text of every suggestion (including ℹ INFO entries such as ORDER BY without LIMIT)" />

As soon as the preview renders SQL, the panel lists static performance advice line by line below the meta row; a red `⚠` prefix marks warnings and a blue `ℹ` prefix marks hints, sitting side by side with the real EXPLAIN plan. The visible text is truncated to a width budget (an ellipsis at the end); **hover to read the full text**.

::: details Common shapes the static rules cover (When to read: you want to know which construct triggers an item, or an expected hint did not appear)
- `SELECT *` (worse with JOIN, where redundant columns are transferred)
- A query or write without a `WHERE` condition (full-scan / full-table-update risk)
- `LIKE '%xxx'` with a leading wildcard (a B-tree index cannot be used)
- `ORDER BY` without `LIMIT`, `ORDER BY RAND()`, or an `ORDER BY` column missing from the SELECT list
- `JOIN` without an `ON` condition (Cartesian-product risk)
- A column wrapped in a function, or an implicit type conversion (both disable the index)
- Deeply nested subqueries, correlated subqueries (executed once per outer row)
- An overlong `IN` clause, or deep pagination with a large `OFFSET`
- `UNION` where `UNION ALL` would do, `GROUP BY` with no aggregate function
:::

::: details The IN-list size rule (When to read: an IN list is long and you want to know whether it will fail)
A single `IN (...)` triggers a warning once it exceeds the target dialect's hard limit — 1000 items for the Oracle family (Oracle / Dameng / KingBase), 2100 for SQL Server and 65535 for the PostgreSQL family (PostgreSQL / openGauss / GaussDB). Exceeding the limit fails at runtime rather than merely running slow; the Dameng and KingBase limits have not been verified on a real instance, and the message says so. The rule only reports and never rewrites — whether to split the query is your call.
:::

Each piece of information stays in its own place: warning text appears once, in the yellow banner at the top, and the meta row does not repeat it; performance advice occupies a full line below the toolbar, ellipsized at the end and revealed on hover when it does not fit. This advice line is not exclusive to Wrapper chains — annotation SQL, mapper XML, iBatis statements, `<pages>` data sources and JPA / HQL all run the same static rules. The toolbar copy button follows what is on screen: with an error or warning present it reads "Copy error"; with performance advice and no error it reads "Copy diagnostics", and the copied text matches the screen.

### How entity fields are recognised

Expanding entity columns follows what the JVM actually sees, not every field that appears in the class:

- Static constants (`TABLE_NAME`, loggers and the like) are not table columns
- A field name shared between a parent and a child class keeps only the child declaration — `@TableLogic` / `@TableId` / `@Version` / `@TableField` apply from the child field
- Parameter type hints and XML attribute completion are de-noised the same way: `serialVersionUID` never appears among candidates, while `@Class@` static-member completion is unaffected
- After a parent class file changes, previews resolve the new fields immediately instead of reusing a stale cache

### Logic Delete Injection

Entities with `@TableLogic` auto-append `AND deleted = value` (the value is configurable in settings, default 0).

<GifPlayer src="/demo/interceptor-injection.gif" alt="Logic-delete injection toggle: after switching off “logic-delete queries/deletes auto-append AND deleted = 0” on the settings page's SQL Preview tab, re-previewing at the same place drops the AND deleted = 0 line and pulls ORDER BY up one row" />

### Execute SQL

With IntelliJ IDEA Ultimate + Database plugin, a temporary `.sql` file is created automatically after preview, then executed with `Ctrl+Enter`. The preview dialog is non-modal — when a data source password expires during execution, IDEA's credential prompt is not hidden behind it; execution failures are reported inline in the panel instead of a modal dialog.

Opening a preview only shows the SQL — the execution console is prepared when you first execute (or switch data source), so completion stays responsive. Opening a mapper file also triggers one background warm-up of the preview assembly (compute-only, no UI built), moving the cold-start cost to before your click.

The panel's status row is explicit about where the current data source came from: an active console binding reads "bound"; when only a memory hit applies it reads "data source (last used)" or "data source (last used in this module)" — in a multi-module project each module remembers its own source and never borrows another module's database; with neither, it says "no data source bound (run one query in the console to bind)".

::: details Data-source binding and memory (When to read: the status row names a database you did not want)
**Three levels of memory**: the console binding identity first, then UUID and name; renaming a data source or rebuilding the IDE wipes out the latter two at once, so a third fallback covers that — recovery by the connection's fact fingerprint (URL, user, database name). A unique match is reused silently instead of popping the picker every time; several identical fingerprints mean ambiguity, and the choice goes to you rather than being guessed.

**The console is reused by binding identity**: whichever database the preview header is bound to is the console the statement runs on, so there is no "preview says bound to A, execution lands on B's existing console" mismatch; after you explicitly switch sources, the data-source picker restores the full data source list.
:::

<GifPlayer src="/demo/execute-sql.gif" alt="The full Execute SQL flow: preview a car_device_info LEFT JOIN station_info chain, click Execute SQL, the plugin creates the temporary file mpsql-exec.sql and submits it to mpj_demo@localhost, and the Output / Result 1 tab inside the preview dialog returns a real data grid (2 rows, e.g. 充电桩A-01) alongside the native console at the bottom" />

#### Schema annotations in the preview editor

If a column name in the preview SQL does not match the data source's real columns, the editor underlines it with a **red squiggle** and offers suggested column names on hover — you catch the typo before running instead of after a failure. Annotations apply only to the temporary file the preview generates (including `mpsql-exec.sql`), and they are **deliberately conservative**: nothing is annotated while the cache is cold, or on JOIN / CTE queries.

#### Panel closing actions

Want to tweak the SQL and run it again? Click **"Back to Preview"** in the execution view header to return to the editable SQL.

Of the four buttons at the bottom of the panel, **"Copy SQL and Close"** is the blue primary action: it copies the current SQL and closes the panel in one click, one step fewer than Copy then Cancel. Read-only actions (affected-row estimate, EXPLAIN, rollback snapshot query) go through a **read-only side channel** and never replace the SQL you are looking at — open the matching result view to inspect them, or click "Back to Preview" to keep editing.

<GifPlayer src="/demo/preview-copy-and-close.gif" alt="Copy SQL and Close: click the blue primary action at the bottom of the preview panel and the panel closes immediately, leaving the full SQL (JOIN and WHERE included) on the clipboard" />

### DML Impact Estimate

After editing an UPDATE / DELETE, you want to know how many rows it will actually touch — "Estimate Affected Rows" in the **More** menu rewrites the current WHERE predicate into an equivalent read-only `COUNT(*)` probe and runs it through a **read-only side channel** against the bound data source: it never enters the shared console and never replaces the SQL you are looking at.

<GifPlayer src="/demo/dml-impact.gif" alt="DML impact estimate: Estimate Affected Rows in the More menu reports the row count in a blue banner" />

The result appears as a standalone banner at the top (blue, bold); hovering it shows the probe statement, target table and row-cap note. With `DELETE ... LIMIT n` on a dialect that supports it, the banner reads "≤n (DELETE LIMIT cap)" and the probe itself wraps a `LIMIT` subquery.

These shapes are not estimated — the plugin explains why instead of giving you a number that might be wrong — **better to say nothing than to give a wrong number**:

::: details The 6 shapes that are not estimated (When to read: Estimate Affected Rows gave you an explanation instead of a number)
| Shape | Reason |
|---|---|
| Unparseable statement | Without parsing there is no guarantee the rewrite is equivalent |
| Multiple statements | Only a single UPDATE / DELETE is supported |
| Not UPDATE / DELETE | Other statements have no "affected rows" meaning |
| JOIN / multi-table write | COUNT would count rows matched multiple times by the join, so the number would be inflated |
| No WHERE | A full-table COUNT is a full scan — exactly the shape the unbounded-write warning on execute blocks |
| WHERE too complex (very long subquery predicate) | The probe statement would be extremely long and its cost uncontrollable |
:::

With no data source bound, a picker opens and retries automatically once you choose. The probe also obeys the dialect gate: COUNT is generated for the current dialect, and a mismatch with the target fails closed rather than sending another dialect family's COUNT to that database.

### Dialect Mismatch With the Data Source

When the preview dialect and the target data source's dialect do not match (for example an Oracle-rendered SQL submitted to MySQL), the plugin **warns but does not block**: the result row carries one grey info line (no buttons) and the SQL is still submitted to the data source you picked.

This is deliberate — the dialect belongs to rendering and inference, and should not hold a veto over execution; whether the SQL is valid is answered most accurately by the target database (PostgreSQL replies `ERROR: relation "user" does not exist`, MySQL replies with a syntax error). The exception is a write or EXPLAIN where **either side's dialect is unknown** (rendered source undetermined, or the target's dialect cannot be resolved): that is not "a conflict was detected" but "no judgement is possible", so it stays fail-closed.

<GifPlayer src="/demo/dialect-gate.gif" alt="Dialect mismatch warns but does not block: the preview renders as PostgreSQL (dialect: PostgreSQL, manual — note the double-quoted FROM &quot;user&quot;); clicking Execute SQL opens a data-source picker listing the available MySQL sources, and after picking mp_demo@localhost an info row appears reading Dialect mismatch: this SQL was rendered for the manual dialect PostgreSQL while the selected data source is MySQL — execution is not blocked and the SQL is submitted to the data source you picked" />

::: details How the verdict is reached, and when it escalates to an error row (When to read: you want to know why this dialect was chosen, or the result row is red)
**The judgement is transparent**: the SQL's dialect source, confidence and candidate data-source identifiers can all be inspected on demand in the panel.

**Escalation to an error row**: in the rarer "automatic re-render failed" case the notice becomes an error row with **Switch Data Source** and **Dialect Settings**; a genuine execution error shows the database's own error row with **Locate failing statement** and **Copy error message**.
:::

### Real EXPLAIN Plan

The "EXPLAIN" button in the preview panel's button row: pick a data source, click, and the plugin wraps the SQL into an EXPLAIN statement for the current dialect and submits it to the native database console — the real plan sits side by side with the panel's static performance-rule annotations. EXPLAIN is confirmation-free, so there is no DML confirm dialog.

<GifPlayer src="/demo/explain-plan.gif" alt="Real EXPLAIN plan: click EXPLAIN in the preview panel (the mpj_demo@localhost data source is already bound), and the plugin wraps the SQL into an EXPLAIN statement submitted to the native database console; the Output tab returns the real plan table (id / select_type / table / partitions / type) side by side with the panel's static 'ORDER BY without LIMIT' rule annotation" />

| Dialect | Rendered Form | Verification |
|---------|---------------|--------------|
| MySQL / MariaDB | `EXPLAIN <sql>` (native table rows) | verified on real DB |
| PostgreSQL | `EXPLAIN (FORMAT JSON, VERBOSE) <sql>` | verified on real DB |
| KingBase | `EXPLAIN (FORMAT JSON) <sql>` | verified on real DB |
| H2 | `EXPLAIN PLAN FOR <sql>` | engine-level unit tests |
| SQLite | `EXPLAIN QUERY PLAN <sql>` | engine-level unit tests |
| OceanBase (MySQL mode) | `EXPLAIN <sql>` (text plan tree, not table rows) | community-image engine probe (OB CE 4.3.5) |
| openGauss | `EXPLAIN (FORMAT JSON) <sql>` | verified on real DB |
| GaussDB | `EXPLAIN (FORMAT JSON) <sql>` | official docs (live DB pending) |
| HighGo | `EXPLAIN (FORMAT JSON) <sql>` | community-image engine probe (V6.0.1) |
| Vastbase | `EXPLAIN (FORMAT JSON) <sql>` | community-image engine probe (A-mode) |
| Oracle | `EXPLAIN PLAN FOR <sql>` (plan goes to the session-level `PLAN_TABLE`) | verified on real DB (Free 23 / XE 11g) |
| SQL Server | `SET STATISTICS XML ON; <sql>; SET STATISTICS XML OFF` | verified on real DB (official SQL Server 2022 image) |

Like "Execute SQL", EXPLAIN requires a configured data source (Ultimate's Database tool window); without one you'll be asked to configure it first.

::: details Dialect capability matrix and "View Plan Tree" (When to read: an action is unavailable for this statement, or you want one structured plan without changing settings)
**Where Oracle / SQL Server plans land**: Oracle's plan rows go to the session-level `PLAN_TABLE` while the statement itself returns 0 rows, so the panel points you to run `SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY)` on the database side over the same connection; SQL Server returns the plan XML as an additional result set after the statement, visible in the native console's extra result tabs.

**Dialect capability matrix**: hovering the panel's meta row reveals, for the dialect this SQL was actually rendered with, whether `EXPLAIN` / `DELETE ... LIMIT` / `UPSERT` / `IDENTITY wrapper` are supported, with the reason when they are not. It is the explanation surface behind the pre-execution self-check and each action's availability: to see why an action is unavailable for a statement, look here first.

**View Plan Tree**: the last item of the result area's "More" menu runs this one Explain in the structured view — the plan tree, index advice and the comparison with the previous plan show up inside the panel, and **no setting is changed**. The menu item is always present, but text / XML-tier dialects such as Oracle and SQL Server are not hard-parsed, so clicking explains why and falls back to the native console; the same happens with no bound data source, without the Database plugin on Community editions, or while the SQL still holds unfilled `?` placeholders.
:::

#### Cross-Run Comparison and Plan History (experimental)

> Everything in this section exists only in the **structured Explain view**, which requires enabling "Render EXPLAIN structurally inside the preview panel" under SQL Preview in Settings (experimental, off by default). With it off, Explain goes straight to the native database console and there is no baseline dropdown or history comparison.

Did the plan actually change after you added an index or changed a condition? Once this session holds a previous plan for the same SQL, the view shows a "Choose a history baseline to compare (does not re-execute the SQL)" row with a baseline dropdown defaulting to "Previous execution (current session)"; it aligns the two results into a tree diff and marks cost / rows changes. Nodes are identified stably by "structural path + occurrence index among same-type siblings", so adding or removing a sibling never shifts later nodes. MySQL / MariaDB / Dameng table families and PG / KingBase / openGauss JSON families are comparable; Oracle / SQL Server text plans degrade honestly to "not comparable".

<GifPlayer src="/demo/explain-history-compare.gif" alt="Structured Explain view with a baseline dropdown: after a second Explain of the same statement, the header shows the history-baseline row and a Previous execution (current session) selector" />

By default comparison only happens within the current session. To keep plans across IDE restarts, turn on **"Keep raw EXPLAIN plans across sessions"** in the settings SQL Preview group — it is off by default because raw plans are not redacted and predicates may contain business values, credentials or keys.

::: details Isolation granularity and quotas for cross-session retention (When to read: you are enabling this switch, or a plan failed to save)
Once enabled:

- Plans are isolated by "project + stable data-source UUID + dialect + format + SQL fingerprint", so they never bleed into another database or another statement
- Table families (MySQL / MariaDB / Dameng) and JSON families (PG / KingBase / openGauss / HighGo / Vastbase / GaussDB) are stored as structured snapshots; text families (Oracle / SQLite / H2 and others) are stored as the raw plan text — **those text plans also land in local history** once this switch is on, equally unredacted
- Each history entry keeps at most 5 snapshots, 256 KiB each after serialization (over-limit saves are skipped; the currently displayed result is unaffected)
- Picking a history baseline is **read-only** and never re-executes the SQL
- Clearing preview SQL history also deletes retained plans; turning the switch off only stops new saves and deletes nothing

Save failures are reported honestly rather than pretending success: missing a stable data-source UUID or a same-project history entry degrades to "this session only"; oversized plans say they were not saved; a cleared history or deleted entry says the late result was not written.
:::

### Recent Executions

Want to see what a Wrapper chain's latest actual execution looked like? Right-click the anchor icon and choose "Recent Executions": the plugin searches the log entries captured this session for executions near that spot (same file first, lines within ±30 ranked higher) and opens a browsing dialog.

::: details Six behaviours of the browsing dialog (When to read: you are comparing several executions, or looking for a menu item)
- The **left list** reuses the SQL log panel's entry renderer directly (two-line rows, type color bar, duration and source badges identical to the log page) and supports **Ctrl / Shift multi-select**, with "N selected" in the status line
- The **right editor** shows the executable SQL with parameters restored and **is editable** — tweak a field value temporarily and copy; both the copy button and Ctrl+C take the edited text. It is always formatted (long SQL is not squeezed onto one line), and the two icon buttons above it are Format (idempotent re-layout) and Copy
- **With multiple rows selected** the right pane joins them in row order (what you see is what you copy), and Ctrl+C copies all of them at once
- **Open Preview** uses the last interacted row; double-clicking a row opens the full preview too, and the dialog stays open afterwards so you can compare several executions in a row
- The **right-click menu** carries the same six items as the SQL log page: copy timestamp (gated by the "Show timestamp" switch, grayed out when off), suppress this SQL, send to SQL → Java, send to Log → SQL, jump to Java, jump to Mapper XML (hidden when it cannot resolve). It deliberately has **no delete** — the dialog is a browsing view and never mutates the global log buffer
- The dialog is non-modal, draggable and remembers its size and position; an **empty match still opens the dialog**, with the empty state reported in the status line instead of a fleeting notification
:::

Prerequisite: log capture is on and has captured executions at that spot — see [SQL Log Tool Window](/en/features/sql-log).

### Low-Frequency Actions in the More Menu

The preview panel's button row only carries high-frequency actions; the rest live under "More". All of them act on **the SQL currently in the panel** and never modify the editor text.

::: details Full list of More-menu actions (When to read: looking for a low-frequency action)
| Action | What it does |
|---|---|
| Rollback SQL | Derive the inverse SQL for the current statement; the dialog first says how trustworthy the derivation is (see [XML Preview · Rollback SQL](/en/features/xml-preview#rollback-sql)) |
| Switch Data Source | Opens the IDE's native data source list to switch in place; the entry is always there for a dialect clash or after a failed execution |
| Import Parameters | Import values from the clipboard as JSON / CSV / `key=value` and fill them in by column name |
| Diff | Line-by-line comparison against the previous preview |
| Share | Copy as Markdown / Markdown table / executable SQL, or export an HTML report |
| Export Portable SQL | Emit the current CRUD statement plus its rollback statement, each annotated with dialect / kind / upsert form |
| Export Replay Script | See "Export Replay Script" below |
| Copy as AI Context | See "Copy as AI Context" below |
| Copy as AI Context (include table/column names) | The same, but keeps table and column names |
| Estimate Affected Rows | See "DML Impact Estimate" above |
| View Plan Tree | Runs this one Explain in the structured view (plan tree with index advice) without changing settings; see "Real EXPLAIN Plan" above |
:::

#### Export Replay Script

Export the panel's SQL as a **single directly executable `.sql` file** — parameters already filled in, statements split per dialect with a trailing semicolon added, and `BEGIN ... END` blocks or semicolons inside quotes never mis-split.

<GifPlayer src="/demo/replay-script-export.gif" alt="Export replay script: More then Export Replay Script, tick Transaction wrap (BEGIN ... COMMIT), save as .sql; reopening it shows a comment header with dialect and statement count, parameters already filled in, and a trailing semicolon per statement" />

Optionally tick "Transaction wrap (BEGIN … COMMIT)": the script then opens with the dialect's explicit transaction-start statement (MySQL `START TRANSACTION`, PG `BEGIN`, SQL Server `BEGIN TRANSACTION`) and ends with `COMMIT;`; to roll the whole batch back, change the last line to `ROLLBACK;`.

::: details Dialect limits of the transaction wrap and how masking interacts (When to read: Oracle / DM scripts, or exporting with masking on)
Oracle / DM have no reliable explicit transaction-start statement, so that option is unavailable there with the reason stated, and the script exports unchanged.

With "display and export masking" enabled, statements are masked before export and the header is marked `masked` — the script is then no longer byte-for-byte executable, which is expected.
:::

#### Copy as AI Context

Put the current SQL on the clipboard as a context block for AI. The block is a **versioned diagnostic projection**: source and dialect included, sensitive literals parameterized by the existing rules (with a mask count), plus — when this session already acquired an execution plan for this SQL — an **acquired plan summary** and the real static table/column counts. Anything unavailable or stale is **explicitly marked as missing** rather than invented.

<GifPlayer src="/demo/ai-context-copy.gif" alt="Copy as AI Context: More then Copy as AI Context produces the notification “AI context v2 copied locally (N values masked, identifiers hidden, missing items marked; no database or network access)”; the second demo uses the include-identifiers variant" />

Two exits: the default one anonymises table and column names too; **"Copy as AI Context (with identifiers)"** keeps structure and identifiers so the AI can follow the semantics, while literals are still masked and quoted content is not copied.

::: details What each exit keeps versus anonymises (When to read: pasting this context into an external AI)
Structural words (SELECT / FROM / WHERE / JOIN and so on) are always kept verbatim in either mode, while aggregate functions and keywords (COUNT / SUM / JSON / FIRST / NEXT and so on) stay anonymised.

Copying **never touches the database, the network or MCP** — the plan summary only reuses what this session already acquired, and never runs an extra EXPLAIN just to fill the block. The summary keeps only whitelisted plan nodes and numbers, without the original plan's conditions or NOTICEs.

The boundary matters: **ordinary strings that do not match a rule keep their original text** (e.g. `name = 'tom'` is not treated as sensitive), so the block makes no promise of being entirely secret-free — read it over before pasting into an external AI. It only writes the clipboard and never uploads anything.
:::

#### Export Diagnostic Report

"Copy diagnostic report (Markdown)" and "Export diagnostic report (HTML)" in the share dialog pull the information needed for troubleshooting into a single five-section report: SQL and parameters → static performance-rule findings → EXPLAIN suggestions → unbounded-write findings → rollback plan and dialect capabilities.

<GifPlayer src="/demo/diagnostic-report.gif" alt="One-click diagnostic report: More then Share then Copy diagnostic report (Markdown) yields a five-section report; choosing Export diagnostic report (HTML) instead produces a self-contained HTML file showing the same five sections in a browser" />

The HTML version is self-contained (inline styles), so you can send it to a colleague or paste it into an issue. When the IDE side cannot obtain real plan data, that section says so honestly instead of inventing content.

::: details "Review diagnostic report and give feedback": masking and consent flow (When to read: sending diagnostics to the request pool)
The share dialog has a third entry that turns the same diagnostic information into a **feedback draft** and opens the request-pool submission dialog. The draft hides SQL values, comments, parameter names and identifiers by default and attaches no parameters, paths, raw plans or files; when the quoting form is unsupported the SQL section is omitted outright, never falling back to the raw text. You can delete sections and edit the body, and it is submitted only after the destination (the public request pool) and the 16 KiB budget are stated and you **agree each time** — editing or retrying after a failure requires agreeing again.
:::

## Example

```java
LambdaQueryWrapper<DeviceInfoEntity> wrapper = new LambdaQueryWrapper<DeviceInfoEntity>()
    .eq(DeviceInfoEntity::getId, 1001L)
    .isNotNull(DeviceInfoEntity::getStationId);
```

Generated SQL:

```sql
SELECT id, station_id, share_scheme_id
FROM device_info_entity
WHERE id = 1001
    AND station_id IS NOT NULL
```

> Have a suggestion or hit an issue with this feature? [Go to the feedback pool](/en/about/feedback?category=wrapper)
