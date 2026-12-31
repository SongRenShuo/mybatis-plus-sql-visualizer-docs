---
title: "SQL 反向转成 Wrapper 代码"
description: "SQL 转 QueryWrapper / LambdaQueryWrapper Java 代码——选中 SQL 一键生成可编译的 MyBatis-Plus 代码，五种默认形态（AUTO + 四种固定），JOIN、子查询、聚合均可还原。"
---

# SQL 反向转成 Wrapper 代码
<GifPlayer src="/demo/sql-to-java.gif" alt="SQL → Java 反向转换演示" />

选中 SQL 文本一键生成可编译的 MyBatis-Plus 代码——设置页提供五种默认形态（AUTO 自动选择 + 四种固定形态）。

## 怎么用

### 触发方式

| 方式 | 操作 |
|------|------|
| 右键菜单 | 选中 SQL 文本 → 右键 → `Convert SQL to MP Java Code` |
| 快捷键 | `Alt+Shift+J` |
| 侧边栏 | 「SQL → Java」tab 粘贴即转 |

### 五种默认形态

| 形态 | 说明 | 示例 |
|------|------|------|
| AUTO | 自动选择（默认） | 根据 SQL 复杂度自动判断 |
| QueryWrapper | 字符串列 | `.eq("id", 1001)` |
| LambdaQueryWrapper | 类型安全 Lambda | `.eq(DeviceInfoEntity::getId, 1001)` |
| Wrappers | 工厂方法 | `Wrappers.lambdaQuery(...)` |
| MPJLambdaWrapper | 联表形态 | `new MPJLambdaWrapper<Entity>().leftJoin(...)` |

默认形态可在设置页配置。

## 能还原哪些写法

### 支持的语句类型

SELECT（含多表 JOIN、子查询、聚合）、UPDATE（含多字段 SET）、DELETE（含多条件 WHERE）、INSERT（含批量 VALUES、`NULL` 值）四类语句都能转，细则见下节「还原口径」。

### 还原口径

- `GROUP BY` → `.groupBy(...)`；`HAVING` → `.having("...")`（聚合表达式原样透传，`OR` / `NOT` 与分组条件一并保留）
- `FOR UPDATE` → `.last("FOR UPDATE")`（与分页同时存在时合并为单个 `last`）
- `UNION / UNION ALL`：SQL 层往返可还原，但 MyBatis-Plus 核心没有 `union()` 方法，Java 生成层降级为原文注释提示

::: details 细节口径（何时看：生成结果和预期不一致时）
- **列投影**：`SELECT DISTINCT` → `.select("DISTINCT ...")`；聚合 / 函数列（`COUNT(*) AS cnt`、`MAX(price)` 等）收集原文生成 `.select("COUNT(*) AS cnt")`，不再整列展开把聚合丢掉；`INSERT ... NULL` 值生成 Java 的 `null`
- **星号投影**：联表里的 `SELECT *` / `t.*` 不再让副表列与表达式列整段丢失，星号项降级为主表全列（`selectAll`），其余列逐条追加；`DISTINCT` 在单表与联表两条路径都不再被吞，括号表达式列按原样投影
- **单表与回落**：单表语句剥除主表别名（MP Wrapper 没有表别名 API），实体字段 `serialVersionUID` 不进投影、以注释留痕；联表不能 lambda 化、回落 `MPJQueryWrapper` 时，条件、分组与排序列统一用字符串列名，产物可直接编译
- **JOIN 与 HAVING**：`ON` 里主表列写在前（如 `ON t.id = a.user_id`）仍能生成 lambda join；双引号列名不再被误判成别名；`HAVING` 的 `OR` / `NOT` 与分组条件一并保留
- **方言宽容**：双引号标识符（`"member"`）、`0x` 十六进制字面量、反斜杠字符串转义（`'a\'b'`）、`DATE` / `TIMESTAMP '...'` 类型字面量都可识别；算术表达式、`<=>` 空安全比较、`ILIKE` 等静态无法映射的形态一律降级成 `apply()` 透传，不阻断转换
- **条件值参数化**：`DATE_FORMAT(...) = '2024'` 这类形态生成 `apply("... = {0}", "2024")`，值与会变化的表达式分离
:::

### 实体识别

QueryWrapper 档的类型参数改用已解析实体，列名与条件仍按字符串渲染，不会因实体参与映射而静默改变条件或丢列；实体选择弹窗打开即显示已预选实体，不必再重新挑一次。

## 生成上下文与示例

### 调用类与返回类型

| 返回类型 | 生成的调用 |
|------|------|
| 含 `Map` | `selectJoinMaps(wrapper)` / 分页 `selectJoinMapsPage(page, wrapper)`（JOIN，MPJ）或单表 `selectMaps` / `listMaps` 族 |
| 含 `Object` | `selectObjs` / `listObjs` 族（单表；JOIN 场景没有对应方法，会报错指路） |
| 写类名（VO） | `selectJoinList(Vo.class, wrapper)` + `selectAs` 别名驱动 |
| 留空 | 自动：有实体推断实体 / VO，无实体推断 Map 列表 |

**调用类**（Service / Mapper）决定生成的调用族，如 `service.list(wrapper)`、`mapper.selectList(wrapper)`；**返回类型**是一个可编辑字段，承载上表全部返回形态，自由键入任意返回声明。字段右侧的选类按钮可从项目里挑一个类填入，固定候选里还带了 `List<Map<String, Object>>`、`Page<Map<String, Object>>` 等常用声明。

生成的代码可直接编译。

<GifPlayer src="/demo/sql-to-java-return-type.gif" alt="贴入 GROUP BY 聚合 SQL 转换生成 Wrapper 链，返回类型选 List<Map<String, Object>> 后调用行变为 this.listMaps(wrapper)" />

### 示例

输入 SQL：

```sql
SELECT t.id, t.station_id, t.share_scheme_id
FROM device_info t
LEFT JOIN station_info t1 ON t1.device_id = t.id
WHERE t.id = 1001
ORDER BY t1.create_time DESC
```

生成代码（MPJ 形态）：

```java
MPJLambdaWrapper<DeviceInfoEntity> wrapper = new MPJLambdaWrapper<DeviceInfoEntity>()
    .selectAll(DeviceInfoEntity.class)
    .leftJoin(StationInfoEntity.class, StationInfoEntity::getDeviceId, DeviceInfoEntity::getId)
    .eq(DeviceInfoEntity::getId, 1001L)
    .orderByDesc(StationInfoEntity::getCreateTime);
```

> 对这个功能有建议或遇到问题？[直达需求反馈池](/about/feedback?category=sql-to-java)
