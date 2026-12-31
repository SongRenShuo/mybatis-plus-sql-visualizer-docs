---
title: "MyBatis XML Dynamic SQL Preview (foreach / if / choose)"
description: 'MyBatis mapper XML dynamic SQL preview: if / foreach / choose rendered per MyBatis semantics, OGNL conditions toggleable, MBG Example restored from call sites.'
---

<script setup>
import GeoFacts from '../../.vitepress/theme/components/GeoFacts.vue'
</script>

# XML / HQL Dynamic SQL Preview

<GifPlayer src="/demo/xml-preview.gif" alt="XML Dynamic SQL Preview Demo" />

<GeoFacts />

Dynamic SQL in mapper XML (foreach / if / choose) renders into executable SQL per MyBatis semantics, with OGNL conditions toggleable in the panel; Hibernate HQL and JPA JPQL are supported too.

## Trigger Method

Gutter icon at `<select>` / `<update>` / `<delete>` / `<insert>` lines in mapper XML. Click to preview.

Mapper XMLs from in-house frameworks (root element name not fixed, SQL written inside custom tags as CDATA or text — RFListPage and the like) preview as well: once the first text segment of a leaf tag starts with SELECT / INSERT / UPDATE / DELETE / WITH / REPLACE, the gutter icon appears, with no reliance on tag or root element names.

In-house `<pages>` `<datasource>` is covered too: when recognized as HQL it goes through the conversion pipeline, and the panel offers read-only "Source: HQL (converted)" and "Original" tabs.

