---
title: "SQL to Wrapper Code"
description: 'Convert SQL to QueryWrapper or LambdaQueryWrapper Java code in IntelliJ IDEA: select SQL and get compilable MyBatis-Plus code, JOIN and subqueries covered.'
---

# SQL to Wrapper Code
<GifPlayer src="/demo/sql-to-java.gif" alt="SQL → Java Reverse Conversion Demo" />

Select SQL text and one-click generate compilable MyBatis-Plus code — Settings offers five default forms (AUTO plus four fixed forms).

## How to Use

### Trigger methods

| Method | Action |
|--------|--------|
| Right-click menu | Select SQL text → Right-click → `Convert SQL to MP Java Code` |
| Shortcut | `Alt+Shift+J` |
| Sidebar | "SQL → Java" tab, paste and convert |

### Five default forms

| Form | Description | Example |
|------|-------------|---------|
| AUTO | Auto-select (default) | Based on SQL complexity |
| QueryWrapper | String columns | `.eq("id", 1001)` |
| LambdaQueryWrapper | Type-safe Lambda | `.eq(DeviceInfoEntity::getId, 1001)` |
| Wrappers | Factory method | `Wrappers.lambdaQuery(...)` |
| MPJLambdaWrapper | JOIN form | `new MPJLambdaWrapper<Entity>().leftJoin(...)` |

Default form is configurable in settings.

## What It Can Restore

### Supported statement types

All four statement types convert — SELECT (incl. multi-table JOIN, subqueries, aggregation), UPDATE (incl. multi-field SET), DELETE (incl. multi-condition WHERE) and INSERT (incl. batch VALUES, `NULL` values); the details are in "Restoration rules" below.

### Restoration rules

- `GROUP BY` → `.groupBy(...)`; `HAVING` → `.having("...")` (aggregate expressions passed through verbatim, with `OR` / `NOT` and grouping conditions kept)
- `FOR UPDATE` → `.last("FOR UPDATE")` (merged into a single `last` when pagination is also present)
- `UNION / UNION ALL`: the SQL layer round-trips, but MyBatis-Plus core has no `union()` method, so the Java generation layer degrades to a source-text comment

::: details Rules in detail (When to read: the generated result differs from what you expected)
- **Column projection**: `SELECT DISTINCT` → `.select("DISTINCT ...")`; aggregate / function columns (`COUNT(*) AS cnt`, `MAX(price)`, …) keep their source text in `.select("COUNT(*) AS cnt")` instead of being expanded into all columns and losing the aggregation; `INSERT ... NULL` values generate a Java `null`
- **Star projection**: `SELECT *` / `t.*` in a join no longer drops secondary-table columns and expression columns wholesale — the star item degrades to all main-table columns (`selectAll`) and the remaining columns are appended one by one; `DISTINCT` is no longer swallowed on either the single-table or joined path, and parenthesized expression columns are projected as written
- **Single table and fallback**: single-table statements strip the main-table alias (MP Wrapper has no table-alias API), and the entity field `serialVersionUID` is excluded from projection with a comment left behind; when a join cannot be lambda-typed and falls back to `MPJQueryWrapper`, conditions, GROUP BY and ORDER BY columns all use string column names, so the generated code compiles
- **JOIN and HAVING**: putting the main-table column first in `ON` (e.g. `ON t.id = a.user_id`) still produces a lambda join; double-quoted column names are no longer mistaken for aliases; `HAVING` keeps its `OR` / `NOT` and grouping conditions
- **Dialect tolerance**: double-quoted identifiers (`"member"`), `0x` hex literals, backslash string escapes (`'a\'b'`) and `DATE` / `TIMESTAMP '...'` type literals are all recognized; forms that cannot be mapped statically — arithmetic expressions, `<=>` null-safe comparison, `ILIKE` and the like — degrade to an `apply()` pass-through instead of blocking the conversion
- **Parameterized condition values**: `DATE_FORMAT(...) = '2024'` generates `apply("... = {0}", "2024")`, keeping the value separate from the expression
:::

### Entity recognition

The QueryWrapper form uses the resolved entity for its type parameter while columns and conditions remain string-based, so entity mapping never silently changes conditions or drops columns; the entity selection dialog shows the preselected entity as soon as it opens, with no need to pick it again.

## Generation Context and Example

### Call class and return type

| Return type | Call generated |
|------|------|
| contains `Map` | the `selectJoinMaps(wrapper)` / paged `selectJoinMapsPage(page, wrapper)` family (JOIN, MPJ) or `selectMaps` / `listMaps` (single table) |
| contains `Object` | the `selectObjs` / `listObjs` family (single table; there is no such method for JOIN, and the error points the way) |
| a class name (VO) | VO semantics via `selectJoinList(Vo.class, wrapper)` + `selectAs` alias driving |
| left empty | auto: an entity is inferred when one exists, otherwise a Map list |

The **call class** (Service / Mapper) decides the generated call family, e.g. `service.list(wrapper)`, `mapper.selectList(wrapper)`; the **return type** is one editable field that carries every shape in the table above — type any return declaration freely. The class-picker button beside the field fills in a class from your project, and the fixed candidates include common declarations such as `List<Map<String, Object>>` and `Page<Map<String, Object>>`.

Generated code compiles directly.

<GifPlayer src="/demo/sql-to-java-return-type.gif" alt="Paste an aggregated GROUP BY SQL, convert to a Wrapper chain, then pick List<Map<String, Object>> as the return type — the call line becomes this.listMaps(wrapper)" />

### Example

Input SQL:

```sql
SELECT t.id, t.station_id, t.share_scheme_id
FROM device_info t
LEFT JOIN station_info t1 ON t1.device_id = t.id
WHERE t.id = 1001
ORDER BY t1.create_time DESC
```

Generated code (MPJ form):

```java
MPJLambdaWrapper<DeviceInfoEntity> wrapper = new MPJLambdaWrapper<DeviceInfoEntity>()
    .selectAll(DeviceInfoEntity.class)
    .leftJoin(StationInfoEntity.class, StationInfoEntity::getDeviceId, DeviceInfoEntity::getId)
    .eq(DeviceInfoEntity::getId, 1001L)
    .orderByDesc(StationInfoEntity::getCreateTime);
```

> Have a suggestion or hit an issue with this feature? [Go to the feedback pool](/en/about/feedback?category=sql-to-java)
