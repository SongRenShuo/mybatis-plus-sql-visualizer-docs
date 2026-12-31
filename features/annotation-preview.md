---
title: "MyBatis 注解 SQL 预览（@Select / @Update / @Insert / @Delete）"
description: "Mapper 接口 @Select / @Update / @Delete / @Insert 注解 SQL 预览——注解行点 gutter 图标即出 SQL，含 <script> 动态 SQL 与 Provider 注解。"
---

# 注解 SQL 预览
<GifPlayer src="/demo/annotation-preview.gif" alt="注解 SQL 预览演示" />

Java Mapper 接口中的 `@Select` / `@Update` / `@Delete` / `@Insert` 注解同样支持预览。

## 触发方式

注解行左侧 gutter 图标，点击即预览。

## 支持的注解形式

| 形式 | 说明 |
|------|------|
| `@Select("...")` | 直接 SQL 字符串 |
| `@Select("<script>...</script>")` | 含 `<script>` 标签的动态 SQL |
| `@SelectProvider` / `@UpdateProvider` 等 | Provider 注解（动态 SQL 构建） |

## 注解 SQL 当模版：`${ew.customSqlSegment}` 按调用处填充

<GifPlayer src="/demo/d3_annotation_preview_template.gif" alt="注解 SQL 当模版：光标所在的 QueryWrapper 链下方就是 mapper.selectByAnnotationEw(qw) 调用，点链起始行左侧的 gutter 图标，预览弹窗给出注解骨架 SQL —— SELECT id, order_no, status FROM t_order t1 WHERE (order_no = ? AND status = 1)，三列取自注解而不是实体全列" />

Mapper 方法把 Wrapper 片段拼进注解 SQL 时，注解本身只是个模版：

```java
@Select("select id, order_no, status from t_order t1 ${ew.customSqlSegment}")
List<Order> selectByCondition(@Param("ew") Wrapper<Order> ew);
```

调用处这样写，点 `mapper.selectByCondition(qw)` 这一行左侧的 gutter 图标（或光标停在这行按 `Alt+Shift+Q`），`${ew.customSqlSegment}` 就由这个 wrapper 的条件片段填充：

```java
QueryWrapper<Order> qw = new QueryWrapper<>();
qw.eq(orderNo != null && !orderNo.isEmpty(), "order_no", orderNo);
qw.eq("status", 1);
mapper.selectByCondition(qw);
```

```sql
select id, order_no, status from t_order t1 WHERE (order_no = ? AND status = 1)
```

列清单以注解写的为准——注解里只选了三列，预览就是三列，不会退化成实体全列。面板 meta 行标出「MP 片段: wrapper（已注入 1 段）」；wrapper 合法但一个条件都没拼时显示「MP 片段: wrapper 未产生此片段」，产物没有 WHERE，与 MyBatis-Plus 取到空串的运行时语义一致。

从 Mapper 接口的注解图标进入也走这条链：插件按「注解所属方法 → 调用处 → wrapper 实参」反查片段。判定条件缺一不可——被调方法声明在接口上、带 `@Select` / `@Insert` / `@Update` / `@Delete` 字面量注解、注解文本含 `${参数名.customSqlSegment}`（或 `sqlSelect` / `sqlSet`）且参数名与 wrapper 形参的 `@Param` 名对得上；Provider 注解这类运行期拼串的写法不走这条链。

::: details 片段从哪来、找不到怎么说（何时看：注解模版预览里 WHERE 段是空的或还是占位符）
片段取自调用处，所以同一句注解在不同调用处预览，WHERE 可以不一样；同一方法有多处调用时取文件里靠前的那处，横幅会说明。索引还在构建时提示「索引未就绪」，稍后重试或点「刷新」；索引就绪后确实找不到调用处，才提示未找到该 Mapper 方法的调用——此时 `${ew.customSqlSegment}` 以占位符原样保留，不伪造 WHERE，需要的话可以在预览里手填覆盖值。

从调用处进入时片段跟着面板走：勾选条件或改参数值，会按当前勾选重新生成 WHERE 片段，再套回注解骨架。
:::

## `@Param` 写成常量引用

`@Param(Constants.WRAPPER)` 与 `@Param("ew")` 等价——注解链与 XML 链统一按常量求值取参数名，字面量、文本块、`+` 拼接与静态常量引用都认。写成常量的签名同样能命中 `${ew.customSqlSegment}`，预览产物与写字面量时逐字相同。

## 示例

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

> 对这个功能有建议或遇到问题？[直达需求反馈池](/about/feedback?category=annotation)
