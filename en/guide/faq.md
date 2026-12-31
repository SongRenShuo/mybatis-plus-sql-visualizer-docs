---
title: "FAQ"
description: "Answers to the most common questions — missing gutter icons, IDE compatibility, executing SQL and more."
head:
  - - script
    - type: application/ld+json
    - |
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "inLanguage": "en",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "Which IDE versions are supported?",
            "acceptedAnswer": { "@type": "Answer", "text": "IntelliJ IDEA 2024.3 and above (since-build=243), compatible with the full 2024.3 / 2025.3 / 2026.2 series. Both Community and Ultimate are supported, but Execute SQL requires Ultimate plus the Database plugin." }
          },
          {
            "@type": "Question",
            "name": "Why isn't the gutter icon showing?",
            "acceptedAnswer": { "@type": "Answer", "text": "The gutter icon appears only at Wrapper chain end lines (.eq() or other terminal calls), mapper XML <select> / <update> statement lines, Java Mapper interface @Select annotation lines, Hibernate HQL call lines (multi-line + concatenation included), and JPA @Query annotation plus Repository derived method lines. If it still does not show, check Show Preview SQL Icon in Gutter in settings." }
          },
          {
            "@type": "Question",
            "name": "Why is there no SQL syntax highlighting or completion in mapper XML?",
            "acceptedAnswer": { "@type": "Answer", "text": "Highlighting (keyword / string / comment and #{} / ${} placeholder coloring) and in-statement completion are provided by this plugin itself (language injection plus a built-in highlighter) — no SQL dialect configuration is needed. If nothing shows at all, it is usually an older version (provided from 2026.10.13 onward; 2026.10.9 and earlier do not have it) or a root tag that is not <mapper> with a namespace." }
          },
          {
            "@type": "Question",
            "name": "Do I need to configure an SQL dialect to get highlighting?",
            "acceptedAnswer": { "@type": "Answer", "text": "No — highlighting and completion do not depend on SQL dialect configuration, and configuring one is only a bonus. If the editor shows SQL dialect is not configured., that is an IDE platform weak warning from Ultimate's SQL injection, not an error from this plugin; point the project at the real dialect under Settings → Languages & Frameworks → SQL Dialects if you want to clear it or use the platform's SQL features." }
          },
          {
            "@type": "Question",
            "name": "Is configuring a data source what makes XML highlighting work?",
            "acceptedAnswer": { "@type": "Answer", "text": "No. Highlighting and completion do not read the data source — you get them without one. Once configured, column completion also merges the database's real columns and comments, and JOIN diagram nodes carry real column comments. The data source is a prerequisite for execution-class features: Execute SQL and EXPLAIN both need one configured in the Database tool window (Ultimate's Database plugin)." }
          },
          {
            "@type": "Question",
            "name": "Does it support MyBatis-Plus-Join (MPJ) JOIN queries?",
            "acceptedAnswer": { "@type": "Answer", "text": "Yes. MPJLambdaWrapper and MPJQueryWrapper JOIN preview, as well as MPJ-form SQL → Java reverse conversion, are all implemented; choosing the MPJ form requires the mybatis-plus-join dependency (1.5.6+)." }
          },
          {
            "@type": "Question",
            "name": "Does findAllById get a preview?",
            "acceptedAnswer": { "@type": "Answer", "text": "Yes. findAllById expands into a primary-key IN (?, ?, ...) collection query and generates a preview like any other derived query." }
          },
          {
            "@type": "Question",
            "name": "Is there a difference between preview SQL and actual runtime SQL?",
            "acceptedAnswer": { "@type": "Answer", "text": "The preview aims to align with MP runtime semantics. Static constant inlining, the single collection placeholder, and pagination literal calculation are inherent to static evaluation — semantically equivalent, only textually different." }
          },
          {
            "@type": "Question",
            "name": "Can ? placeholders be recognized and replaced with actual values?",
            "acceptedAnswer": { "@type": "Answer", "text": "Yes. The left panel input supports comma-separated multi-value fill-in (input 1,2,3 → renders (1, 2, 3)). Replace ? Placeholders is on by default in settings; turning it off renders variables as ? too. LIKE params auto-append a percent sign and quote wrapping follows the field type." }
          },
          {
            "@type": "Question",
            "name": "EXPLAIN click fails or does nothing?",
            "acceptedAnswer": { "@type": "Answer", "text": "The most common cause is a missing data source: like Execute SQL, EXPLAIN relies on the Database tool window of IntelliJ IDEA Ultimate. Oracle registers the plan into the session-level PLAN_TABLE and the statement returns 0 rows, so query DBMS_XPLAN.DISPLAY on the database side over the same connection; SQL Server returns the plan XML in an extra result tab of the native console. Execution errors are reported inline in the panel, never as a popup." }
          },
          {
            "@type": "Question",
            "name": "SQL log not capturing SQL?",
            "acceptedAnswer": { "@type": "Answer", "text": "Start with the panel's empty-state diagnostics (enhanced-capture state and console lines scanned) — it names the next step per case. Enhanced capture (default): confirm Enhanced Capture is enabled in settings and run or debug the project once. Console channel (fallback): the log must contain Preparing: / Parameters: (the ==> Preparing: form needs Mixed prefix enabled) and parameter lines usually require TRACE level." }
          },
          {
            "@type": "Question",
            "name": "How do I track down an N+1 in MyBatis?",
            "acceptedAnswer": { "@type": "Answer", "text": "No need to count log lines by hand. Statements that read the same once ? and parameter values are stripped count as the same shape: when same-shape entries reach 3, the log panel shows an amber \"same shape (N)\" count; once one thread accumulates 5 within a 60-second sliding window, it escalates to a red \"suspected N+1\" badge — a row-by-row loop trips it, while one template spread across several threads does not raise a false alarm. Click the badge for the aggregated view: the group is filtered to that parameterized template, the top gives the count, first/last timestamps and threads involved, and each entry carries real parameters, duration and the source location that issued the call. Rerun the same scenario after the fix to confirm." }
          },
          {
            "@type": "Question",
            "name": "The gutter right-click Recent Executions item is empty?",
            "acceptedAnswer": { "@type": "Answer", "text": "Recent Executions looks up executions near that spot from logs captured this session — it requires log capture to be on and to have captured executions there before. An empty state right after a fresh session, before any SQL has run, is normal; if logs are not captured at all, follow the previous question." }
          },
          {
            "@type": "Question",
            "name": "Jump to Source in realtime logs misses — how to fix?",
            "acceptedAnswer": { "@type": "Answer", "text": "Jumps rely only on positions the plugin actually captured — there is no table-name guessing fallback. Enhanced-capture entries carry the real call stack and land precisely; console-capture logs contain no call-site info, so copy the plugin's self-contained SqlSourceInterceptor into your project and register it as a MyBatis-Plus InnerInterceptor." }
          },
          {
            "@type": "Question",
            "name": "Can the auto-opened log window be turned off for good?",
            "acceptedAnswer": { "@type": "Answer", "text": "Yes. Capturing the first SQL auto-expands the log window; once you close it manually it will not auto-open again in the current session. To turn it off for good, disable Auto-Open Window on SQL Found in settings; re-enabling the switch or restarting the IDE restores auto-open." }
          },
          {
            "@type": "Question",
            "name": "How do I copy SQL by display mode or filter by launch class?",
            "acceptedAnswer": { "@type": "Answer", "text": "One extra entry, Copy SQL (by Display Mode), sits right after the existing Copy SQL in the log and history right-click menus: its output follows the SQL display mode setting (Single Line / Keyword Wrap / Formatted, default Keyword Wrap), without display masking or the 160-character Single Line summary; the old Copy SQL and Ctrl+C always copy plain SQL. To trace SQL by origin, enable Show module#main class before the source location (off by default) to show [module#MainClass] before the source position; checking launch classes in the Filter by launch class section of the type-filter popup keeps only SQL from those launch classes and truthfully hides entries without launch-class identity. Only slow queries still filters solely by the duration threshold, and entries with abnormal endpoint network readings are excluded from Slow N." }
          },
          {
            "@type": "Question",
            "name": "Where did my SQL history go after upgrading?",
            "acceptedAnswer": { "@type": "Answer", "text": "Since v2026.9.2 the plugin's in-project data directory is renamed from .idea/mybatis-plus-sql-visualizer/ to .idea/sql-visualizer/ (history SQL and execution temp files). The rename does not migrate old data — history accumulates in the new directory. To keep old records, manually copy the .sql files under the old directory's sql-history/ into the new one." }
          },
          {
            "@type": "Question",
            "name": "Why did my SQL dialect change after upgrading?",
            "acceptedAnswer": { "@type": "Answer", "text": "Since v2026.9.18 the database dialect defaults to Auto-infer (follow the data source), and the fallback no longer hard-codes MySQL; configurations that never set a dialect manually enter inference mode automatically after upgrading (the old default was MySQL). To pin a dialect, pick one manually in settings — you can switch back to Auto-infer anytime." }
          },
          {
            "@type": "Question",
            "name": "Can SQL → Java reverse conversion generate directly compilable code?",
            "acceptedAnswer": { "@type": "Answer", "text": "Yes. Generated code is strictly based on MyBatis-Plus public APIs (local jar decompilation as the sole authority), with no fictional methods; it auto-infers entity classes and generates type-safe code in Lambda form. When no entity is found it falls back to a string-column QueryWrapper." }
          },
          {
            "@type": "Question",
            "name": "How to switch the plugin UI language?",
            "acceptedAnswer": { "@type": "Answer", "text": "Settings → Tools → SQL Visualizer → UI Language, supporting Simplified Chinese / English / Follow System. The plugin language is independent of the IDE language setting; reopen the preview dialog to apply." }
          },
          {
            "@type": "Question",
            "name": "Does it work on an intranet with no internet access?",
            "acceptedAnswer": { "@type": "Answer", "text": "Yes — core features are entirely offline: previews, parameter fill-in, reverse conversion, log restore, JOIN diagrams, formatting and CRUD generation all run locally, and the plugin reports no usage data and has no account validation. Only Check Update and Submit Feedback reach the internet, and both merely report a failure without blocking anything. For intranet deployment, pre-provision the JDBC drivers needed by Execute SQL, and a system property can repoint the update source to an intranet address." }
          },
          {
            "@type": "Question",
            "name": "Which database dialects are supported for pagination syntax?",
            "acceptedAnswer": { "@type": "Answer", "text": "15 dialects: MySQL, PostgreSQL, Oracle, SQL Server, H2, SQLite, MariaDB, DM (Dameng), KingBase, OceanBase, openGauss, GaussDB, HighGo, Vastbase, GoldenDB (ZTE). Pagination clauses and upsert conflict clauses render per dialect differences." }
          },
          {
            "@type": "Question",
            "name": "My legacy project uses iBatis 2.x — can I preview it?",
            "acceptedAnswer": { "@type": "Answer", "text": "Yes. iBatis 2.x <sqlMap> files have a dedicated rendering chain: #name# placeholders and the 14 <isXxx> condition tags render with official-engine semantics (golden-checked against iBatis 2.3.4.726), parameters are fillable, statements and Java DAO calls navigate both ways, and the editor gets highlighting and completion. MyBatis 3 <mapper> files are never misclassified." }
          },
          {
            "@type": "Question",
            "name": "Shortcut conflicts?",
            "acceptedAnswer": { "@type": "Answer", "text": "In the plugin settings page, click the Edit button next to the shortcut to re-record it. If it conflicts with another plugin, the dialog offers Use (coexist) or Force use (override). You can also change it directly in Settings → Keymap." }
          },
          {
            "@type": "Question",
            "name": "Where does the COUNT statement in a paginated preview come from?",
            "acceptedAnswer": { "@type": "Answer", "text": "It is produced by the simulate pagination interceptor, mirroring MyBatis-Plus PaginationInnerInterceptor runtime behaviour: a statement taking a Page / IPage argument gets the pagination clause appended, plus a COUNT wrapper emitted alongside it (SELECT COUNT(*) FROM (...) TOTAL). Statements with searchCount=false or a handwritten LIMIT produce only one of the two; switch the master toggle off or drop just the COUNT half with the sub-switch." }
          },
          {
            "@type": "Question",
            "name": "Can a preview show the effect of data permissions (DataPermission)?",
            "acceptedAnswer": { "@type": "Answer", "text": "Data permissions are appended dynamically by the interceptor at runtime, so a static preview cannot see them. The plugin offers two aids: a data-permission mock condition where you type a WHERE fragment that is appended to the end of SELECT / UPDATE / DELETE, and a show DataPermissionInterceptor runtime-difference hint switch that makes the preview's warning area note the statement will be rewritten at runtime." }
          },
          {
            "@type": "Question",
            "name": "Can handwritten string SQL inside JdbcTemplate be previewed?",
            "acceptedAnswer": { "@type": "Answer", "text": "Yes. Enable JdbcTemplate string-SQL preview is on by default: string SQL arguments of queryForList / update get a preview icon and can be triggered with Alt+Shift+Q; NamedParameterJdbcTemplate :name parameters are filled in." }
          },
          {
            "@type": "Question",
            "name": "Why isn't the execution plan rendered as a table inside the panel?",
            "acceptedAnswer": { "@type": "Answer", "text": "By default it goes to the native database console — structured EXPLAIN rendering inside the preview panel is an experimental feature, off by default. To render inside the panel, turn it on in settings: MySQL-family plans render as tabular rows, PostgreSQL-family as a FORMAT JSON tree with index suggestions, while other dialects and every failure path fall back to the native console. To see it once without touching the setting, click View Plan Tree in the preview panel's More menu." }
          },
          {
            "@type": "Question",
            "name": "Do I have to retype parameter values every time?",
            "acceptedAnswer": { "@type": "Answer", "text": "No. The parameter area has two preset layers: the default preset remembers the values you typed and recalls them the next time you preview the same declaring method (scoped per method), and Manage Presets lets you save several named parameter sets and switch between them. Deselect all / clear in the conditions area wipes the current conditions quickly; Select none only touches dynamic conditions that carry a boolean flag, so fixed conditions such as eq(\"status\", 1) are left alone." }
          },
          {
            "@type": "Question",
            "name": "Why is the affected-row estimate unavailable?",
            "acceptedAnswer": { "@type": "Answer", "text": "The action only works for a single UPDATE / DELETE. Unparseable statements, multiple statements, non UPDATE / DELETE, JOIN or multi-table writes, no WHERE, and overly complex WHERE clauses report the reason instead of estimating; with no data source bound, a picker opens first and the probe retries once you choose one." }
          },
          {
            "@type": "Question",
            "name": "Why does the AI context block still contain original values?",
            "acceptedAnswer": { "@type": "Answer", "text": "Copy as AI Context only masks literals that match a rule (password-like column names, ID-card or mobile-number shapes); ordinary strings keep their original text — name = 'tom' for instance is not treated as sensitive. So the block makes no promise of being entirely secret-free: read it over before pasting into an external AI. For a stricter exit, turn on Display and export masking." }
          },
          {
            "@type": "Question",
            "name": "Why isn't EXPLAIN plan history saved by default?",
            "acceptedAnswer": { "@type": "Answer", "text": "Raw execution plans are not redacted; predicates may contain business values, credentials or keys. Keep raw EXPLAIN plans across sessions is therefore off by default, which means plans are only comparable within the current session. Enabling it in settings saves plans isolated by project + data source UUID + dialect + SQL fingerprint; clearing preview history deletes them as well." }
          },
          {
            "@type": "Question",
            "name": "What to include when reporting issues?",
            "acceptedAnswer": { "@type": "Answer", "text": "Submit feedback at the Feedback Pool, and include the plugin version number (the Internal Build Number in settings supports one-click copy), the IDE version (Help → About), reproduction steps and sample code, and related logs or screenshots." }
          }
        ]
      }
