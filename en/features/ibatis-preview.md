---
title: "iBatis 2.x SQL Preview & Navigation"
description: 'Preview iBatis 2.x sqlMap SQL in IntelliJ IDEA: #name# placeholders and dynamic tags with official-engine semantics, fillable parameters, two-way navigation.'
---

# iBatis 2.x SQL Preview & Navigation

iBatis 2.x `<sqlMap>` files get the same treatment as MyBatis mappers: statement preview, SQL injection highlighting, keyword completion, two-way navigation and interactive parameters — all served by a dedicated iBatis 2 rendering chain instead of the generic "embedded SQL in XML" fallback.

Rendering fidelity is golden-checked against the official iBatis 2.3.4.726 engine — values captured from the engine itself without a database, across 20 typical forms, byte-for-byte identical. That includes counter-intuitive behaviors such as `prepend` concatenating verbatim without adding a space: a real run produces glued text like `ANDORG_NAME`, and the preview reproduces it as-is rather than prettifying it.

<GifPlayer src="/demo/ib1_ibatis_preview.gif" alt="iBatis 2.x statement preview: clicking the gutter icon on User.xml's selectByCondition statement line opens the preview; Select all ticks every condition at once and the WHERE clause gains ID = 1 / STATUS = 1 / AGE > 19 immediately; unticking isNotNull: id drops AND ID = 1 and re-ticking restores it; typing tom into the username condition makes USER_NAME LIKE '%tom%' appear in real time — toggles and fills all render live under official iBatis engine semantics, and segments whose condition is not met are cut by the engine" />

## Trigger

A gutter icon appears on statement lines (`<select>` / `<insert>` / `<update>` / `<delete>` / `<statement>` / `<procedure>`) inside `<sqlMap>` files; click to preview.

File recognition requires two of three signals: root element `<sqlMap>`, a DOCTYPE matching an iBatis identifier, or `com.ibatis.sqlmap.client.SqlMapClient` on the classpath. Tag names overlap heavily between iBatis and MyBatis 3 (`<select>` / `<insert>` exist in both), so a MyBatis 3 `<mapper>` file is never misclassified as iBatis.

The Java side starts previews too: a `SqlMapExecutor` call line (such as `client.queryForList("User.selectAll", id)`) carries a preview icon next to the navigation arrow — click it to render the corresponding statement without jumping into the XML first; `Alt+Shift+Q` works on call lines and method declarations alike, and the MCP `sqlv_render_sql` tool accepts call lines as well (see [MCP Server](./mcp)).

