---
title: "MyBatis Annotation SQL Preview (@Select / @Update / @Insert / @Delete)"
description: "Preview @Select / @Update / @Delete / @Insert annotation SQL — click the gutter icon for the SQL; <script> dynamic SQL and Provider annotations supported."
---

# Annotation SQL Preview
<GifPlayer src="/demo/annotation-preview.gif" alt="Annotation SQL Preview Demo" />

Java Mapper interface annotations `@Select` / `@Update` / `@Delete` / `@Insert` are also fully supported.

## Trigger Method

Gutter icon at the annotation line. Click to preview.

## Supported Annotation Forms

| Form | Description |
|------|-------------|
| `@Select("...")` | Direct SQL string |
| `@Select("<script>...</script>")` | Dynamic SQL with `<script>` tags |
| `@SelectProvider` / `@UpdateProvider` etc. | Provider annotations (dynamic SQL building) |

## Annotation SQL as a Template: `${ew.customSqlSegment}` Filled From the Call Site

<GifPlayer src="/demo/d3_annotation_preview_template.gif" alt="Annotation SQL as a template: the QueryWrapper chain sits right above the mapper.selectByAnnotationEw(qw) call; clicking the gutter icon on the chain's first line opens the preview with the annotation skeleton — SELECT id, order_no, status FROM t_order t1 WHERE (order_no = ? AND status = 1), the three columns coming from the annotation rather than the full entity column list" />

When a Mapper method splices a Wrapper fragment into annotation SQL, the annotation itself is only a template:

```java
@Select("select id, order_no, status from t_order t1 ${ew.customSqlSegment}")
List<Order> selectByCondition(@Param("ew") Wrapper<Order> ew);
```

With the call site below, click the gutter icon next to the line `mapper.selectByCondition(qw)` (or rest the caret on that line and press `Alt+Shift+Q`) and `${ew.customSqlSegment}` is filled with this wrapper's condition fragment:

```java
QueryWrapper<Order> qw = new QueryWrapper<>();
qw.eq(orderNo != null && !orderNo.isEmpty(), "order_no", orderNo);
qw.eq("status", 1);
mapper.selectByCondition(qw);
```

```sql
select id, order_no, status from t_order t1 WHERE (order_no = ? AND status = 1)
```

The column list follows the annotation — three columns selected in the annotation means three columns in the preview, never a fallback to every entity column. The panel's meta row shows "MP fragment: wrapper (1 injected)"; when the wrapper is valid but has no condition at all, it shows "MP fragment: wrapper has no such fragment" and the output has no WHERE, matching what MyBatis-Plus produces for an empty fragment at runtime.

Entering from the annotation icon on the Mapper interface takes the same path: the plugin traces the fragment from the annotated method to its call sites and then to the wrapper argument. Every condition has to hold — the called method is declared on an interface, carries a literal `@Select` / `@Insert` / `@Update` / `@Delete` annotation, the annotation text contains `${param.customSqlSegment}` (or `sqlSelect` / `sqlSet`), and the parameter name matches the wrapper parameter's `@Param` name. Provider annotations and other runtime string building do not take this path.

::: details Where the fragment comes from and what a miss looks like (When to read: the WHERE section is empty or still a placeholder)
The fragment comes from the call site, so the same annotation can preview with different WHERE clauses at different call sites; when a method has several call sites the first one in the file is used and the banner says so. While the index is still building the banner asks you to retry or refresh; only once the index is ready and no call site really exists does it report that no call of this Mapper method was found — in that case `${ew.customSqlSegment}` stays as a placeholder, no WHERE is invented, and you can type an override value in the preview if you need one.

Entering from the call site, the fragment follows the panel: toggling conditions or editing parameter values regenerates the WHERE fragment from the current selection and re-applies it to the annotation skeleton.
:::

## `@Param` Written as a Constant Reference

`@Param(Constants.WRAPPER)` is equivalent to `@Param("ew")` — both the annotation chain and the XML chain evaluate the parameter name as a constant, accepting literals, text blocks, `+` concatenation and static constant references. A signature written with the constant still matches `${ew.customSqlSegment}`, and the preview output is byte-for-byte the same as with the literal.

## Example

```java
@Select("<script>" +
        "SELECT * FROM user " +
        "<where>" +
        "  <if test='name != null'>AND name = #{name}</if>" +
        "  <if test='status != null'>AND status = #{status}</if>" +
        "</where>" +
        "</script>")
List<User> selectByCondition(@Param("name") String name, @Param("status") Integer status);
```

> Have a suggestion or hit an issue with this feature? [Go to the feedback pool](/en/about/feedback?category=annotation)