---

<script setup>
import GeoFacts from '../../.vitepress/theme/components/GeoFacts.vue'
</script>

# FAQ

<GeoFacts />

## Install and visibility

Cannot find an entry point, icons missing, highlighting gone — start here.

### Which IDE versions are supported?

IntelliJ IDEA 2024.3 and above (`since-build=243`), compatible with the full 2024.3 / 2025.3 / 2026.2 series; Community and Ultimate are both supported, and "Execute SQL" needs Ultimate + Database plugin.

::: details Compatibility boundaries (When to read: trying an older IDE, or running Community only)
The minimum version is set by `since-build=243`, so the older 2023.x series will not install. Community and Ultimate are both supported; Community has every preview-class capability, and only "Execute SQL" and "EXPLAIN" depend on Ultimate's Database plugin.
:::

### Why isn't the gutter icon showing?

The icon appears only at Wrapper chain end lines, mapper XML statement lines, `@Select` annotation lines, HQL call lines (multi-line `+` concatenation included), and `@Query` plus Repository derived method lines.

::: details Icon locations and follow-up checks (When to read: the icon still does not appear at a confirmed position)

- Wrapper chain end lines (where `.eq()` or other terminal calls are)
- mapper XML `<select>` / `<update>` statement lines
- Java Mapper interface `@Select` annotation lines
- Hibernate HQL call lines (`session.createQuery(...)`) and JPA `@Query` annotation lines, Repository derived method lines