::: details Preview icon one level up (When to read: the DAO call is wrapped in a business method and you don't want to jump into the method body)
DAO calls are usually wrapped in business methods (`entity.qryOpGuideModelByName(uInQModel)`), and you used to have to jump into the method body first. Turn on "Also show preview icons at call sites (one level up)" under UI and Actions in Settings and such call lines gain a preview icon — the plugin parses the callee's method body, finds the DAO call by statement id inside it and previews that; the output is identical to clicking at the definition site. It is off by default because the lookup costs one extra method resolution, and when a method contains several statements the icon is ambiguous, so clicking lets you choose.

The same toggle also covers MyBatis Mapper call lines (the line where a Service calls a Mapper interface method). The MyBatis side additionally has its own "Also show navigation icons at call sites (one level up)". Both are described in [XML Preview · Preview and navigation icons at call sites](./xml-preview#preview-and-navigation-icons-at-call-sites-one-level-up).
:::

## Placeholders and dynamic tags

### Placeholder forms

| Form | Meaning |
|------|---------|
| `#name#` | Plain parameter placeholder |
| `#name:jdbcType#` | With JDBC type |
| `#name:jdbcType:nullValue#` | With JDBC type and null replacement |
| `#name,jdbcType=?` | Comma-style type notation |
| `$name$` | Raw string substitution (same injection risk as MyBatis `${}`; passes the existing confirmation gate) |

`##` / `$$` are treated as literals (escapes) and never take part in substitution.

### Dynamic tags

- **14 condition tags**, all rendered with official semantics — tick one and it expands into the WHERE
- `<dynamic>` `prepend` attributes consumed with official semantics (no space added, so the `ANDORG_NAME` gluing is reproduced verbatim)
- `<iterate>` supports `open` / `conjunction` / `close` and `#ids[]#` index expansion
- `<sql>` / `<include>` fragments inlined at configuration time (the engine requires fragments to be declared before use; this renderer collects the whole file first, so forward references work silently)
- `<selectKey type="pre|post">` participates in rendering

::: details The 14 condition tags (When to read: you are about to write a conditional tag)
`isEqual` / `isNotEqual` / `isGreaterThan` / `isGreaterEqual` / `isLessThan` / `isLessEqual` / `isNull` / `isNotNull` / `isEmpty` / `isNotEmpty` / `isPropertyAvailable` / `isNotPropertyAvailable` / `isParameterPresent` / `isNotParameterPresent`
:::

### Editor injection

- **Syntax highlighting**: statement text colored as SQL; the four placeholder forms (`#name#`, `#name:jdbcType#`, `#name:jdbcType:nullValue#`, `$name$`) are recognized in matched pairs and given accent backgrounds — an unclosed placeholder never swallows the text after it; `##` / `$$` are highlighted as literals
- **Completion**: typing `#` / `$` inserts the matching close; placeholder and keyword completion available
- **Folding**: dynamic tags fold by statement structure
- **Attribute values deliberately not injected**: `property` / `compareValue` / `refid` overlap heavily with MyBatis attribute names, and injecting them would change how `<mapper>` files behave — a deliberate boundary, not an omission

::: details Bundled DTDs (When to read: a legacy project opens slowly or the console reports a DTD timeout)
The two DTDs referenced by `<sqlMap>` (`sql-map-2.dtd` / `sql-map-config-2.dtd`) ship inside the plugin: the iBatis engine reads DTDs from the classpath offline, but the IDE resolves DOCTYPE external links, and `www.ibatis.com` died long ago — all 8 DOCTYPE identifiers map to the bundled copies, so legacy files open without waiting on timeouts.
:::

## Parameter panel

iBatis previews used to render a fixed no-parameter baseline — every `<dynamic>` condition off, an empty parameter panel. Parameters and condition rows are now generated per statement, and the SQL changes as you type:

- **Toggle conditions per row**: all 14 `<isXxx>` conditions listed row by row; check to expand into the WHERE, uncheck to collapse — same interaction as the OGNL panel for MyBatis
- **Fill values**: typing into a parameter row substitutes the placeholder live; `<iterate>` gets a value list (comma-separated, expanded as `ids[0..n-1]`)
- **Numeric comparison**: `compareValue="18"` compared against value `"9"` numerically — no more lexicographic misjudgment where `"9" > "18"` held true
- **Quoting follows the parameter type**: bare `#name#` parameters take their quotes from the field type of the statement's `parameterClass` — a String field keeps its quotes even when you type a plain number, instead of turning into a bare numeric comparison; when the placeholder itself carries a jdbcType, jdbcType still wins

For statements that declare a `<parameterMap>` and hand-write `?` in the body, parameter names align positionally to the `<parameter>` declarations — the panel shows real property names (`username` / `email`) instead of `param1..N`, and unconsumed declarations are flagged separately. Without a `<parameterMap>` the rows stay `param1..N` with a "parameter names unknown" note.

The `<iterate>` property's value box carries the embedded list icon for the multi-value dialog (empty box "Paste multiple values" / non-empty "Edit multiple values", `Ctrl+Enter` writes back a single comma-separated line); the icon appears only on value boxes that split multiple values, and full details are in [Wrapper → SQL Preview · Multi-value input and collection literal expansion](/en/features/wrapper-preview#multi-value-input-and-collection-literal-expansion).

::: details Degraded-preview banner tiers (When to read: a banner appears)
When a segment cannot be rendered, the banner names the exact tag and reason (e.g. `<iterate property='ids'>` needs collection values) instead of silently producing a partial SQL with a misleading note. Banners come in two tiers — informational (ℹ) and failure (⚠ preview not fully restored) — each saying what it actually is. The banner follows re-renders: it disappears once values expand the condition, and returns at informational level when cleared.
:::

## Two-way navigation

- **id references inside the XML**: `<include refid>` → the same file's `<sql id>`; `resultMap=` / `parameterMap=` / `<resultMap extends>` → the matching definitions. All soft references: nothing turns red when a target is missing, and no validator-like inspections are registered
- **Java DAO → XML statement**: the first string argument of `SqlMapExecutor` entry methods (`queryForObject` / `queryForList` / `queryForMap` / `queryWithRowHandler` / `queryForPaginatedList` / `insert` / `update` / `delete`) jumps to the target statement's `id` attribute
- **Two-way arrows**: the same jump arrows as MyBatis mapper files — a statement line's arrow lands on the Java DAO call argument, and a call line's arrow lands on the XML statement's `id` attribute; `Ctrl+B` / `Ctrl+Click` works without the arrows too

Both sides resolve through a custom IDE index — no more half-beat delay in large projects, and an interruption mid-lookup no longer withdraws icons that were already shown. A statement line's arrow only recognizes two reference forms — a bare `id` and the fully-qualified `namespace.id` of the same file — and never claims same-named statements across namespaces; once the calling code is renamed or deleted, the arrow goes away with it, and statements without call sites no longer carry an arrow.

<GifPlayer src="/demo/ib2_ibatis_nav.gif" alt="Two-way navigation: clicking the jump arrow on User.xml's selectById statement line lands the editor on UserDaoImpl's queryForObject(&quot;User.selectById&quot;, id) call line; clicking the call line's arrow jumps back to the XML statement line" />

::: details Coexisting with similar navigation plugins (When to read: MyBatisCodeHelperPro installed)
iBatis jump arrows are **not** affected by the "yield Mapper jump icons when a similar MyBatis navigation plugin is present" switch — competitors have no iBatis capability and never draw their own arrow on the same line, so there is no icon conflict: with both installed, this plugin's iBatis arrows always show. The yield switch only governs jump icons on MyBatis mapper files (see [XML / HQL Dynamic SQL Preview](./xml-preview)).
:::

::: details Recognition scope and limits (When to read: a jump does nothing or lands oddly)
- Navigation is **syntax-level**: method name + a string-literal first argument, without receiver type resolution. If the project happens to contain a non-iBatis method of the same name and a sqlMap statement with the same id, one mis-jump is possible; with no target, nothing happens.
- Cross-file id registries (parsing `<sqlMap resource>` from `sqlMapConfig`) and XML → Java reverse lookup are not in this release; cross-file `<include>` supports the same file and namespace fallback only.
- The call-site icon follows exactly one level (caller → callee body): with `a() → b() → baseDao`, the line in `a` that calls `b` gets no icon; nothing is produced while the index is building, so a few seconds without icons right after opening a project is normal.
- Kotlin DAO call forms and implicit `<selectKey>` ids (`<insertId>-SelectKey`) are not supported yet.
- In self-developed frameworks a statement name may be written as `group@namespace.statementId` (for example `cQAccountTypeByAccountType@custmg.qAccountTypeByAccountType`), where `@` belongs to the identifier. Shortcut preview recognises that form too: the identifier test accepts `@`, and if the JDBC channel claims the call but renders nothing it retries as an iBatis statement — taking over only when the lookup succeeds, and otherwise showing the original prompt instead of quietly returning something else.
:::

## Known limits

### SQL log list

Entries from both capture channels carry a dedicated `IBATIS` source badge so display and filtering can tell them apart. The console channel recognizes iBatis `{pstm-N}` three-line log groups (`Executing Statement` + `Parameters` + `Types`), strips the structural brackets from the parameter list and merges types positionally to restore executable SQL (see [MyBatis Log to Real SQL](./sql-log)).

- iBatis batch processing is not supported in this release; parameter rows containing commas or nested brackets split on commas (`List.toString` is irreversible)
- Attribute values are deliberately not highlighted (see "Editor injection" above)
- Remaining navigation and cross-file limits are in the collapsible sections above

> Suggestions or issues? [Feedback pool](/en/about/feedback?category=xml)
