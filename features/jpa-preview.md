---
title: "JPA / Hibernate SQL 预览（不启动 Spring，show_sql 问号的替代）"
description: "JPA / Hibernate 生成的 SQL 预览（show_sql 只有问号时的替代）——Repository 方法、JPQL / HQL、Criteria、.hbm.xml 静态还原完整 SQL，不启动 Spring、不连数据库。"
---

# JPA / Hibernate SQL 预览
<GifPlayer src="/demo/jpa-preview.gif" alt="JPA / Hibernate SQL 预览演示" />

面向 [Spring Data JPA](https://spring.io/projects/spring-data-jpa) 与 [Hibernate](https://hibernate.org/orm/) 项目的静态 SQL 预览：Repository 方法、JPQL / HQL、Criteria 查询链、`.hbm.xml` 映射，不启动 Spring 容器、不连数据库，光标所在行左侧 gutter 图标点击即出 SQL。

## 它解决什么

`hibernate.show_sql=true` 只往控制台打印带 `?` 的语句，真实参数分散在 TRACE 级别的绑定日志里——想凑出一条可执行 SQL，还得配 p6spy 或自定义格式化器再手动拼。本插件静态还原完整 SQL：Repository 方法、JPQL / HQL、Criteria 直接生成语句，参数直接回填进占位符。

### 触发面

| 入口 | 位置 |
|------|------|
| Repository 派生方法（`findByXxx...`） | 方法声明行 |
| Repository CRUD 方法（`save` / `findById` / `deleteById` 等） | 方法调用行 |
| `@Query("...")` 注解（JPQL / 原生 SQL，含 `@Modifying` DML） | 注解行 |
| `@NamedQuery` / `@NamedQueries` 实体命名查询 | 注解行 |
| JPA CriteriaQuery 调用链（`cq.from` / `cb.equal` 等） | 调用链所在行 |
| `session.createQuery(hql)` 等 Hibernate HQL 调用 | HQL 字符串所在行 |
| 自定义 DAO 的 HQL 查询方法（如 `commonDao.findByQuery`） | 调用行 |
| `.hbm.xml` 映射实体 | 映射解析自动参与 |

预览快捷键 `Alt+Shift+Q` 对上述入口全部生效（光标置于目标行按快捷键，效果同点击图标）。Kotlin 工程的自定义 DAO HQL 调用行同样出图标，`.kt` 文件走与 Java 侧同一条渲染管道。

::: details 更多入口（何时看：自研 DAO、.hbm.xml 或开了「上一层」图标）
| 入口 | 位置 |
|------|------|
| 自研 DAO 的 Map 参数条件查询（`findAllByParams(params)` 这类，key 带后缀算子） | 调用行 |
| HQL 在方法内拼好、再交给 helper 去执行 | 定义处方法名行；helper 调用行（需开启「在调用处也显示预览图标（上一层）」） |
| `.hbm.xml` 命名查询（`<query>` / `<sql-query>`） | 查询名所在行 |
| 空 JPA 删除 / 更新调用（`repository.delete(entity)` / `ht.update(entity)` 等，此前因方法名与 Wrapper 工厂撞名漏锚） | 调用行 |
:::

## 能预览哪些查询

### Repository CRUD 写路径

与 MyBatis-Plus 的 `save` 对齐，JPA Repository 的 CRUD 方法同样直接解析出 SQL：

<GifPlayer src="/demo/jpa-write-path.gif" alt="Repository CRUD 写路径预览：save 出 INSERT（左侧「参数列」勾选面板列出全部 8 个列，取消勾选 user.age 后 INSERT 列清单实时少一列），deleteById 出 DELETE 并附「逐实体 EntityManager.remove 语义（非 bulk DELETE）」注释" />

| 方法 | 呈现 |
|------|------|
| `save` / `saveAll` / `saveAndFlush` | 新实体出 INSERT，有主键实体出 UPDATE（isNew 判定） |
| `findById` / `existsById` | 主键等值查询 / `SELECT 1 ... LIMIT 1` |
| `findAllById` | 主键 `IN (?, ?, ...)` 集合展开 |
| `findAll` / `count` | 全表 SELECT / `SELECT COUNT(*)` |
| `deleteById` / `delete` / `deleteAll` | 逐实体 `em.remove` 语义（先查后删，非 bulk DELETE） |
| `deleteAllInBatch` 及变体 | 唯一 bulk DELETE 形态（无级联、不触发回调） |
| `flush` | 标注形态（脏检查批量刷写，无独立 SQL） |
| `getReferenceById` | 标注「无查询」（延迟代理默认不发 SQL） |

### 派生查询

<GifPlayer src="/demo/jpa-derived-query.gif" alt="在 UserRepository 里逐个预览派生方法：findTop10ByOrderByCreateTimeDesc 生成 ORDER BY create_time DESC LIMIT 10；findByUsernameLike 生成 LIKE ?（参数值自动补 %）；返回 Page 的 findByDepartmentIdAndStatus… 生成带 #pageSize/#pageOffset 参数面板的数据 SQL（LIMIT ?, ?）" />

- 六种方法名前缀全部支持：`find` / `read` / `get` / `query` / `search` / `stream...By`
- `Top N` / `First N` / `Distinct` / `OrderBy<prop>Asc|Desc` 多字段排序
- 条件关键字：`Between`、`Like` 系列（`StartingWith` / `Containing` 等，参数自动补 `%`）、`In` / `NotIn`（面板多值编辑）、`IsNull`、`True/False`、`IgnoreCase`（生成 `LOWER(col)=LOWER(?)`）
- 返回类型感知：`Page<T>` 出 count SQL 与数据 SQL 两条、`Slice<T>` 多取一条判断、`Stream<T>` 标注事务内消费提示

### 分页与排序

`Pageable` / `Sort` 实参参与渲染，`PageRequest.of(0, 20, Sort.by(...))` 解析为 `LIMIT 20 OFFSET 0` 与 `ORDER BY` 子句，按当前方言输出分页语法；自定义 DAO 方法把起始行与条数当实参传入的写法，分页参数同样进预览。

- Oracle 的分页形态按 Hibernate 大版本分档：`ROWNUM` 包装或 `OFFSET … FETCH`
- 按方言输出分页语法，细则见 [Wrapper → SQL 预览 · 方言分页](./wrapper-preview#方言分页渲染)

### Map 参数条件查询（后缀算子）

不少自研 DAO 用 `Map<String, Object>` 传查询条件，靠 key 的后缀决定算子，这类调用行同样能直接预览：

```java
Map<String, Object> params = Map.of("name_like", "张", "age_ge", 18, "status_in", List.of(0, 1));
List<UserEntity> list = userRepository.findAllByParams(params);
```

渲染出 `WHERE name LIKE ? AND age >= ? AND status IN (?, ?)`，每个占位符在参数区都有对应的一行。

语句种类由方法名派生，实体从接收者的泛型或返回类型里取，取不到就不预览、不猜；key 按**最后一个** `_` 切分（`case_id_eq` 的属性名是 `case_id`），后缀大小写不敏感。

::: details 认领哪些方法名（何时看：自研 DAO 方法名没出预览）
固定清单，大小写敏感：

- 查询：`findAllByParams` / `findByParams` / `findListByParams` / `listByParams` / `queryByParams` / `selectByParams`
- 计数：`countByParams` / `countAllByParams`
- 分页：`pageByParams` / `pageQueryByParams`
- 删除：`deleteByParams` / `deleteAllByParams` / `removeByParams`
- 更新：`updateByParams` / `updateAllByParams`

通用的 `findAll` 只在实参里直接写了 Map 字面量时才按这条链预览，`findAll(spec)` / `findAll(Sort)` 不受影响。
:::

| 后缀 | 条件 |
|------|------|
| `_eq` / `_equal` / `_is`（或不带后缀） | `=` |
| `_ne` / `_neq` / `_noteq` | `<>` |
| `_gt` / `_greaterthan`、`_ge` / `_gte`、`_lt` / `_lessthan`、`_le` / `_lte` | `>`、`>=`、`<`、`<=` |
| `_like` / `_contains` / `_contain` | `LIKE`，值两侧加 `%` |
| `_likeLeft` / `_endsWith` / `_endWith` / `_likeL` | `LIKE`，值左侧加 `%` |
| `_likeRight` / `_startsWith` / `_startWith` / `_likeR` | `LIKE`，值右侧加 `%` |
| `_likeExact` / `_streq` | `LIKE`，不加 `%` |
| `_notLike` / `_notContains` | `NOT LIKE` |
| `_in` / `_notIn` | `IN (...)` / `NOT IN (...)` |
| `_isNull` / `_null`、`_isNotNull` / `_notNull` | `IS NULL` / `IS NOT NULL` |
| `_between` / `_notBetween` | `BETWEEN ? AND ?` |
| `_orderBy` / `_sort`、`_asc`、`_desc`、`_groupBy` | 进 ORDER BY / GROUP BY，不进 WHERE；`_orderBy` 的值写 `"desc"` 才降序，其余升序 |

条件 Map 由局部变量逐条 `put` / `putAll` 拼出时，按源码顺序合并初始化条目与后续变更还原完整 WHERE；静态判不出的条件块 / 循环内 `put`、`putAll` 源不可解析等形态不猜，已知条目照常出 SQL 并附非阻断降级提示（写预览同样带提示）；通用基类的 Map 参数查询也能解析。

IN 值框的多值对话框见 [Wrapper → SQL 预览 · 多值输入与集合字面量展开](./wrapper-preview#多值输入与集合字面量展开)。

::: details 不猜的三种情况（何时看：Map 参数预览缺条件或不出 SQL 时）
- 未知后缀只给一条「不支持的后缀: xxx」的提示并跳过这个 key，不出一条猜出来的 SQL
- `_in` 的值为空集合时按恒假条件 `1 = 0` 处理、`_notIn` 为空时按 `1 = 1`，都留一条说明；值为 `null` 字面量的条件直接跳过，并提示改用 `_isNull`
- 目前只认 Java 源码里的调用点；`_in` / `_between` 传入集合变量时只出一个占位符，`List.of(1, 2)` 这类字面量才逐项展开
:::

### Specification 与 QueryByExample

- `JpaSpecificationExecutor` 的 `findAll(Specification)` 链：`root.get` / `cb.equal` / `cb.and` 组合解析为 WHERE 条件
- `QueryByExampleExecutor`：`Example.of(probe)` 按 probe 实体非空字段生成等值条件（`ExampleMatcher` 定制器参与解析）

<GifPlayer src="/demo/jpa-criteria.gif" alt="CriteriaBuilder 组合条件的静态预览：光标压在 cq.where(cb.and(...)) 调用行上唤起预览，左侧列出 #username / #ageStart / #ageEnd / #statuses 参数框，右侧 SQL 把 cb.like / cb.between / cb.in / cb.isNull / cb.not 与 cb.and/or 逐条翻译成 WHERE username LIKE ? AND age BETWEEN ? AND ? AND status IN (?) AND email IS NULL AND NOT (status = 0) …" />

### JPQL / HQL

- JOIN 关系解析：关联路径按实体映射展开为真实 ON 条件，JOIN 图可视化可用
- 逗号式内连接 `FROM A a, B b`：副表 `B` 不再漏映射，表名 / 列名按实体映射展开，`SELECT b` 照常展开为副表列清单
- 子查询、聚合、`UPDATE` / `DELETE` JPQL（含 `@Modifying`）完整支持
- `SELECT u` 裸实体别名自动展开为列清单（详见 [XML / HQL 动态 SQL 预览](./xml-preview)）
- 无别名形态的 HQL 同样映射：`WHERE stationCode = ?` 这类裸属性转列名（`STATION_CODE = ?`），嵌入段（如 `updateInfo.BE_DELETE`）占限定符位时按嵌入映射产出裸列名，与 Hibernate 真实语义一致
- HQL 里解析不出的属性路径不再被整条删掉——条件照原样保留，面板点名是哪一段，不会悄悄少一个过滤条件；方法体里没有直接 DAO 调用、只把 HQL 交给 helper 时，预览入口见下文「更多入口」

::: details HQL 交给 helper 时（何时看：方法体里没有直接 DAO 调用，或开了「上一层」开关）
HQL 在业务方法里拼好、存进局部变量，再交给一个 helper 去执行时，过去这两行都没有预览入口：DAO 调用在 helper 里，HQL 字面量在调用方，静态求值链到方法边界就断了。现在两头都有图标：

- **定义处**：方法把 HQL 存入局部变量并外传给 helper、方法体内又没有直接的 DAO 调用时，方法名行出一枚预览图标，点开就是这段 HQL。方法体内已有能预览的 DAO 调用时让位，同一条 HQL 不会出两枚图标
- **调用行**：`getUniqueResult(label, hql, names, values)` 这类把 HQL 传给 helper 的那一行也出图标，前提是 helper 有源码、HQL 形参直通它体内的 DAO 调用。这枚图标受设置项「在调用处也显示预览图标（上一层）」控制，默认关闭

只跟一层：实参本身又是上层形参的多层透传不出图标，helper 在 jar 里没有源码时同样不出。
:::

### setParameter 参数链

<GifPlayer src="/demo/jpa-param-chain.gif" alt="setParameter 链预览：字面量与枚举常量已自动预填参数框、同名参数多次设置给出灰字提示，往形参填值后 SQL 里的占位即时变成实值" />

`em.createQuery(...).setParameter(...)` 链式调用完整参与预览，参数面板与渲染结果保持一致：

- **字面量与枚举常量自动预填**：实参为字面量或枚举常量的调用（`setParameter("status", OrderStatus.PAID)`）自动把值预填进参数框，无需手动录入
- **按名回填**：命名占位（`:status` 等）按参数名配值，同名占位复用同值；渲染与「复制可执行 SQL」均与 `setParameter` 书写顺序解耦，混入位置参数时保守按序回填
- **同名写重提示**：同名参数被多次 `setParameter` 时，参数区尾部出现灰字提示（运行时以最后一次为准）

## 嵌入与实体映射

### 嵌入值对象（@Embedded）

嵌入值对象字段（`@Embedded` / `@Embeddable` / `@EmbeddedId`）按宿主表列展平参与预览；派生查询方法名里的嵌入段驼峰路径（`findByUpdateInfoCreatedTimeAfter` 这类）也能解析到真实展平列——WHERE / ORDER BY 不再产出 `update_info_created_time` 这类伪列。

<GifPlayer src="/demo/jpa-embedded.gif" alt="嵌套嵌入派生查询预览：address.zipcode.zip 逐段穿透展平为 cust_zip，bizAddress.street 按 prefix 展平为 biz_street（前缀只拼一次、不出现 biz_biz_street）" />

::: details 嵌入展平规则（何时看：嵌入字段列名不符预期时）
一句话：**覆写名就是最终列名，`prefix` 只补在没被覆写的列上，判不出时不猜**。

- **覆写规则**：`@AttributeOverride` 支持 JPA 规范的点路径覆写（`name="zipcode.zip"`）——点路径优先、裸名兜底，类级覆写键随嵌套链传递。嵌套点路径按**逐段累积**解析（`address.zipcode.zip` → 覆写列 `cust_zip`），中间段（`Zipcode`）参与匹配，不再退化成下划线拼接的伪列
- **`prefix` 与覆写同时出现**：**覆写名即最终列名**——`prefix` 只拼在没有覆写声明的列上，不会出现 `biz_biz_street` 这类双拼
- **前缀**：Spring Data 形态下裸 `@Embedded` 按 `prefix` 展平列名，`@Embedded.Nullable` / `@Embedded.Empty` 捷径注解正确识别（同一值对象多处嵌入各按前缀展开，防撞车）；派生查询的嵌入段解析覆盖 WHERE / ORDER BY（含 `Sort.by` 字面量属性），SELECT 全列展开与 `@Query` JPQL 链本就正确
- **混合注解**：MyBatis-Plus 与 jakarta 嵌入注解共存的混合注解实体（`@TableName` + `@Embedded`）同样展平为宿主表列，Wrapper 侧口径见 [Wrapper → SQL 预览](./wrapper-preview)
- **诊断**：展平失败会被点名，提示直接给出宿主类、字段名、字段类型与降级后的列名。实体打在依赖 JAR / lib 模块且该模块无自己的命名配置时，嵌入列命名探测按「实体所在模块 → 查询宿主模块」级联判定，列名不再丢嵌入前缀；命名档判不出时改按已绑定数据源的真实列名核对——两个候选列都在库里就不猜，你显式设置过的命名档不会被改判
:::

::: details 继承链实体列解析（何时看：实体继承父类，或 JOINED / TABLE_PER_CLASS 映射出现降级注释）
- **普通继承**：实体继承父类（含抽象类）时，HQL / JPQL 预览照常解析出完整列清单——父类映射的列一并纳入，不会因列清单暂时为空而降级为 `x.*`；`@Entity(name = "...")` 自定义实体名同样能反查到实体类
- **继承策略与降级**：`@Inheritance(JOINED)` / `TABLE_PER_CLASS` 策略下父类字段实际存于父表或各子类独立表，预览按单表口径合并列清单并附边界说明注释。实体确实解析不了时，降级注释分两档——「实体不可解析」与「实体可解析但列为空（提示检查继承链父类映射）」，诊断方向可区分
:::

### hbm 命名查询

Hibernate XML 映射（`.hbm.xml`）里的命名查询同样可预览，查询名所在行左侧出 gutter 图标，点击或按快捷键预览：

- `<query>`（HQL）按实体到表的映射转换出 SQL
- `<sql-query>`（原生 SQL）把 `:param` 命名参数回填为 `?` 占位
- Java 侧 `session.createNamedQuery("实体.方法名")` 在 `@NamedQuery` 注解里未命中时，自动回落到 `.hbm.xml` 里的同名定义，HQL 与原生 SQL 都能出预览

## 已知边界

- `JpaSort.unsafe` 函数注入形态不做转换（安全边界，标注提示）
- 异步返回（`CompletableFuture`）与 Repository 实现类 SPI（如 Envers 审计）不在预览范围
- **同名实体歧义**：两个模块里都有 `User` 这类同名实体时，按「HQL 所在模块的可见性」优先解析；同层多个可见候选时不替你挑，通知里列出全部候选，每个候选带一个「改用完整类名 X」的动作

::: details 同名实体歧义（何时看：通知里出现多个候选时）
点了「改用完整类名 X」就把 HQL 里的实体名换成全名，写全名后不再受模块依赖准入的限制；候选与当前模块没有任何依赖关系时不被采用，同样挂在通知里让你选。
:::

相关页面：[Wrapper → SQL 预览](./wrapper-preview)、[SQL 日志工具窗口](./sql-log)（Hibernate / JdbcTemplate 日志捕获）。

> 对这个功能有建议或遇到问题？[直达需求反馈池](/about/feedback?category=jpa)