If it still does not show after confirming the cursor position, check "Show Preview SQL Icon in Gutter" in settings; the six source-group switches each control one kind of code, see [Configuration · UI & Operations](./configuration#ui-operations).
:::

### Why is there no SQL syntax highlighting or completion in mapper XML?

Highlighting (keyword / string / comment and `#{}` / `${}` placeholder coloring) and in-statement completion are **provided by this plugin itself** (language injection + a built-in highlighter) — **no SQL dialect configuration is needed**. If nothing shows at all, it is usually an older version (provided from **2026.10.13** onward) or a root tag that is not `<mapper>` with a `namespace`.

::: details Checklist when there is no highlighting or completion at all (When to read: version and root tag are confirmed, yet nothing is colored)

**5 steps, in order**

1. **Does the plugin version include it?** Mapper XML injection coloring is a recent capability — **releases 2026.10.9 and earlier do not have it**. It is provided from 2026.10.13 onward; upgrade to the latest version (then restart the IDE).
2. **Is the file recognized as a mapper?** The root tag must be `<mapper>` (with a `namespace`) — injection is enabled only when `mapper` is the root tag.
3. **Is another MyBatis plugin interfering?** With another MyBatis plugin installed (e.g. MyBatisCodeHelperPro), this plugin yields only on the **ranges the other one already occupies** (for example the `#{}` parameter placeholders); the rest of the statement stays colored.
4. **Completion depends on indexing:** candidates come from "entity classes / Mapper interfaces are resolvable", so project dependencies must be imported and indexing finished.
5. In-statement completion is triggered manually with `Ctrl+Space`.

Highlighting is governed by the **"Syntax highlighting for mapper XML (keywords + parameter placeholders)"** toggle under **UI & Operations** in settings (on by default) — if it was turned off, the whole statement goes uncolored, so confirm it first.

:::

::: details Do I need to configure an SQL dialect to get highlighting? Is a data source what makes highlighting work? (When to read: you want to clear the dialect warning or use the platform's SQL features)

**Do I need to configure an SQL dialect to get highlighting?**

No — highlighting and completion do not depend on SQL dialect configuration, and configuring one is only a bonus. If the editor shows `SQL dialect is not configured.`, that is an **IDE platform** message — a weak warning from **Ultimate's SQL injection** on the mapper XML statement text, **not an error from this plugin**. To clear it, or to use the platform's SQL features (statement parsing, object navigation, direct execution), point the project (or the mapper file's directory) at the real dialect under `Settings → Languages & Frameworks → SQL Dialects`.

**Is configuring a data source what makes XML highlighting work?**

No. Highlighting and completion do not read the data source — you get them without one. Once a data source is configured, column completion additionally merges the database's real columns and comments (see [Features · SQL Code Completion](../features/code-completion)), and JOIN diagram nodes carry real column comments. The data source itself is a prerequisite for **execution-class** features: Execute SQL and EXPLAIN both need one configured in the Database tool window (Ultimate's Database plugin).

:::

## What can be previewed

Frameworks, annotations, dialects, legacy projects — whether your code is covered.

### Does it support MyBatis-Plus-Join (MPJ) JOIN queries?

Yes. `MPJLambdaWrapper` and `MPJQueryWrapper` JOIN preview, as well as MPJ-form SQL → Java reverse conversion, are all implemented; choosing the MPJ form requires the [`mybatis-plus-join`](https://mybatis-plus-join.github.io/) (1.5.6+) dependency.

### Does `findAllById` get a preview?

Yes. `findAllById` expands into a primary-key `IN (?, ?, ...)` collection query and generates a preview like any other derived query, see [JPA / Hibernate SQL Preview](../features/jpa-preview).

### My legacy project uses iBatis 2.x — can I preview it?

Yes. iBatis 2.x `<sqlMap>` files have a dedicated rendering chain: `#name#` placeholders and the 14 `<isXxx>` condition tags render with official-engine semantics, parameters are fillable, statements and Java DAO calls navigate both ways; MyBatis 3 `<mapper>` files are never misclassified.

::: details Rendering chain semantics and editor capabilities (When to read: you want to know which engine version the rendering is checked against)
The condition tags are golden-checked against **iBatis 2.3.4.726**; parameters are toggleable, statements and Java DAO calls navigate both ways, and the editor gets highlighting and completion. See [iBatis 2.x SQL Preview & Navigation](../features/ibatis-preview).
:::

::: details The other 5 questions (When to read: one-off topics such as dialects, shortcuts, intranet, UI language)

**Which database dialects are supported for pagination syntax?**

15 dialects: MySQL / PostgreSQL / Oracle / SQL Server / H2 / SQLite / MariaDB / DM (Dameng) / KingBase / OceanBase / openGauss / GaussDB / HighGo / Vastbase / GoldenDB (ZTE). Pagination clauses and upsert conflict clauses render per dialect differences — see the [Dialect Support Matrix](../features/dialect-support) for the per-dialect shapes.

**Shortcut conflicts?**

In the plugin settings page, click the "Edit" button next to the shortcut to re-record it. If it conflicts with another plugin, the dialog offers "Use" (coexist) or "Force use" (override). You can also change it directly in `Settings → Keymap`.

**Does it work on an intranet with no internet access?**

Yes — core features are entirely offline: previews, parameter fill-in, reverse conversion, log restore, JOIN diagrams, formatting and CRUD generation all run locally, and the plugin reports no usage data and has no account validation. Only "Check Update" and "Submit Feedback" reach the internet, and both merely report a failure without blocking anything.

For intranet deployment, pre-provision the JDBC drivers needed by Execute SQL (when missing, the IDE platform downloads them online), and a system property can repoint the update source to an intranet address. See [Offline & Intranet](./offline.md).

**How to switch the plugin UI language?**

`Settings → Tools → SQL Visualizer → UI Language`. Supports Simplified Chinese / English / Follow System. The plugin language is independent of the IDE language setting; reopen the preview dialog to apply.

**Where does the COUNT statement in a paginated preview come from?**

It is produced by the "simulate pagination interceptor", mirroring `PaginationInnerInterceptor` runtime behaviour: a statement taking a `Page` / `IPage` argument gets the pagination clause **appended** (e.g. `LIMIT ?, ?`) and a COUNT wrapper **emitted alongside** it (`SELECT COUNT(*) FROM (...) TOTAL`, annotated with its origin). Statements with `searchCount=false` or a handwritten LIMIT produce only one of the two; the COUNT product sits at the bottom of the panel. The master and sub-switch ("append paginated COUNT preview") are in [Configuration · SQL Preview](./configuration#sql-preview).

**Can a preview show the effect of data permissions (DataPermission)?**

Data permissions are appended dynamically by the interceptor at runtime, so a static preview cannot see them. Type a WHERE fragment (e.g. `dept_id IN (1,2,3)`) into the "data-permission mock condition" on the settings page's "SQL Preview" tab to preview the post-permission shape, or turn on the "show DataPermissionInterceptor runtime-difference hint" switch so the warning area notes the statement will be rewritten at runtime. See [Configuration · SQL Preview](./configuration#sql-preview).

**Can handwritten string SQL inside JdbcTemplate be previewed?**

Yes. "Enable [JdbcTemplate](https://docs.spring.io/spring-framework/reference/data-access/jdbc/core.html) string-SQL preview" on the settings page's "SQL Preview" tab is on by default: string SQL arguments of `queryForList` / `update` get a preview icon and can be triggered with `Alt+Shift+Q`; `NamedParameterJdbcTemplate` `:name` parameters are filled in. See [Configuration · SQL Preview](./configuration#sql-preview).

:::

## Preview does not match

The preview differs from what actually runs, parameters are not filled in, or the plan will not render.

### Is there a difference between preview SQL and actual runtime SQL?

The preview aims to align with MP runtime semantics; the following three differences are inherent to static evaluation — semantically equivalent, only textually different:

| Difference | Description |
|------------|-------------|
| **Static Constant Inline** | Static final constants like `in(col, DicConstants.A)` are evaluated and inlined (preview `IN (1)`), runtime is `IN (?)` |
| **Collection Single Placeholder** | The runtime size of `in(col, collectionVar)` cannot be statically expanded → preview `IN (?)`; the panel input supports comma-separated fill-in |
| **Pagination Literal Calculation** | `page(new Page<>(1, 10), wrapper)` directly calculates `LIMIT 0, 10`; runtime is `LIMIT ?, ?` |

### Can `?` placeholders be recognized and replaced with actual values?

Yes. The left panel input supports comma-separated multi-value fill-in (input `1,2,3` → renders `(1, 2, 3)`); "Replace `?` Placeholders" is on by default in settings, and turning it off renders variables as `?` too.

::: details How LIKE params and quoting are handled (When to read: the quotes or percent signs look wrong after fill-in)
LIKE params auto-append a percent sign, and whether a pair of quotes is added is decided by the field type.
:::

### EXPLAIN click fails or does nothing?

The most common cause is a missing data source: "EXPLAIN" and "Execute SQL" alike rely on the Database tool window of Ultimate.

::: details Where each database puts the plan rows (When to read: the data source is configured but no plan appears)
Configure a data source there first, then retry. Execution errors are reported inline in the panel, never as a popup. Oracle registers the plan into the session-level `PLAN_TABLE` and the statement returns 0 rows, so follow the panel's hint and query `DBMS_XPLAN.DISPLAY` on the database side over the same connection; SQL Server returns the plan XML in an extra result tab of the native console.
:::

### Why isn't the execution plan rendered as a table inside the panel?

By default it goes to the native database console — "structured EXPLAIN rendering inside the preview panel" is an **experimental feature, off by default**. To render inside the panel (MySQL-family tabular rows, PostgreSQL-family FORMAT JSON tree with index suggestions) turn it on in settings; without touching settings, click "View Plan Tree" under "More" to view it once.

::: details Panel rendering switch and fallback rules (When to read: you want it on permanently, or need to know the failure paths)
Switch and fallback rules are in [Configuration · SQL Preview](./configuration#sql-preview): other dialects (TEXT / XML, not hard-parsed) and every failure path fall back to the native console, and both channels coexist. "View Plan Tree" changes no setting.
:::

::: details The other 4 questions (When to read: presets, row estimates, AI context, plan history)

**Do I have to retype parameter values every time?**

No. The parameter area has two preset layers: the **default preset** remembers the values you typed and recalls them the next time you preview the same declaring method (scoped per method, so two methods never share values; even after you edit the SQL text it falls back to that method's most recent save), and **Manage Presets** lets you save several named parameter sets (e.g. "staging sample", "boundary values") and switch between them. "Deselect all / clear" in the conditions area wipes the current conditions quickly; "Select none" only touches dynamic conditions that carry a boolean flag, so fixed conditions such as `eq("status", 1)` are left alone — tick "Fixed too" on the section header to include them.

**Why is the affected-row estimate unavailable?**

The action only works for a single UPDATE / DELETE. These shapes report the reason instead of estimating: unparseable statement, multiple statements, not UPDATE / DELETE, JOIN / multi-table write (COUNT would count rows matched several times), no WHERE (a full-table COUNT is a full scan), and WHERE too complex (very long subquery predicate, uncontrollable cost). With no data source bound, a picker opens first and the probe retries once you choose one.

**Why does the AI context block still contain original values?**

"Copy as AI Context" only masks literals that **match a rule** (password-like column names, ID-card / mobile-number shapes); ordinary strings keep their original text — `name = 'tom'` for instance is not treated as sensitive. So the block makes no promise of being entirely secret-free: read it over before pasting into an external AI. For a stricter exit, turn on "Display and export masking" or clean it up by hand. (The block is a versioned diagnostic projection: copying never touches the database or the network, and the plan summary only reuses what this session already acquired.)

**Why isn't EXPLAIN plan history saved by default?**

Raw execution plans are not redacted; predicates may contain business values, credentials or keys. "Keep raw EXPLAIN plans across sessions" is therefore off by default, which means plans are only comparable within the current session. Enabling it in settings saves plans isolated by project + data source UUID + dialect + SQL fingerprint; clearing preview history deletes them as well.

:::

## Logs

SQL not captured, jumps missing, the window opening on its own.

### SQL log not capturing SQL?

Start with the panel's empty-state diagnostics (enhanced-capture state and console lines scanned), which name the next step per case. Two channels: **enhanced capture (default)** needs "Enhanced Capture" enabled and one project run; **console channel (fallback)** needs `Preparing:` / `Parameters:` in the log and parameter lines at TRACE.

::: details Step-by-step when nothing is captured (When to read: the empty-state diagnostics are not enough)

**Enhanced capture (default channel)**

1. The master switch is off: re-enable "Enhanced Capture" in settings — it is on by default and ticking it is the consent, no extra confirmation
2. Project not run yet: enhanced capture attaches with the application process — run / debug the project once

**Console channel (the fallback when enhanced capture is unavailable)**

3. The application log must contain `Preparing:` / `Parameters:`; the `==> Preparing:` form needs "Mixed prefix" enabled in settings
4. Parameter lines may be blocked by the log level — usually TRACE is required
5. Check whether lines were hit by the "Remove Lines Containing" filter rule
6. Confirm the log goes to the run console (not a separate log file)

For the root cause of "logs only show `?` placeholders" and how the options compare, see [Turning the ? marks in MyBatis logs into real parameters](./mybatis-log-params.md); if you would rather not add the p6spy proxy driver, see [Seeing complete SQL with real parameters without p6spy](./without-p6spy.md).

:::

### "Jump to Source" in realtime logs misses — how to fix?

Jumps rely only on the positions the plugin actually captured — there is no table-name guessing fallback. Enhanced-capture entries carry the real call stack and land precisely; console-capture logs contain no call-site info, so copy the plugin's `SqlSourceInterceptor` and register it as an MP `InnerInterceptor`.

::: details Full steps for registering SqlSourceInterceptor (When to read: console-captured logs land outside your business code)
The file lives at `docs/instrumentation/SqlSourceInterceptor.kt` in the plugin repository; copy it into your project and register it as a MyBatis-Plus `InnerInterceptor` for a precise landing. Without it, nothing else is affected. See [Features · Jump to Source](../features/sql-log#jump-to-source).
:::

::: details The other 4 questions (When to read: N+1, Recent Executions, auto-open, copy and filters)

**How do I track down an N+1 in MyBatis?**

No need to count log lines by hand. Statements that read the same once `?` and the parameter values are stripped count as the same shape: when same-shape entries reach 3, the log panel first shows an amber "same shape (N)" count; once one thread accumulates 5 within a 60-second sliding window, it escalates to a red "suspected N+1" badge — a row-by-row loop trips it, while one template spread across several threads does not raise a false alarm.

Click the badge to open the aggregated view: the list filters down to that parameterised template, a summary line above reports the entry count, first/last timestamps and the threads involved, and each entry carries its real parameters, duration and the source location that issued the call. Rerun the same scenario after the fix to confirm. For how the decision is made, see [SQL Log Tool Window · The suspected N+1 badge](../features/sql-log#the-suspected-n-1-badge).

**The gutter right-click "Recent Executions" item is empty?**

"Recent Executions" looks up executions near that spot from logs captured this session — it requires log capture to be on and to have captured executions at that spot before.

An empty state right after a fresh session start, before any SQL has run, is normal. If logs are not captured at all, go through the steps in the previous section.

**Can the auto-opened log window be turned off for good?**

Yes. "Auto-Open Window on SQL Found" is on by default: capturing the first SQL auto-expands the log window. Once you close it manually, it will not auto-open again in the current session. To turn it off for good, disable "Auto-Open Window on SQL Found" in settings; re-enabling the switch or restarting the IDE restores auto-open.

**How do I copy SQL by display mode or filter by launch class?**

One extra entry, "Copy SQL (by Display Mode)", sits right after the existing "Copy SQL" in the log and history right-click menus: its output follows the "SQL display mode" setting (Single Line / Keyword Wrap / Formatted, default Keyword Wrap), without display masking or the 160-character Single Line summary; the old "Copy SQL" and Ctrl+C always copy plain SQL. See [SQL Log · Copy SQL (by Display Mode)](../features/sql-log#copy-sql-by-display-mode).

To trace SQL by origin, enable "Show module#main class before the source location" (off by default), which shows `[module#MainClass]` **before** the source position; the type-filter popup's "Filter by launch class" section keeps only SQL from the checked launch classes and truthfully hides entries without launch-class identity. "Only slow queries" still filters solely by the duration threshold, and entries with abnormal endpoint network readings are excluded from "Slow N" with an orange "[network link {0}ms]" / "[network probe timeout]" badge. See [SQL Log · Launch Identity & Filtering by Launch Class](../features/sql-log#launch-identity-filtering-by-launch-class).

:::

## Upgrades and feedback

Where your data and dialect went after upgrading, and how to report an issue.

### Where did my SQL history go after upgrading?

Since v2026.9.2 the plugin's in-project data directory is renamed from `.idea/mybatis-plus-sql-visualizer/` to `.idea/sql-visualizer/` (history SQL and temp files), with no migration — history accumulates in the new directory.

::: details Keeping the old records from before the upgrade (When to read: you want last version's history SQL back)
Manually copy the `.sql` files under the old directory's `sql-history/` into the new one; the directory's origin and cleanup entries are in [Configuration · Data Directory](./configuration#data-directory).
:::

### Can SQL → Java reverse conversion generate directly compilable code?

Yes. Generated code is strictly based on MyBatis-Plus public APIs (local jar decompilation as the sole authority), with no fictional methods; it auto-infers entity classes and generates type-safe code in Lambda form.

::: details When it falls back to a string-column QueryWrapper (When to read: the output is not in Lambda form)
When no entity class is found it falls back to a string-column `QueryWrapper`.
:::

::: details The other 2 questions (When to read: the dialect changed after upgrading, or you want to report an issue)

**Why did my SQL dialect change after upgrading?**

Since v2026.9.18 the database dialect defaults to "Auto-infer (follow the data source)", and the fallback no longer hard-codes MySQL; configurations that never set a dialect manually enter inference mode automatically after upgrading (the old default was MySQL). To pin a dialect, pick one manually in settings — you can switch back to "Auto-infer" anytime. Inference rules and the "open dialect settings" hint are in [Configuration · SQL Preview](./configuration#sql-preview).

**What to include when reporting issues?**

Please submit feedback at the [Feedback Pool](https://sql-visualizer.jvtools.cn/en/about/feedback). Suggested attachments:

- Plugin version number (the "Internal Build Number" in settings supports one-click copy)
- IDE version (`Help → About`)
- Reproduction steps and sample code
- Related logs or screenshots

:::
