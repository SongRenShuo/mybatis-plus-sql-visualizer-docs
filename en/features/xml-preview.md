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

Complete preview of dynamic SQL in mapper XML — the stitched result of dynamic tags (foreach / if / choose) is rendered per MyBatis semantics, with OGNL expression toggles. Hibernate HQL and JPA JPQL previews are supported as well (see below).

## Trigger Method

Gutter icon at `<select>` / `<update>` / `<delete>` / `<insert>` lines in mapper XML. Click to preview.

Mapper XMLs from in-house frameworks (root element name not fixed, SQL written inside custom tags as CDATA or text — RFListPage and the like) preview as well: once the first text segment of a leaf tag starts with SELECT / INSERT / UPDATE / DELETE / WITH / REPLACE, the gutter icon appears, with no reliance on tag or root element names.

The `<datasource>` of in-house `<pages>` page XML is covered too: when recognized as HQL it goes through the JPA / HQL conversion pipeline — entity name → table, property path → column, JOIN secondary-table entity mapping, named / positional parameter extraction, with framework placeholders (e.g. `#{SESSION_BASE_ORGAN}`) preprocessed into named parameters; the preview panel offers read-only "Source: HQL (converted)" and "Original" tabs for comparison. Source-language detection is automatic by default (based on the entityClass-to-root-identifier relationship), and the settings' "In-house framework datasource language" can pin it to SQL-only or HQL-only as overrides.

Settings → "Interface & actions" has a master switch, "Detect SQL embedded in generic XML (leaf tag text/CDATA)", on by default.

::: details HQL carriers in generic XML (When to read: your custom tags contain HQL)
When the carrier tag itself or an ancestor carries `type="hql"` / `"jpql"`, the HQL conversion pipeline handles it (alias-scoped property-to-column mapping applies as usual); if the entity can't be resolved or conversion fails it falls back to showing the original text. The right-click and `Alt+Shift+Q` entries plus the multi-statement picker behave the same as for mapper XML.
:::

## Mapper Two-Way Navigation

There are five navigation entry points between mapper XML and the Mapper interface, each with its own icon:

| Location | Icon | Jumps to |
|----------|------|----------|
| XML statement line (`select` / `insert` / `update` / `delete`) | Navigation arrow | The matching interface method |
| `<mapper namespace="...">` root tag line | "Jump to Mapper interface" | The interface class itself, even when it has no methods at all |
| Interface method line | Navigation arrow | The matching XML statement |
| Interface declaration line | "Class → its XML root tag" | The mapper XML root tag |
| Line calling a Mapper interface method from a Service (one level up) | Navigation arrow (off by default) | The matching XML statement, caret on the statement `id`; see [Preview and navigation icons at call sites](#preview-and-navigation-icons-at-call-sites-one-level-up) below |

Targets are resolved by `namespace` + tag `id`; when resolution fails no icon is shown — the plugin never guesses a same-named method as a fallback. The icons obey the gutter master switch and the "mapper XML statements" group switch in settings.

Resolution runs on a custom IDE index: icons appear within milliseconds even in large projects, no longer slowing down with project size or going missing for long stretches; while the index is still warming up the icons don't flash away either — a statement confirmed to exist in this session stays put. Once an interface method is deleted or the `<mapper namespace>` is renamed, the icon is withdrawn immediately instead of lingering on a dead target.

Beyond the icons, navigation is also wired into IDEA's native entries: Ctrl+B / Ctrl+Click jumps both ways between Mapper interface methods and XML statements, and Ctrl+Alt+Home pops up the "related symbols" chooser — the keys are owned by platform actions, so rebinding in the Keymap follows automatically. The root-tag and class-name icons honour both entries too.

<GifPlayer src="/demo/mapper-nav-jump.gif" alt="Mapper two-way navigation: in UserMapper.xml, clicking the navigation icon on the selectUserListByXml statement line jumps to the matching selectUserListByXml method in the UserMapper interface; clicking the icon on that interface method line jumps back to the XML statement" />

### Preview and navigation icons at call sites (one level up)

Preview and navigation icons move one level further up from the Mapper interface method line, straight onto the call line inside a Service — `this.baseMapper.selectUserListByXml(...)` now shows the SQL and jumps to the XML without going through the interface first. One toggle controls each icon, both under UI and Actions in Settings, and both are **off by default**.

![The two icons left of line 257 in a Service call line: SQL preview (purple magnifier) on the left, navigation (red arrow) on the right](/demo/callsite-icons.webp)

![Preview at the call site: clicking the left icon opens the SQL preview, whose header echoes the statement id used for resolution, followed by dynamic conditions, the parameter table and the fully rendered SQL](/demo/callsite-preview.webp)

![Navigation at the call site: clicking the right icon lands on the selectUserListByXml statement at line 25 of UserMapper.xml, caret on the id attribute](/demo/callsite-jump.webp)

![Settings → UI and Actions: the two call-site toggles are outlined in red](/demo/settings-callsite-icons.webp)

When both icons sit on the same line the order is fixed at **preview on the left, navigation on the right**, mirroring the Mapper interface method line.

::: details What each toggle covers (When to read: you only want one of them, or want to know which call lines the preview icon reaches)
- **"Also show navigation icons at call sites (one level up)"**: a Service line calling a Mapper interface method gains the navigation arrow too; clicking it lands on the XML statement with the caret on the statement `id`
- **"Also show preview icons at call sites (one level up)"**: this toggle previously covered only iBatis call lines and HQL forwarded through a helper; this version extends it to MyBatis Mapper call lines. Clicking pops the SQL preview, served by the same renderer as the Mapper method line, and multiple `databaseId` variants still bring up a chooser

Call-site icons do **not** take part in "yield XML and Mapper navigation icons when a peer MyBatis navigation plugin is present" — all three peers draw arrows only on XML statement lines and interface method lines and draw nothing on call lines, so there is no conflict and call-site icons stay visible even with yielding on.
:::

::: details Why off by default, and how the lookup works (When to read: an icon is missing, or it points at a statement you did not expect)
The lookup starts from the call line, resolves the called Mapper method's declaration and then the XML statement it binds to — that is one extra method resolution compared with clicking at the definition site. In a very large project that index cost should not be paid by default, which is why both toggles start off.

The lookup goes **one level only**: in a chain like `a() → b() → baseMapper.xxx()` only the line that calls the mapper method directly gets an icon; the line in `a()` that calls `b()` does not. When a method has several `databaseId` variants the icon is ambiguous, so clicking lets the chooser decide; when no XML statement can be resolved (including MyBatis-Plus built-in CRUD, which has none) no icon is shown and nothing is guessed.
:::

### SQL preview on interface method lines

Besides the navigation arrow, a Mapper interface method line also carries an SQL preview icon, served by the same renderer as XML statement lines and gutter previews:

- Click the icon, or put the caret on the method name / parameters / return type and press `Alt+Shift+Q` (the context menu is the same entry), to preview the XML statement that method is bound to — the parameter table, `<include>` and `${}` injection behave exactly as when clicking an XML statement line
- When a `databaseId` variant exists, a chooser lets you pick the variant
- Clicking an XML statement line also locates it by `id + databaseId`: whichever variant you select is the one rendered, and the meta row echoes the variant name
- Methods with no XML statement (including MyBatis-Plus built-in CRUD) still fall back to the previous chain, without misleading "not found" prompts
- The annotation-SQL shortcut is method-scoped: with the caret on a declaration like `int createDemoTable();` (annotation on the previous line) it previews that method's own `@Select` / `@Update` instead of listing every annotation SQL in the file; the file-level list remains the fallback when the caret sits in blank class-body space
- A method line therefore carries two icons, fixed in the order **preview on the left, navigation on the right**, mirroring the XML side. When yielding to a peer plugin only navigation yields and preview stays (all three competitors only draw jump arrows on the Java side), so with only MyBatisCodeHelperPro installed the line is no longer empty

::: details Which parameters get a preview icon (When to read: icons look duplicated, or one is missing)
In a signature like `List<Order> selectByXxx(@Param("ew") Wrapper<Order> ew)`, a Wrapper parameter on an interface or abstract method with no body is only the `${ew.customSqlSegment}` placeholder, not a previewable chain start — so the parameter name no longer carries an icon (previously it appeared beside the method-line preview icon, looking like a duplicate). Parameters of implementation classes and of interface `default` methods (which have a body) keep their icons. A parameter name written as a constant reference (`@Param(Constants.WRAPPER)`) is treated exactly like the literal form.
:::

::: details Coexisting with peer navigation plugins (When to read: you have MyBatisCodeHelperPro / MyBatisX / MyBatisPlus or similar installed)
When a peer MyBatis navigation plugin is enabled it draws its own jump arrow on the same line — two icons stacked on one line help nobody, so this plugin **yields** its navigation icons by default. The currently registered peers are MyBatisCodeHelperPro, MyBatisX and MyBatisPlus.

Yielding covers **both sides**: neither mapper XML statement lines nor Mapper interface method lines show this plugin's navigation icons, leaving only the peer's set at that position; the root-tag and class-name icons yield the same way. The behaviour is controlled by the setting "Yield XML and Mapper navigation icons when a peer MyBatis navigation plugin is present" (on by default, in the same block as the gutter group switches); turn it off to keep this plugin's icons even when the peer is present — toggling it recomputes open mapper / XML files immediately, no reopening needed.

The capability boundary is stated plainly: on the XML side all three peers draw arrows; on the Java side MyBatisX and MyBatisPlus draw them (anchored on the method name), while MyBatisCodeHelperPro's UAST arrow does not materialise on current platforms — with only that one installed the Java method line genuinely ends up empty after yielding, and the preview icon is still there. Other gutters (SQL preview, annotation SQL, JPA / HQL, JDBC, Wrapper chains, etc.) are unaffected. The yield gate only applies to MyBatis mapper files — iBatis jump arrows always show, since competitors have no iBatis capability and there is no icon conflict (see [iBatis 2.x SQL Preview & Navigation](./ibatis-preview)).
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

### Cross-Namespace Includes

Fully-qualified `refid="other.namespace.fragmentId"` includes expand across files — the preview finds the mapper file whose namespace matches, takes the `<sql id>` fragment content out and merges it in at the reference site.

Dynamic tags inside the fragment (`<if>` / `<foreach>` etc.) render as usual, `${}` dynamic refids are supported, and property substitution plus cycle detection apply the same.

When the target can't be resolved the preview continues, with the warning naming the concrete reason: no mapper file for the namespace / no such fragment under that namespace / the same fragment id declared in multiple files (ambiguous — the difference is reported as-is). Bare ids still resolve within the current file only, matching MyBatis runtime behavior.

Fragment lookup goes through the IDE index by namespace — editing a shared cross-namespace fragment takes effect on the very next preview, without a stale-value window and without slowing down as the project grows. `@Constant@` static constants inside included fragments resolve too (previously they always evaluated to empty), including constants declared on a superclass or interface via the `@Subclass@constant` form.

## Mapper XML Editing Support

Beyond previewing, the plugin injects a set of capabilities into the mapper XML **editor itself**:

- **Syntax coloring**: statement text is colored per SQL syntax — keywords / table names / columns / operators in distinct colors, `#{}` and `${}` placeholders colored differently with a background tint, fine-grained OGNL coloring inside `${}` and attribute values, and coloring for `test` / `value` attribute expressions; colors are customizable in the plugin's color settings page
- **Typing and completion**: typing `#` / `$` auto-closes `{}`; `#{}` placeholders complete structural attributes (`jdbcType` / `javaType` / `typeHandler` etc.), tag attribute values (`id` / `refid` / `resultMap` / `resultType` / `parameterType` etc.) complete across the board, resultMap `column` attributes complete with column names, and `mybatis-config.xml` configuration options complete as well
- **Reference navigation**: `<include refid>`, resultMap references and the like can jump between definition and usages
- **Dynamic tag folding**: `<if>` / `<where>` and other dynamic tags fold along the statement structure

<GifPlayer src="/demo/xml-editing-support.gif" alt="Mapper XML editing support: typing # at the end of a line inside &lt;where&gt;&lt;if&gt; in UserMapper.xml auto-closes {} with the caret between # and }; continuing with a parameter name and a comma and invoking completion lists candidates annotated with their Chinese comments; Esc dismisses and undo restores" />

::: details Coexisting with other SQL plugins (When to read: another SQL coloring plugin is installed and mapper XML coloring looks off)
Coloring yields per **injection region** — only the regions the other plugin actually colors are given up, everything else keeps this plugin's coloring. No more "detected a peer, give up the whole file" behavior.
:::

## OGNL Expression Panel

<GifPlayer src="/demo/xml-ognl.gif" alt="OGNL expression panel: condition lines carry their evaluated result (true / false), and toggling one off narrows WHERE in real time" />

OGNL expressions in dynamic conditions (e.g. `name != null and name != ''`) can be toggled in the left panel, with SQL updating in real time.

When an `if` test fails to evaluate, the preview no longer silently expands it as true — a visible error is recorded ("expanded as true; override with the panel toggle"), putting the divergence between preview and runtime on the table.

::: details Expression annotations (When to read: a dimmed annotation appears on a condition line)
Test expressions beyond the restricted OGNL surface get a dimmed annotation on the condition line: syntax outside the subset (ternaries, static method calls, `new`, etc.) is marked "unsupported expression form", while resolvable syntax containing runtime-degraded calls is marked "contains runtime-degraded calls"; hover for the concrete reason. Common shapes like `list.size()` and `isEmpty()` are never flagged — annotations are hints only, and neither the expansion behavior nor the toggle semantics change.
:::

## MBG Example statements: conditions restored from call sites

With MyBatis Generator (MBG) Example usage, the conditions don't live in the XML — they are assembled into the `Example` object at runtime on the Java side, leaving only placeholders like `${criterion.condition}` inside the XML statement. Previewing such a statement used to yield a broken skeleton; the panel now works backwards from the mapper method's **call site**: it finds the example variable passed in, walks the `and*` / `or*` calls in the same method body and reads the constants handed to `addCriterion`, so `${criterion.condition}` turns from a placeholder into a real column name and operator.

The recognition surface covers statements whose `parameterType` ends with Example (MBG's naming convention); the statement-line gutter icon triggers as usual. The backwards resolution has clear boundaries: two queries in the same method collect only the conditions of the Example actually passed as the argument; conditions opened by `example.or()` are grouped per Criteria and joined with `or`; when no call site can be found or the method body has no addCriterion constants, it falls back to the plain skeleton without raising an error.

### A left panel you can fill and read

- **Fillable rows named by the condition itself**: row names are the conditions (e.g. `staff_login LIKE value`, `create_time between start/end`), and range conditions split into "start value / end value" — no more unreadable names like "condition 2 value"
- **"Clear" reclaims explicitly**: seeded expansion keys are dropped together, so nothing like `BETWEEN '11' AND ?` lingers
- **Read-only containers**: value boxes of the condition-object containers (`oredCriteria` / `criteria.criteria`) are read-only and say where to fill values — the entry point is the condition-named rows above; collections of restored element objects don't echo historical values and show "N restored" instead
- **Untaken branches say so**: value boxes of branches not expanded this round show a dimmed "not expanded this round: filling these has no effect on the output"
- **Skeleton converges without a call site**: for delete / update where no call site can be resolved, the skeleton stays in the form below instead of degrading into one without any placeholder; the `criterion.condition` inside double braces marks a value that couldn't be resolved, and copied output carries a counted header comment asking for replacement (see "${} Direct-Substitution Banner & Execution Confirmation" below)

  ```sql
  WHERE ( {{criterion.condition}} ? )
  ```

When a mapper file opens, gutter rendering prefetches one round of condition resolution for such statements in the background (with failure memory and a single-in-flight guard); in large projects the first open shows a placeholder skeleton right away and the real conditions fill in automatically once resolution lands, so the first open no longer resolves on the spot.

## Example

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

## ${} Direct-Substitution Banner & Execution Confirmation

- When a preview contains `${}` raw substitution, the panel shows a dismissible non-modal banner at the top ("preview contains N ${} direct substitutions — the text is not escaped, mind the SQL injection surface"); once dismissed it stays dismissed for the IDE session
- "Execute SQL" and "EXPLAIN" pop a confirmation first, noting that raw segments are currently filled with mock values — choosing No aborts; after confirming once, the same panel won't ask again
- Copying executable SQL doesn't prompt; instead the output carries a `-- contains ${} raw segments (mock values)` header comment so the risk travels with the artifact
- When the output still holds `${}` segments that couldn't be resolved, they are marked with double-brace placeholders as-is, and the header comment becomes a counted notice:

  ```sql
  -- contains N unresolved ${} placeholders shown as {{...}}; replace them before executing
  ```

  The share panel's copy chain is wired the same way.

<GifPlayer src="/demo/xml-exec-guard.gif" alt="Previewing a statement with ${} direct substitution: a banner appears at the top of the panel reading 'preview contains 1 ${} direct substitution — the text is not escaped, mind the SQL injection surface' with a close button on its right, and ORDER BY ${orderBy} in the SQL renders with a mock value as ORDER BY 1; clicking Execute SQL first pops the confirmation gate 'SQL contains ${} raw segments (currently filled with mock values); confirm the values are trustworthy before executing. Continue? Yes / No', and No aborts" />

## Parameter Panel

Parameters are typed by signature into categories, and input rows show matching placeholder hints:

| Category | Placeholder hint |
|---------|---------|
| Number | `42` |
| Temporal | `2026-01-01 12:00:00` |
| Collection | `[1, 2, 3]` |
| Object | `{"id": 1}` |

Collection parameters split into multiple values by signature: for a direct `IN (#{taskTypeList})` written without `<foreach>` on a `@Param("taskTypeList") List<String>` parameter, typing `PI,WP` renders `IN ('PI', 'WP')` instead of one lump value.

The `<foreach>` collection expression's value box carries the same embedded list icon for the multi-value dialog (empty box "Paste multiple values" / non-empty "Edit multiple values", current value carried over, no clipboard read, `Ctrl+Enter` writes back a single comma-separated line, live "N value(s) recognized" footer); the icon appears only on value boxes that split multiple values. Full details in [Wrapper → SQL Preview · Multi-value input and collection literal expansion](/en/features/wrapper-preview#multi-value-input-and-collection-literal-expansion).

The "Empty parameter fill strategy" radio under "SQL Preview" in settings (Placeholder `?` (default) / NULL literal / empty string) decides what a signature-typed parameter row yields when left empty. The default keeps the `?` as a to-be-filled hint — NULL silently filters rows away (e.g. `amount >= NULL` never matches), which is easy to miss; switch to NULL / empty string when you need directly executable SQL.

::: details Type recognition boundaries (When to read: a warning shows up or a mock value looks wrong)
- Invalid number or temporal input gets a dimmed warning at the end of the row — a hint, not a gate; the value still goes into the SQL as typed.
- Mock placeholder values are dispatched per category; `BigInteger` counts as a number and `UUID` as text, and when a parameter's type can't be recognized you get a one-time notice before Execute / EXPLAIN (preview itself is not blocked).
- Quoting follows the element kind (`List<String>` quoted, `List<Long>` bare), and newlines or extra spaces between `IN` and `(` are recognized as an IN shape too.
:::

## Execution Guards

- **Unbounded-write findings list**: the UPDATE / DELETE execution confirmation lists static-analysis findings when unbounded-write patterns hit — full-table without WHERE, always-true conditions (`1=1` etc.), bare-wildcard `LIKE '%'` and more; with no findings the confirmation text stays unchanged
- **Execution timeout**: the "Execution timeout" setting (seconds, default 30, 0 = unlimited) cancels the statement before reporting the error, so hung queries no longer sit in loading forever
- **Error localization**: execution errors are enriched with SQLState / driver error codes and the reported error position, and a "Locate failing statement" button jumps straight to that statement's start line in the preview source
- **Diagnosable failures**: when the temporary SQL file can't get a PSI, the failure row states the concrete reason and carries two entries — "retry with project-root location" (writes the temp file under the project root `.sql-visualizer/`, which ships its own `.gitignore`) and "open file type settings"; changes to exclusion / ignore settings take effect on the very next execution
- **Disconnected DDL probing**: when the connection drops while a CREATE-type DDL runs, the plugin probes in the background whether the object now exists and reports honestly ("exists" / "not detected") — "couldn't check" is never dressed up as "didn't take effect"
- **Multi-statement confirmation**: one-click execution of Log → SQL output runs a single statement directly, while multiple statements pop a candidate-selection overlay
- **`\G` suffix stripping**: a MySQL CLI `\G` suffix (e.g. `SELECT 1\G`) pasted into the preview or console is stripped before execution; non-MySQL data sources are never stripped
- **Sessions & data sources**: multiple same-named data sources no longer silently pick the first one; last-used memory matches by UUID exactly (renames don't break it), and shared consoles are identity-probed before reuse

::: details Multi-statement and delimiter details (When to read: a stored-procedure script or multi-statement split goes wrong)
Stored-procedure scripts with custom delimiters (`DELIMITER $$`) are collected per delimiter instead of being split at every top-level `;`; IME-stray full-width parentheses (`（` / `）`) in a statement count on the same depth stack as half-width ones, so mixed-pair statements are no longer split into two or merged with the statements after them. `\G` suffix stripping leaves comments and string literals untouched, and history keeps the original text.
:::

Preview execution, Log → SQL execution and rollback execution share the same confirmation and guard chain.

## Rollback SQL

<GifPlayer src="/demo/xml-preview-rollback.gif" alt="Rollback SQL demo" />

"Rollback SQL" (the first item in the preview panel's "More" menu) derives inverse SQL for the currently previewed statement; the dialog states up front whether that derivation can be trusted, then shows the output to copy.

### INSERT: Auto-Generated Rollback

INSERT is the only statement type that gets an automatic rollback: each VALUES row yields `DELETE FROM table WHERE …` with an equality predicate on every column of that row (`NULL` renders as `IS NULL`).

The plugin reads no database metadata, so it has no primary key and the predicate is the whole row — which can match more than one row. The dialog warns about that and offers a `SELECT COUNT(*) FROM table WHERE …` check to run before executing, and flags any `?` placeholders left unfilled separately.

INSERTs without a column list (column names unknown), INSERT … SELECT (pre-execution data unknown) and upserts (they may have modified existing rows, so a DELETE cannot undo them) are refused outright.

### UPDATE / DELETE: Generated from Pasted Query Results

UPDATE and DELETE get no automatic rollback. The plugin has only the SQL text, never the pre-execution values (no before-image), so a derived statement would also wipe out later changes by others.

The dialog says so plainly ("UPDATE cannot be auto-rolled back: original values are unknowable." / "DELETE cannot be auto-rolled back: the deleted data is unknowable."), points to binlog, flashback or backup restore for manual recovery, and offers a snapshot query `SELECT * FROM table [WHERE original WHERE]`:

1. Click "Run snapshot query" — it goes through the read-only side channel (**it does not touch the shared console and does not replace the SQL you are looking at**), and the result table shows up right in the dialog
2. The result is filled in automatically and the rollback statement is **generated immediately** — no manual copy-paste: a DELETE original becomes an INSERT that backfills every column, an UPDATE original becomes a reverse UPDATE that also puts the written new values into the WHERE clause as an optimistic-lock check, so it only rolls back while the database still holds the written state
3. If you want to hand-tune it, switch to the **Text** view, edit, then click "Generate rollback from pasted result" (this is the fallback path, not the normal one)

The snapshot result supports **table / text dual view** switching. In table view you can also sort by clicking a column header, drag column widths, "fit columns" in one click, copy a cell / row / column / everything from the context menu, and take the TSV away with `Ctrl+C`; on Ultimate you can additionally "Open in CSV Editor", which sends the snapshot into the IDE's native CSV table for viewing and editing (on Community it opens as a text editor).

The snapshot query goes through the read-only side channel and never replaces the SQL in the preview editor; with no data source bound a picker opens directly and the query retries once you choose one.

When the snapshot statement's dialect does not match the target data source, the dialog offers the same kind of exits: re-render for the target dialect and retry, or switch to another data source.

<GifPlayer src="/demo/rollback-snapshot-dual.gif" alt="UPDATE rollback dialog: it explains the original values are unknowable and offers a snapshot query; clicking Run snapshot query shows the result grid (1 row × 13 columns) in place and generates the reverse UPDATE rollback statement immediately; then the Text view is opened to show the hand-editable statement" />

Primary-key columns can be filled comma-separated in the input box and apply to UPDATE originals: fill them to locate rows by primary key, leave them empty to mirror the whole old row. Rows or statement volume beyond the limits are truncated with a notice, and "Execute rollback" and "Copy" stay disabled until something has been generated.

Primary-key column names are **matched after identifier normalisation**, so quoted and unquoted forms line up with the columns in the statement: `id` / `"id"` / `` `id` `` / `[id]` are equivalent; table-qualified forms `t.id` / `"t"."id"` / `[dbo].[t].[id]` work too — only the column part after the last unquoted dot is compared, case-insensitively. If a primary key is supplied but the statement has no such column, the warning says so plainly ("primary key columns … not matched in the statement columns") and notes that the predicate is a **full-row** one which may match multiple rows, attaching a COUNT self-check to run first.

### Other Statements and Multi-Statement Judgement

Other statements (SELECT, MERGE, DDL and so on) do not open the dialog at all — they get a message box explaining why. A multi-statement preview is judged as a whole: if any statement is not derivable, no partial rollback is produced, since a half rollback is more dangerous than none.

## SQL Quick Templates

Select text in a mapper XML or the preview editor and use the "SQL quick templates" context-menu group to run EXPLAIN / COUNT / a 10-row sample in one click, going through the native Database console chain. These three actions ship without default shortcuts; bind your own in Settings > Keymap or in the plugin's "Shortcuts" settings section.

<GifPlayer src="/demo/sql-snippets.gif" alt="With the caret on the table name car_device_info in schema.sql, the last context-menu group 'SQL quick templates' expands into EXPLAIN / COUNT / 10-row sample; picking one opens the native Database console and runs the generated statement" />

The selected text is used **verbatim as the table name** (no identifier validation, and no check of which database it belongs to) — selecting a fragment works too, but if the table is not in the **currently bound database** the execution fails; the failure message carries the current database and data source (e.g. `[当前库=mpj_demo, 数据源=mpj_demo@localhost, 数据源默认库=mpj_demo]`), which tells you whether to switch database or table. On failure the balloon offers "Locate error statement" and "Copy error message", the same actions the preview panel's Execute SQL failure provides.

## Render Annotations & Degradation Banners

- In vertical layout, each UPDATE SET item gets a trailing "column (new) = expression" annotation (self-referencing forms like `a = a + 1` read as the new value as-is), making old-vs-new comparison easier
- For multi-column dynamic INSERT, the preview labels each VALUES expression / SELECT projection with inlay hints showing the target column name — column-value misalignment is visible at a glance (suppressed when the projection already carries a same-name alias, or when it can't be judged statically); when IDEA Ultimate's own built-in column-name hint is active the plugin yields and keeps only the native one — without Database Tools (Community edition) or when detection fails, the plugin keeps its own hint, and if you turn that hint off in IDEA settings the plugin doesn't add it back
- When the output turns into a full-table DELETE / UPDATE without WHERE, a "full-table write risk" warning banner appears directly at the top of the preview, taking priority over ordinary render warnings; the check reads only the unfilled output — literals and comments are blanked out first, so a `where` inside a parameter value never trips it
- The preview panel and the Log → SQL panel embed non-modal degradation banners saying which part wasn't restored, why, and what you can do about it — no more silent truncation
- With several warnings the banner puts the count first and keeps only the first message as a summary (cut past 60 characters); hover to read every message in full — however long the first one is, it never hides the count
- XML entities in the statement (`&gt;` / `&lt;` / `&apos;` / `&amp;`) are restored to the characters themselves in the preview instead of leaking entity text into the output
- Static performance advice and the "Copy diagnostics" button behave the same on every preview chain — see [Wrapper → SQL Preview · Static Performance Advice](/en/features/wrapper-preview#static-performance-advice)

## HQL / JPQL Preview

The plugin also previews Hibernate HQL and JPA JPQL statically. Entries appear as gutter icons on the left of Java source lines:

| Entry | Location |
|-------|----------|
| Hibernate HQL calls (`session.createQuery(hql)` etc.) | The HQL string line |
| `@Query("...")` annotations (JPQL, incl. `@Modifying` DML) | The annotation line |
| JPA Repository derived methods and CRUD methods | Method declaration / call line |

HQL strings split across multiple lines with `+`, or concatenated via chained assignments, are recognized as well — the gutter icon still appears.

The remaining entry points (`@NamedQuery` named queries, JPA CriteriaQuery chains, custom DAO HQL query methods, `.hbm.xml` mapped entities) trigger previews too.

For the full trigger surface and capability set (Repository CRUD write paths, derived queries, Specification, QueryByExample, pagination & sorting), see [JPA / Hibernate SQL Preview](/en/features/jpa-preview).

### SELECT Entity Alias Expansion

In HQL semantics, `SELECT u` means "fetch the whole entity `u`", but emitting it verbatim makes MySQL fail with `[1054] Unknown column 'u' in 'field list'`. The plugin expands bare entity aliases into the entity's column list automatically:

```sql
-- HQL: SELECT u FROM User u WHERE u.status = 1
-- After expansion:
SELECT u.id, u.name, u.status, ... FROM user u WHERE u.status = 1
```

Expansion rules:

- Only bare aliases registered in FROM / JOIN are expanded; DELETE / DISTINCT / subqueries / aggregates / explicit column lists are untouched
- When the query has no SELECT clause, the column list is added automatically
- Falls back to `alias.*` when a JOIN side table or entity metadata is missing

> Have a suggestion or hit an issue with this feature? [Go to the feedback pool](/en/about/feedback?category=xml)
