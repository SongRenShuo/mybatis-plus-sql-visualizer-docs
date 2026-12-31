---
title: "JPA / Hibernate SQL Preview (Without Starting Spring)"
description: "Preview the SQL JPA / Hibernate generates — the alternative when show_sql only prints question marks. Repository methods, JPQL / HQL, Criteria, .hbm.xml."
---

# JPA / Hibernate SQL Preview

<GifPlayer src="/demo/jpa-preview.gif" alt="JPA / Hibernate SQL Preview Demo" />

Static SQL preview for [Spring Data JPA](https://spring.io/projects/spring-data-jpa) and [Hibernate](https://hibernate.org/orm/) projects: Repository methods, JPQL / HQL, Criteria chains and `.hbm.xml` mappings. No Spring context, no database connection — put the caret on the line, click the gutter icon, get the SQL.

## What It Solves

`hibernate.show_sql=true` only prints statements with `?` placeholders to the console, while the real parameters are scattered across TRACE-level binding log lines — assembling one executable SQL means wiring up p6spy or a custom formatter and stitching it by hand. This plugin statically restores the complete SQL: Repository methods, JPQL / HQL and Criteria generate the statement directly, with parameters filled into the placeholders.

### Trigger Surfaces

| Entry | Location |
|-------|----------|
| Repository derived methods (`findByXxx...`) | method declaration line |
| Repository CRUD calls (`save` / `findById` / `deleteById` ...) | call line |
| `@Query("...")` annotations (JPQL / native SQL, incl. `@Modifying` DML) | annotation line |
| `@NamedQuery` / `@NamedQueries` entity-level queries | annotation line |
| JPA CriteriaQuery chains (`cq.from` / `cb.equal` ...) | chain line |
| `session.createQuery(hql)` and other Hibernate HQL calls | HQL string line |
| Custom DAO HQL query methods (e.g. `commonDao.findByQuery`) | call line |
| `.hbm.xml` mapped entities | resolved automatically |

The preview shortcut `Alt+Shift+Q` works on all of the above (cursor on the target line, same effect as clicking the icon). In Kotlin projects the call line of a custom DAO HQL query gets the icon as well — `.kt` files go through the same rendering pipeline as the Java side.

::: details More entries (When to read: in-house DAOs, .hbm.xml, or "one level up" icons enabled)
| Entry | Location |
|-------|----------|
| Map-parameter condition queries on in-house DAOs (such as `findAllByParams(params)`, keys carrying a suffix operator) | call line |
| HQL assembled inside a method and handed to a helper to run | definition-site method-name line; the helper call line (needs "Also show preview icons at call sites (one level up)") |
| `.hbm.xml` named queries (`<query>` / `<sql-query>`) | query-name line |
| Empty JPA delete / update calls (`repository.delete(entity)` / `ht.update(entity)` etc., previously unanchored because the method names collide with Wrapper factories) | call line |
:::

## Which Queries It Previews

### Repository CRUD Write Paths

Matching MyBatis-Plus `save` support, JPA Repository CRUD methods parse straight to SQL:

<GifPlayer src="/demo/jpa-write-path.gif" alt="Repository CRUD write-path preview: save yields an INSERT (with a left-hand Insert-columns checklist listing all 8 columns; unticking user.age drops that column from the INSERT in real time), and deleteById yields a DELETE annotated with its per-entity EntityManager.remove semantics (not a bulk DELETE)" />

| Method | Rendering |
|--------|-----------|
| `save` / `saveAll` / `saveAndFlush` | INSERT for new entities, UPDATE for entities with an id (isNew check) |
| `findById` / `existsById` | primary-key equality / `SELECT 1 ... LIMIT 1` |
| `findAllById` | primary-key `IN (?, ?, ...)` expansion |
| `findAll` / `count` | full SELECT / `SELECT COUNT(*)` |
| `deleteById` / `delete` / `deleteAll` | per-entity `em.remove` semantics (select-then-delete, not bulk DELETE) |
| `deleteAllInBatch` and variants | the one bulk DELETE shape (no cascading, no callbacks) |
| `flush` | annotated form (dirty-check batch flush, no standalone SQL) |
| `getReferenceById` | annotated "no query" (lazy proxy sends no SQL by default) |

### Derived Queries

<GifPlayer src="/demo/jpa-derived-query.gif" alt="Previewing derived methods in UserRepository one by one: findTop10ByOrderByCreateTimeDesc yields ORDER BY create_time DESC LIMIT 10; findByUsernameLike yields LIKE ? (the parameter value gets its % signs automatically); the Page-returning findByDepartmentIdAndStatus… yields a data SQL with a #pageSize/#pageOffset parameter panel (LIMIT ?, ?)" />

- All six method-name prefixes: `find` / `read` / `get` / `query` / `search` / `stream...By`
- `Top N` / `First N` / `Distinct` / multi-field `OrderBy<prop>Asc|Desc`
- Condition keywords: `Between`, the `Like` family (`StartingWith` / `Containing` etc., `%` auto-appended), `In` / `NotIn` (multi-value editing in the panel), `IsNull`, `True/False`, `IgnoreCase` (renders `LOWER(col)=LOWER(?)`)
- Return-type awareness: `Page<T>` yields both count SQL and data SQL, `Slice<T>` fetches one extra row, `Stream<T>` gets a consume-within-transaction note

### Pagination & Sorting

`Pageable` / `Sort` arguments take part in rendering: `PageRequest.of(0, 20, Sort.by(...))` becomes `LIMIT 20 OFFSET 0` plus `ORDER BY`, emitted in the current dialect's pagination syntax. Custom DAO methods that take a start row and a page size as plain arguments get their pagination in the preview too.

- Oracle's pagination shape depends on the Hibernate major version: `ROWNUM` wrapping or `OFFSET … FETCH`
- Pagination syntax follows the current dialect — details in [Wrapper → SQL Preview · Dialect Pagination](/en/features/wrapper-preview#dialect-pagination)

### Map-Parameter Condition Queries (Suffix Operators)

Many in-house DAOs pass query conditions in a `Map<String, Object>`, with the key's suffix deciding the operator. Such call lines preview directly as well:

```java
Map<String, Object> params = Map.of("name_like", "张", "age_ge", 18, "status_in", List.of(0, 1));
List<UserEntity> list = userRepository.findAllByParams(params);
```

This renders `WHERE name LIKE ? AND age >= ? AND status IN (?, ?)`, with one parameter row for every placeholder.

The statement kind follows the method name, and the entity comes from the receiver's generic type or the return type — when neither is available there is no preview and no guess. Keys split at the **last** `_` (the property in `case_id_eq` is `case_id`), and suffixes are case-insensitive.

::: details Which method names are claimed (When to read: an in-house DAO method name gets no preview)
Fixed list, case-sensitive:

- Queries: `findAllByParams` / `findByParams` / `findListByParams` / `listByParams` / `queryByParams` / `selectByParams`
- Counts: `countByParams` / `countAllByParams`
- Paging: `pageByParams` / `pageQueryByParams`
- Deletes: `deleteByParams` / `deleteAllByParams` / `removeByParams`
- Updates: `updateByParams` / `updateAllByParams`

The generic `findAll` takes this path only when an argument is a Map literal written inline; `findAll(spec)` / `findAll(Sort)` are untouched.
:::

| Suffix | Condition |
|------|------|
| `_eq` / `_equal` / `_is` (or no suffix) | `=` |
| `_ne` / `_neq` / `_noteq` | `<>` |
| `_gt` / `_greaterthan`, `_ge` / `_gte`, `_lt` / `_lessthan`, `_le` / `_lte` | `>`, `>=`, `<`, `<=` |
| `_like` / `_contains` / `_contain` | `LIKE` with `%` on both sides of the value |
| `_likeLeft` / `_endsWith` / `_endWith` / `_likeL` | `LIKE` with `%` on the left of the value |
| `_likeRight` / `_startsWith` / `_startWith` / `_likeR` | `LIKE` with `%` on the right of the value |
| `_likeExact` / `_streq` | `LIKE` with no `%` |
| `_notLike` / `_notContains` | `NOT LIKE` |
| `_in` / `_notIn` | `IN (...)` / `NOT IN (...)` |
| `_isNull` / `_null`, `_isNotNull` / `_notNull` | `IS NULL` / `IS NOT NULL` |
| `_between` / `_notBetween` | `BETWEEN ? AND ?` |
| `_orderBy` / `_sort`, `_asc`, `_desc`, `_groupBy` | go to ORDER BY / GROUP BY, not WHERE; `_orderBy` sorts descending only when its value is `"desc"`, otherwise ascending |

Condition Maps assembled through local `put` / `putAll` calls are restored by merging initialization entries with later changes in source order; shapes that cannot be resolved statically (`put` inside a conditional block or loop, an unresolvable `putAll` source) are never guessed — known entries still produce SQL with a non-blocking degradation note, write (UPDATE / DELETE) previews carry that note too, and Map-parameter queries on a generic superclass resolve as well.

The multi-value dialog behind IN value boxes is described in [Wrapper → SQL Preview · Multi-value input and collection literal expansion](/en/features/wrapper-preview#multi-value-input-and-collection-literal-expansion).

::: details Three cases where it refuses to guess (When to read: a Map-parameter preview lacks a condition or produces no SQL)
- An unknown suffix only produces a notice naming it and skips that key — no SQL is invented for it
- An empty collection for `_in` becomes the always-false condition `1 = 0`, and for `_notIn` the always-true `1 = 1`, each with a note; a condition whose value is the `null` literal is skipped, with a hint to use `_isNull`
- For now only call sites in Java source are recognised; a collection variable passed to `_in` / `_between` yields a single placeholder, while literals such as `List.of(1, 2)` expand item by item
:::

### Specification & QueryByExample

- `JpaSpecificationExecutor` `findAll(Specification)` chains: `root.get` / `cb.equal` / `cb.and` combinations resolve into WHERE conditions
- `QueryByExampleExecutor`: `Example.of(probe)` builds equality conditions from the probe's non-null fields (`ExampleMatcher` customizers participate)

<GifPlayer src="/demo/jpa-criteria.gif" alt="Static preview of a CriteriaBuilder composite condition: with the caret on the cq.where(cb.and(...)) call line the preview opens, listing #username / #ageStart / #ageEnd / #statuses parameter boxes on the left while the SQL on the right translates cb.like / cb.between / cb.in / cb.isNull / cb.not and cb.and/or one by one into WHERE username LIKE ? AND age BETWEEN ? AND ? AND status IN (?) AND email IS NULL AND NOT (status = 0) ..." />

### JPQL / HQL

- JOIN resolution: association paths expand into real ON conditions via entity mappings; the JOIN diagram works too
- Comma-style inner joins `FROM A a, B b`: the secondary table `B` is no longer left unmapped — table and column names resolve through entity mappings, and `SELECT b` expands to the secondary entity's column list as usual
- Subqueries, aggregates, `UPDATE` / `DELETE` JPQL (incl. `@Modifying`) fully supported
- Bare entity alias in `SELECT u` auto-expands to the column list (see [XML / HQL Dynamic SQL Preview](/en/features/xml-preview))
- Alias-free HQL maps as well: bare properties like `WHERE stationCode = ?` convert to column names (`STATION_CODE = ?`), and embedded segments (e.g. `updateInfo.BE_DELETE`) occupying the qualifier position produce bare column names per the embedded mapping — matching real Hibernate semantics
- A property path in HQL that cannot be resolved is no longer deleted as a whole — the condition stays as written and the panel names the segment, so a filter never quietly goes missing; when the method body has no direct DAO call and only hands the HQL to a helper, the preview entry is described under "More entries" above

::: details HQL handed to a helper (When to read: the method body has no direct DAO call, or you enabled "one level up")
When HQL is assembled in a business method, stored in a local variable and handed to a helper to run, neither line used to have a preview entry: the DAO call sits inside the helper while the HQL literal sits in the caller, and static evaluation stops at the method boundary. Both ends now have an icon:

- **Definition site**: when a method stores HQL in a local variable, passes it out to a helper and has no direct DAO call of its own, the method-name line gets a preview icon that opens this HQL. If the method body already contains a previewable DAO call, it yields — the same HQL never gets two icons
- **Call line**: the line that passes the HQL to a helper, such as `getUniqueResult(label, hql, names, values)`, gets an icon too, provided the helper has source and its HQL parameter goes straight to a DAO call inside it. This icon is controlled by the setting "Also show preview icons at call sites (one level up)", off by default

Only one level is followed: multi-level forwarding where the argument is itself a parameter of a caller produces no icon, and neither does a helper that lives in a jar without source.
:::

### setParameter Chains

<GifPlayer src="/demo/jpa-param-chain.gif" alt="Previewing a setParameter chain: literals and enum constants already prefill the parameter boxes, a duplicate parameter name gets a grey hint, and typing a value into a formal parameter turns its placeholder into the real value immediately" />

Chained `em.createQuery(...).setParameter(...)` calls fully take part in the preview, and the parameter panel stays consistent with the rendered SQL:

- **Auto-prefill for literals and enum constants**: calls whose argument is a literal or enum constant (`setParameter("status", OrderStatus.PAID)`) prefill the parameter box automatically — no manual typing
- **Fill by name**: named placeholders (`:status` and the like) are matched by parameter name, and the same name reuses the same value; both rendering and "Copy executable SQL" are decoupled from the order of `setParameter` calls, with a conservative positional fallback when positional parameters are mixed in
- **Duplicate-name notice**: setting the same parameter name multiple times via `setParameter` shows a gray hint at the tail of the parameter area (the last value wins at runtime)

## Embeds & Entity Mapping

### Embedded Value Objects (@Embedded)

Fields of embedded value objects (`@Embedded` / `@Embeddable` / `@EmbeddedId`) are flattened into the owner table's columns and take part in the preview; camel-case embedded paths in derived method names (`findByUpdateInfoCreatedTimeAfter` and the like) also resolve to the real flattened column — WHERE / ORDER BY no longer produce pseudo columns like `update_info_created_time`.

<GifPlayer src="/demo/jpa-embedded.gif" alt="Derived-query preview over nested embeds: address.zipcode.zip flattens segment by segment to cust_zip, and bizAddress.street flattens under its prefix to biz_street (the prefix is applied once — no biz_biz_street)" />

::: details Flattening rules (When to read: an embedded field's column name doesn't match expectations)
In one line: **the override name is the final column name, `prefix` only applies to columns with no override, and nothing is guessed when it cannot be decided.**

- **Override rules**: `@AttributeOverride` supports the JPA-spec dot-path form (`name="zipcode.zip"`) — dot paths take priority with bare-name fallback, and class-level override keys propagate down the nesting chain. Nested dot paths resolve **segment by segment** (`address.zipcode.zip` → the overridden column `cust_zip`), so intermediate segments (`Zipcode`) take part in the match instead of degrading into an underscore-joined pseudo column
- **`prefix` plus an override**: **the override name is the final column name** — `prefix` is only prepended to columns with no override declaration, so doubles like `biz_biz_street` cannot occur
- **Prefixes**: Spring Data shapes flatten a bare `@Embedded` under its `prefix`, and the `@Embedded.Nullable` / `@Embedded.Empty` shortcut annotations are recognized (multiple embeds of the same value object expand under their own prefixes, no collisions); embedded-segment resolution for derived queries covers WHERE / ORDER BY (including `Sort.by` literal properties), while full SELECT expansion and the `@Query` JPQL path were already correct
- **Mixed annotations**: entities combining MyBatis-Plus and jakarta embed annotations (`@TableName` + `@Embedded`) flatten into owner-table columns as well — Wrapper-side details in [Wrapper → SQL Preview](/en/features/wrapper-preview)
- **Diagnosis**: a failed flatten is named, giving the owner class, field name, field type and the degraded column name. When the entity lives in a dependency JAR / lib module with no naming configuration of its own, the naming probe cascades from "the entity's module" to "the querying host module", so column names no longer lose their embedded prefix
- **No guessing**: when the naming setting cannot be decided, the real columns of the bound data source settle it — if both candidate columns exist in the database nothing is guessed, and a naming setting you chose explicitly is never overridden
:::

::: details Inheritance-chain entity column resolution (When to read: an entity extends a parent, or a JOINED / TABLE_PER_CLASS mapping shows a degradation note)
- **Plain inheritance**: when an entity extends a parent class (including abstract classes), HQL / JPQL previews still resolve the full column list — parent-mapped columns are included, and resolution no longer degrades to `x.*` just because the column list came back empty; custom entity names from `@Entity(name = "...")` resolve back to the entity class as well
- **Strategies and degradation**: under `@Inheritance(JOINED)` / `TABLE_PER_CLASS`, parent fields actually live in the parent table or per-class tables; the preview merges the column list on a single-table basis and attaches a boundary note. When an entity truly can't be resolved, the degradation comment comes in two flavors — "entity unresolvable" and "entity resolvable but column list empty (check the parent mappings along the inheritance chain)" — so diagnosis points in the right direction
:::

### hbm Named Queries

Named queries in Hibernate XML mappings (`.hbm.xml`) preview the same way; the query-name line gets a gutter icon — click it or use the shortcut to preview:

- `<query>` (HQL) converts through the entity-to-table mapping
- `<sql-query>` (native SQL) fills `:param` named parameters back as `?` placeholders
- A Java-side `session.createNamedQuery("Entity.method")` that doesn't match a `@NamedQuery` annotation automatically falls back to the same-named definition in `.hbm.xml`, so both HQL and native SQL get a preview

## Known Limits

- `JpaSort.unsafe` function-injection shapes are not converted (safety boundary, annotated)
- Async returns (`CompletableFuture`) and Repository SPI implementations (e.g. Envers auditing) are out of preview scope
- **Duplicate entity names**: when two modules both declare a `User`, resolution prefers the module that hosts the HQL; if several candidates are equally visible nothing is picked for you — the notification lists every candidate, each with a "Use fully qualified name X" action

::: details Duplicate entity names (When to read: the notification lists several candidates)
Clicking "Use fully qualified name X" rewrites the entity name in the HQL on the spot, and a fully qualified name is no longer subject to the module-dependency admission check. Candidates with no dependency relation to the current module are not adopted and stay in the notification for you to choose.
:::

Related pages: [Wrapper → SQL Preview](/en/features/wrapper-preview), [SQL Log Tool Window](/en/features/sql-log) (Hibernate / JdbcTemplate log capture).

> Have a suggestion or hit an issue with this feature? [Go to the feedback pool](/en/about/feedback?category=jpa)