::: details In-house HQL pipeline, carriers and language detection (When to read: your in-house XML isn't recognized, or the source language is misjudged)
- **Pipeline**: entity name → table, property path → column, JOIN secondary-table entity mapping, named / positional parameter extraction, with framework placeholders (e.g. `#{SESSION_BASE_ORGAN}`) preprocessed into named parameters
- **Language detection**: automatic by default (based on the entityClass-to-root-identifier relationship); the settings' "In-house framework datasource language" can pin it to SQL-only or HQL-only
- **Generic XML carriers**: when the carrier tag or an ancestor carries `type="hql"` / `"jpql"`, the same pipeline handles it (alias-scoped property-to-column mapping applies as usual); if the entity can't be resolved or conversion fails it falls back to showing the original text
- **Master switch**: "Detect SQL embedded in generic XML (leaf tag text/CDATA)" under Interface & actions, on by default
:::

## Mapper Two-Way Navigation

There are five navigation entry points between mapper XML and the Mapper interface, each with its own icon (on by default, governed by the gutter master switch and the "mapper XML statements" group switch):

| Location | Icon | Jumps to |
|----------|------|----------|
| XML statement line (`select` / `insert` / `update` / `delete`) | Navigation arrow | The matching interface method |
| `<mapper namespace="...">` root tag line | "Jump to Mapper interface" | The interface class itself, even when it has no methods at all |
| Interface method line | Navigation arrow | The matching XML statement |
| Interface declaration line | "Class → its XML root tag" | The mapper XML root tag |
| Line calling a Mapper interface method from a Service (one level up) | Navigation arrow (off by default) | The matching XML statement, caret on the statement `id`; see [Preview and navigation icons at call sites](#preview-and-navigation-icons-at-call-sites-one-level-up) below |

Targets are resolved by `namespace` + tag `id`; when resolution fails no icon is shown — the plugin never guesses a same-named method as a fallback.

Navigation is also wired into IDEA's native entries: Ctrl+B / Ctrl+Click jumps both ways between interface methods and XML statements, and Ctrl+Alt+Home pops up the "related symbols" chooser.

The keys are owned by platform actions, so rebinding in the Keymap follows automatically; the root-tag and class-name icons honour both entries too.

<GifPlayer src="/demo/mapper-nav-jump.gif" alt="Mapper two-way navigation: in UserMapper.xml, clicking the navigation icon on the selectUserListByXml statement line jumps to the matching selectUserListByXml method in the UserMapper interface; clicking the icon on that interface method line jumps back to the XML statement" />

::: details Source-navigation resolution and fallbacks (When to read: an icon points wrong, is missing, or you want to know how fast it is)
**Index**: resolution runs on a custom IDE index — icons appear within milliseconds even in large projects and don't slow down with project size; while the index warms up no icon is shown and it fills in once ready rather than flashing away — a statement confirmed to exist in this session stays put even if the index wobbles.

**Match and landing**: the criterion is that both `namespace` and statement `id` line up; jumping to XML puts the caret on the statement `id` attribute, jumping to a method puts it on the method name.

**Withdrawal**: once a method is deleted or the namespace is renamed, the icon is withdrawn immediately instead of lingering on a dead target.
:::

### Preview and navigation icons at call sites (one level up)

One level further up: a Service call line like `this.baseMapper.selectUserListByXml(...)` now shows the SQL and jumps to the XML. Both toggles sit under UI and Actions in Settings, are **off by default**, and call sites do not take part in the peer-plugin yield.

![The two icons left of line 257 in a Service call line: SQL preview (purple magnifier) on the left, navigation (red arrow) on the right](/demo/callsite-icons.webp)

![Preview at the call site: clicking the left icon opens the SQL preview, whose header echoes the statement id used for resolution, followed by dynamic conditions, the parameter table and the fully rendered SQL](/demo/callsite-preview.webp)

![Navigation at the call site: clicking the right icon lands on the selectUserListByXml statement at line 25 of UserMapper.xml, caret on the id attribute](/demo/callsite-jump.webp)

![Settings → UI and Actions: the two call-site toggles are outlined in red](/demo/settings-callsite-icons.webp)

::: details What each toggle covers, and why they start off (When to read: an icon is missing, or it points at a statement you did not expect)
- **"Also show navigation icons at call sites (one level up)"**: the call line gains the navigation arrow, landing on the XML statement with the caret on its `id`
- **"Also show preview icons at call sites (one level up)"**: previously covering only iBatis call lines and HQL forwarded through a helper, this version extends it to MyBatis Mapper call lines
- **Why off by default**: the lookup does one more method resolution than clicking at the definition site, and that index cost should not be paid by default in a very large project
- **One level only**: in `a() → b() → baseMapper.xxx()` only the line calling the mapper method directly gets an icon; with several `databaseId` variants the icon is ambiguous, so clicking lets the chooser decide
:::

::: details Method-line preview in detail (When to read: rendering scope, annotation SQL, variant targeting, or a missing icon)
- **Rendering scope**: the parameter table, `<include>` and `${}` injection behave exactly as when clicking an XML statement line — the same renderer
- **Variant targeting**: clicking an XML statement line also locates it by `id + databaseId`; whichever variant you select is the one rendered, and the meta row echoes the variant name
- **Annotation SQL is method-scoped**: with the caret on a declaration like `int createDemoTable();` (annotation on the previous line) it previews that method's own `@Select` / `@Update`; the file-level list remains the fallback when the caret sits in blank class-body space
- **Which parameters get an icon**: a Wrapper parameter on a body-less interface or abstract method is only the `${ew.customSqlSegment}` placeholder, not a previewable chain start, so the parameter name carries no icon; parameters of implementation classes and interface `default` methods (which have a body) keep theirs
:::

### SQL preview on interface method lines

Besides the navigation arrow, an interface method line carries an SQL preview icon, served by the same renderer as XML statement lines:

- Click the icon, or put the caret on the method name / parameters / return type and press `Alt+Shift+Q` (the context menu is the same entry), to preview the XML statement that method is bound to
- Methods with no XML statement (including MyBatis-Plus built-in CRUD) show no icon and nothing is guessed
- When yielding to a peer plugin only navigation yields and preview stays, so with only MyBatisCodeHelperPro installed the line is no longer empty

::: details Coexisting with peer navigation plugins (When to read: you have MyBatisCodeHelperPro / MyBatisX / MyBatisPlus or similar installed)
**Yield scope**: a peer draws its own arrow on the same line, so this plugin **yields** its navigation icons by default, covering both sides (XML statement lines, interface method lines, and the root-tag and class-name icons likewise). The setting "Yield XML and Mapper navigation icons when a peer MyBatis navigation plugin is present" is on by default; turn it off to keep this plugin's icons even when the peer is present.

**Capability boundary**: on the XML side all three peers draw arrows; on the Java side MyBatisX and MyBatisPlus draw them (anchored on the method name), while MyBatisCodeHelperPro's UAST arrow does not materialise on current platforms — with only that one installed the Java method line genuinely ends up empty after yielding, and the preview icon is still there. Other gutters are unaffected; the yield gate only applies to MyBatis mapper files, so iBatis arrows always show (see [iBatis 2.x SQL Preview & Navigation](./ibatis-preview)).
:::

## Supported Dynamic Tags

| Tag | Description |
|-----|-------------|
| `<if>` | Conditional rendering, test expressions toggleable in panel |
| `<choose>` / `<when>` / `<otherwise>` | Branch selection |
| `<where>` | Smart WHERE concatenation (strips AND/OR) |
| `<set>` | Smart SET concatenation (strips commas) |
| `<foreach>` | Collection iteration, values editable in panel |
| `<bind>` | Variable binding |
| `<sql>` + `<include>` | SQL fragment reuse, fully-qualified cross-namespace refid supported |
| `<trim>` | Custom trimming |
| `<selectKey>` | Primary-key retrieval sub-statement: as a direct child of `<insert>` / `<update>` the preview renders only the main statement and states when the sub-statement runs (before / after); in a position the DTD forbids, such as inside `<sql>`, it warns that the real engine fails to load the whole mapper and tells you to move it back |

::: details Example: one `<if>` before and after rendering (When to read: you want to compare tag source with output)

```xml
<select id="selectActive" resultType="User">
    SELECT * FROM user
    <where>
        <if test="name != null and name != ''">
            AND name LIKE #{name}
        </if>
        <if test="status != null">
            AND status = #{status}
        </if>
    </where>
    ORDER BY create_time DESC
</select>
```

Rendered result (name toggled on, status off):

```sql
SELECT * FROM user
WHERE name LIKE ?
ORDER BY create_time DESC
```
:::

### Cross-Namespace Includes

A fully-qualified `refid="other.namespace.fragmentId"` expands across files — the preview finds the mapper file whose namespace matches and merges the `<sql id>` fragment content in at the reference site.

Dynamic tags inside the fragment (`<if>` / `<foreach>`) render as usual, and `${}` dynamic refids, property substitution and cycle detection all apply.

::: details Cross-namespace include warnings and indexing (When to read: a fragment did not expand, a warning is unclear, or the fragment uses constants)
**Warnings**: when the target can't be resolved the preview continues and the warning names the concrete reason — no mapper file for the namespace / no such fragment under that namespace / the same fragment id declared in multiple files (ambiguous, differences reported as-is); bare ids still resolve within the current file only.

**Indexing and constants**: fragment lookup goes through the IDE index by namespace, so editing a shared fragment takes effect on the very next preview; `@Constant@` values inside fragments resolve too (previously they evaluated to empty), including constants declared on a superclass or interface via the `@Subclass@constant` form.
:::

## Editor & Expression Support

### Mapper XML Editing Support

Beyond previewing, the plugin injects a set of capabilities into the mapper XML **editor itself**:

- **Syntax coloring**: statement text is colored per SQL syntax, `#{}` / `${}` placeholders get their own color plus a background tint, and `test` / `value` expressions are colored too
- **Typing and completion**: typing `#` / `$` auto-closes `{}`; completion covers tag attribute values, resultMap `column` names and `mybatis-config.xml`
- **Reference navigation**: `<include refid>`, resultMap references and the like jump between definition and usages
- **Dynamic tag folding**: `<if>` / `<where>` and other tags fold along the statement structure

<GifPlayer src="/demo/xml-editing-support.gif" alt="Mapper XML editing support: typing # at the end of a line inside &lt;where&gt;&lt;if&gt; in UserMapper.xml auto-closes {} with the caret between # and }; continuing with a parameter name and a comma and invoking completion lists candidates annotated with their Chinese comments; Esc dismisses and undo restores" />

::: details Coloring layers, completion coverage and yielding (When to read: colors look wrong, or you want to know how deep completion goes)
**Four coloring layers**: keywords / table names / columns / operators in distinct colors; `#{}` and `${}` colored differently with a background tint; fine-grained OGNL inside `${}` and attribute values; `test` / `value` expressions likewise. Colors are customizable in the plugin's color settings page.

**Completion coverage**: `#{}` completes `jdbcType` / `javaType` / `typeHandler`; tag attribute values complete across the board; resultMap `column` attributes complete with column names.

**Coexisting with other SQL coloring plugins**: yielding is judged per **injection region** — only the regions the other plugin actually colors are given up, never the whole file.
:::

### OGNL Expression Panel

<GifPlayer src="/demo/xml-ognl.gif" alt="OGNL expression panel: condition lines carry their evaluated result (true / false), and toggling one off narrows WHERE in real time" />

OGNL expressions in dynamic conditions (e.g. `name != null and name != ''`) can be toggled in the left panel, with SQL updating in real time.

When an `if` test fails to evaluate it is no longer silently expanded as true — a visible error is recorded ("expanded as true; override with the panel toggle"), putting the divergence between preview and runtime on the table.

::: details Expression annotations (When to read: a dimmed annotation appears on a condition line)
Test expressions beyond the restricted OGNL surface get a dimmed annotation on the condition line: syntax outside the subset (ternaries, static method calls, `new`, etc.) is marked "unsupported expression form", while resolvable syntax containing runtime-degraded calls is marked "contains runtime-degraded calls"; hover for the concrete reason. Common shapes like `list.size()` and `isEmpty()` are never flagged — annotations are hints only, and neither expansion behavior nor toggle semantics change.
:::

## Parameter Panel

Parameters are typed by signature into categories, and input rows show matching placeholder hints:

| Category | Placeholder hint |
|---------|---------|
| Number | `42` |
| Temporal | `2026-01-01 12:00:00` |
| Collection | `[1, 2, 3]` |
| Object | `{"id": 1}` |

Collection parameters split into multiple values by signature: for a direct `IN (#{taskTypeList})` written without `<foreach>`, typing `PI,WP` renders `IN ('PI', 'WP')` instead of one lump value.

The `<foreach>` value box carries the same embedded list icon for the multi-value dialog (see [Wrapper → SQL Preview · Multi-value input and collection literal expansion](/en/features/wrapper-preview#multi-value-input-and-collection-literal-expansion)).

The "Empty parameter fill strategy" radio under "SQL Preview" in settings (Placeholder `?` (default) / NULL literal / empty string) decides what a parameter row yields when left empty.

The default keeps the `?` as a to-be-filled hint — NULL silently filters rows away (e.g. `amount >= NULL` never matches); switch to the other two when you need directly executable SQL.

::: details Type recognition boundaries (When to read: a warning shows up or a mock value looks wrong)
- **Invalid input**: an invalid number or temporal value gets a dimmed warning at the end of the row — a hint, not a gate; the value still goes into the SQL as typed
- **Mock dispatch**: `BigInteger` counts as a number and `UUID` as text; a parameter whose type can't be recognized gets a one-time notice before Execute / EXPLAIN (preview itself is not blocked)
- **Quoting and IN shapes**: quoting follows the element kind (`List<String>` quoted, `List<Long>` bare), and newlines or extra spaces between `IN` and `(` are still recognized as an IN shape
:::

### MBG Example: conditions restored from call sites

MBG Example conditions are assembled into the `Example` object at runtime on the Java side, leaving only a `${criterion.condition}` placeholder in the XML — previewing it directly yields a broken skeleton. The recognition surface covers statements whose `parameterType` ends with Example.

The panel works backwards from the method's **call site**: it finds the example variable passed in and walks the `and*` / `or*` calls in the same method body, reading the constants handed to `addCriterion`.

The placeholder therefore turns into a real column name and operator. Left-panel rows are generated from the condition text, named after the condition itself (e.g. `staff_login LIKE value`, `create_time between start/end`), with range conditions split into start-value and end-value cells.

::: details Resolution boundaries and container value boxes (When to read: conditions are missing, a container box won't edit, or the skeleton looks odd)
- **Resolution boundaries**: only conditions of the Example actually passed as the argument are collected; conditions opened by `example.or()` are grouped per Criteria and joined with `or`; when no call site can be found or the method body has no addCriterion constants it falls back to the plain skeleton without raising an error
- **Read-only containers**: value boxes of `oredCriteria` / `criteria.criteria` are read-only — fill values through the condition-named rows above; collections of restored element objects don't echo historical values and show "N restored" instead
- **In-row behaviour**: "Clear" reclaims seeded expansion keys; value boxes of branches not expanded this round show a dimmed "not expanded this round"
:::

## Execution Guards

- **Unbounded-write findings list**: the UPDATE / DELETE confirmation lists findings when static analysis hits unbounded-write patterns — full-table without WHERE, always-true conditions (`1=1` etc.), bare-wildcard `LIKE '%'`
- **Execution timeout**: the "Execution timeout" setting (seconds, default 30, 0 = unlimited) cancels the statement before reporting the error
- **Error localization**: errors are enriched with SQLState / driver error codes and the reported position, and "Locate failing statement" jumps to that statement's start line in the preview source
- **Diagnosable failures**: when the temporary SQL file can't get a PSI, the failure row states the reason and carries two retry entries
- **Disconnected DDL probing**: when the connection drops during a CREATE-type DDL, the plugin probes in the background whether the object now exists and reports honestly
- **Multi-statement confirmation**: one-click execution of Log → SQL output runs a single statement directly, while multiple statements pop a candidate-selection overlay
- **`\G` suffix stripping**: a MySQL CLI `\G` suffix (e.g. `SELECT 1\G`) is stripped before execution; non-MySQL data sources are never stripped
- **Sessions & data sources**: multiple same-named data sources no longer silently pick the first one, and last-used memory matches by UUID exactly; shared consoles are identity-probed before reuse

::: details Execution-guard details (When to read: you want the exact wording or trigger of a guard, or a multi-statement split goes wrong)
Stored-procedure scripts with custom delimiters (`DELIMITER $$`) are collected per delimiter instead of being split at every top-level `;`; IME-stray full-width parentheses (`（` / `）`) count on the same depth stack as half-width ones, so mixed-pair statements are no longer split or merged with the statements after them. `\G` stripping leaves comments and string literals untouched, and history keeps the original text.
- **No findings** leaves the confirmation text unchanged; hits are listed without blocking execution
- **Timeout** keeps hung queries out of a permanent loading state
- **Diagnosable failures**: the two entries are "retry with project-root location" (writes the temp file under the project root `.sql-visualizer/`, which ships its own `.gitignore`) and "open file type settings"; changes to exclusion / ignore settings take effect on the very next execution
- **Disconnected DDL probing** reports "exists" / "not detected" honestly — "couldn't check" is never dressed up as "didn't take effect"
- **Sessions & data sources**: renames don't break last-used memory, and shared consoles are identity-probed before reuse
**Quick-template failure**: The failure message carries the current database and data source (e.g. `[当前库=mpj_demo, 数据源=mpj_demo@localhost, 数据源默认库=mpj_demo]`), which tells you whether to switch database or table. The balloon offers "Locate error statement" and "Copy error message", the same actions the preview panel's Execute SQL failure provides.
:::

### ${} Direct-Substitution Banner & Execution Confirmation

- When a preview contains `${}` raw substitution, a dismissible non-modal banner appears at the top ("preview contains N ${} direct substitutions — the text is not escaped, mind the SQL injection surface"); once dismissed it stays dismissed for the IDE session
- "Execute SQL" and "EXPLAIN" pop a confirmation first, noting that raw segments are filled with mock values — choosing No aborts; after confirming once the same panel won't ask again
- Copying executable SQL doesn't prompt; the output instead carries a `-- contains ${} raw segments (mock values)` header comment so the risk travels with the artifact
- When the output still holds `${}` segments that couldn't be resolved, they are marked with double-brace placeholders as-is, and the header comment becomes a counted notice:

  ```sql
  -- contains N unresolved ${} placeholders shown as {{...}}; replace them before executing
  ```

  The share panel's copy chain is wired the same way.

<GifPlayer src="/demo/xml-exec-guard.gif" alt="Previewing a statement with ${} direct substitution: a banner appears at the top of the panel reading 'preview contains 1 ${} direct substitution — the text is not escaped, mind the SQL injection surface' with a close button on its right, and ORDER BY ${orderBy} in the SQL renders with a mock value as ORDER BY 1; clicking Execute SQL first pops the confirmation gate 'SQL contains ${} raw segments (currently filled with mock values); confirm the values are trustworthy before executing. Continue? Yes / No', and No aborts" />

### Render Annotations & Degradation Banners

- In vertical layout, each UPDATE SET item gets a trailing "column (new) = expression" annotation, making old-vs-new comparison easier
- For multi-column dynamic INSERT, the preview labels each VALUES expression / SELECT projection with inlay hints showing the target column name, so column-value misalignment is visible at a glance
- When the output turns into a full-table DELETE / UPDATE without WHERE, a "full-table write risk" banner appears at the top of the preview, taking priority over ordinary render warnings
- The preview panel and the Log → SQL panel embed non-modal degradation banners saying which part wasn't restored, why, and what you can do; with several warnings the count is put first and only the first message is kept as a summary (cut past 60 characters) — hover to read every message in full
- XML entities in the statement (`&gt;` / `&lt;` / `&apos;` / `&amp;`) are restored to the characters themselves in the preview
- Static performance advice and the "Copy diagnostics" button behave the same on every preview chain — see [Wrapper → SQL Preview · Static Performance Advice](/en/features/wrapper-preview#static-performance-advice)

### SQL Quick Templates

Select text in a mapper XML or the preview editor and use the "SQL quick templates" context-menu group to run EXPLAIN / COUNT / a 10-row sample in one click, going through the native Database console chain; the three actions ship without default shortcuts — bind your own in Settings > Keymap or the plugin's "Shortcuts" section.

<GifPlayer src="/demo/sql-snippets.gif" alt="With the caret on the table name car_device_info in schema.sql, the last context-menu group 'SQL quick templates' expands into EXPLAIN / COUNT / 10-row sample; picking one opens the native Database console and runs the generated statement" />

The selected text is used **verbatim as the table name** (no identifier validation, and no check of which database it belongs to) — selecting a fragment works too, but if the table is not in the **currently bound database** the execution fails.

## Rollback SQL

<GifPlayer src="/demo/xml-preview-rollback.gif" alt="Rollback SQL demo" />

"Rollback SQL" (the first item in the preview panel's "More" menu) derives inverse SQL for the current statement; the dialog states up front whether that derivation can be trusted, then shows the output to copy.

### INSERT: Auto-Generated Rollback

INSERT is the only statement type that gets an automatic rollback: each VALUES row yields `DELETE FROM table WHERE …` with an equality predicate on every column of that row (`NULL` renders as `IS NULL`).

The plugin reads no database metadata, so it has no primary key and the predicate is the whole row — which can match more than one row. The dialog warns about that and offers a `SELECT COUNT(*) FROM table WHERE …` check; unfilled `?` placeholders are flagged separately.

INSERTs without a column list, INSERT … SELECT and upserts are refused outright.

### UPDATE / DELETE: Generated from Pasted Query Results

UPDATE and DELETE get no automatic rollback — the plugin has only the SQL text, never the pre-execution values (no before-image), so a derived statement would also wipe out later changes by others. The dialog explains why, points to recovery paths, and offers a snapshot query `SELECT * FROM table [WHERE original WHERE]`:

1. Click "Run snapshot query" — it goes through the read-only side channel (**it does not touch the shared console and does not replace the SQL you are looking at**), and the result table shows up right in the dialog
2. The result is filled in and the rollback statement is **generated immediately**: a DELETE original becomes an INSERT backfilling every column, an UPDATE original becomes a reverse UPDATE that also puts the written new values into the WHERE clause as an optimistic-lock check
3. To hand-tune it, switch to the **Text** view, edit, then click "Generate rollback from pasted result"

The snapshot result supports **table / text dual view** switching.

<GifPlayer src="/demo/rollback-snapshot-dual.gif" alt="UPDATE rollback dialog: it explains the original values are unknowable and offers a snapshot query; clicking Run snapshot query shows the result grid (1 row × 13 columns) in place and generates the reverse UPDATE rollback statement immediately; then the Text view is opened to show the hand-editable statement" />

::: details Dialog wording, recovery paths and the snapshot side channel (When to read: you want the exact warning text, or the snapshot query won't run)
- **Reason wording**: "UPDATE cannot be auto-rolled back: original values are unknowable." / "DELETE cannot be auto-rolled back: the deleted data is unknowable."
- **Recovery paths**: binlog, flashback or backup restore; it only rolls back while the database still holds the written state
- **Side channel**: the snapshot query always goes through the read-only side channel and never replaces the SQL in the preview editor; with no data source bound a picker opens and the query retries once you choose one
- **Dialect mismatch**: re-render for the target dialect and retry, or switch to another data source
**What the snapshot table can do**: Table view supports sorting by clicking a column header, dragging column widths, "fit columns" in one click, copying a cell / row / column / everything from the context menu, and taking the TSV away with `Ctrl+C`; on Ultimate you can additionally "Open in CSV Editor", which sends the snapshot into the IDE's native CSV table (on Community it opens as a text editor).
:::

Primary-key columns can be filled comma-separated in the input box and apply to UPDATE originals: fill them to locate rows by primary key, leave them empty to mirror the whole old row. Rows or statement volume beyond the limits are truncated with a notice, and "Execute rollback" and "Copy" stay disabled until something has been generated.

::: details Primary-key matching and other statements (When to read: a supplied primary key reports no matching column, or a statement can't open the dialog)
- **Identifier normalisation**: `id` / `"id"` / `` `id` `` / `[id]` are equivalent; table-qualified `t.id` / `"t"."id"` / `[dbo].[t].[id]` work too — only the column part after the last unquoted dot is compared, case-insensitively
- **When nothing matches**: the warning says "primary key columns … not matched in the statement columns" and notes the predicate is a **full-row** one that may match multiple rows, attaching a COUNT self-check
- **Other statements**: SELECT, MERGE, DDL and so on don't open the dialog at all — they get a message box explaining why
- **Multi-statement judgement**: if any statement is not derivable, no partial rollback is produced — a half rollback is more dangerous than none
:::

## HQL / JPQL Preview

Hibernate HQL and JPA JPQL preview statically too, with entries as gutter icons on the left of Java source lines:

| Entry | Location |
|-------|----------|
| Hibernate HQL calls (`session.createQuery(hql)` etc.) | The HQL string line |
| `@Query("...")` annotations (JPQL, incl. `@Modifying` DML) | The annotation line |
| JPA Repository derived methods and CRUD methods | Method declaration / call line |

HQL strings split across lines with `+` or concatenated via chained assignments are recognized as well; `@NamedQuery`, JPA CriteriaQuery chains, custom DAO HQL query methods and `.hbm.xml` mapped entities trigger previews too.

For the full trigger surface and capability set (Repository CRUD write paths, derived queries, Specification, QueryByExample, pagination & sorting), see [JPA / Hibernate SQL Preview](/en/features/jpa-preview).

### SELECT Entity Alias Expansion

In HQL, `SELECT u` means "fetch the whole entity `u`", but emitting it verbatim makes MySQL fail with `[1054] Unknown column 'u' in 'field list'`; the plugin expands bare entity aliases into the column list automatically:

```sql
-- HQL: SELECT u FROM User u WHERE u.status = 1
-- After expansion:
SELECT u.id, u.name, u.status, ... FROM user u WHERE u.status = 1
```

Expansion rules: only bare aliases registered in FROM / JOIN are expanded (DELETE / DISTINCT / subqueries / aggregates / explicit column lists are untouched); when the query has no SELECT clause the column list is added automatically; falls back to `alias.*` when a JOIN side table or entity metadata is missing.

> Have a suggestion or hit an issue with this feature? [Go to the feedback pool](/en/about/feedback?category=xml)
