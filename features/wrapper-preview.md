---
title: "MyBatis-Plus Wrapper 预览最终 SQL（不启动项目，参数自动回填）"
description: "查看 MyBatis-Plus Wrapper / LambdaQueryWrapper 生成的 SQL——不启动项目、不连数据库，静态解析 Wrapper 链即时预览，参数回填、15 种方言分页渲染。"
---

<script setup>
import GeoFacts from '../.vitepress/theme/components/GeoFacts.vue'
</script>

# Wrapper → SQL 预览

<GifPlayer src="/demo/wrapper-preview.gif" alt="Wrapper → SQL 预览演示" />

<GeoFacts />

查看 MyBatis-Plus Wrapper / LambdaQueryWrapper 生成的 SQL——把 Java 源码中的调用**静态解析为可预览 SQL**，无需启动项目、无需连接数据库。

## 触发方式

| 方式 | 操作 |
|------|------|
| gutter 图标 | Wrapper 锚点行左侧图标，**左键**直接弹出 SQL 预览；**右键**弹菜单可选「预览 SQL」或「最近执行记录」 |
| 右键菜单 | 光标置于 Wrapper 上 → 右键 → `Convert to SQL` |
| 快捷键 | `Alt+Shift+Q`（macOS `Option+Shift+Q`） |

其他预览图标（注解 SQL、XML、JPA/HQL 等）仍是单击直接预览。

## 支持的写法

### Wrapper 类型

- `LambdaQueryWrapper` / `LambdaUpdateWrapper` / `LambdaDeleteWrapper`
- 字符串版 `QueryWrapper` / `UpdateWrapper` / `DeleteWrapper`
- `MPJLambdaWrapper` / `MPJQueryWrapper` 联表查询
- `service.lambdaQuery()` / `service.lambdaUpdate()` 等服务链
- 自研 Wrapper 子类（MPJ 套壳封装）：`CustomJoinWrapper extends AbstractLambdaJoinBaseWrapper<…>` 这类把 MPJ 整套复制改名、或再包一层的 Wrapper，沿类型父链识别（全限定名前缀、接口同名组合，依赖未索引时按链方法兜底）——声明行与 `selectJoinList` / `selectJoinOne` / `selectJoinMap` / `selectJoinCount` 调用行都能直接预览
- join 消费族另有守卫：wrapper 没被识别时不输出 `WHERE id IN (?, ...)` 这类凭空条件的 SQL

::: details 边缘写法（何时看：声明没写泛型，或 `delete(null)` 这类空参调用）
**没写泛型也能回推实体**：字符串版 `QueryWrapper` 声明与构造都没写泛型（裸 `QueryWrapper qw = new QueryWrapper()`）时，从消费方法形参（如 `search(QueryWrapper<XxEntity> wrapper)`）回推实体，照常出真实 SQL；面板元信息行写明「实体来源: 方法形参 `QueryWrapper<XxEntity>`（search 第 N 行）」，与源码里明写的泛型区分开。

**空参调用同样有入口**：`mapper.delete(null)` / `service.remove(null)` / `mapper.update(entity, null)` 这类「没拼任何条件」的调用行也挂 gutter 图标，面板给全表删除 / 更新的红字警示；非 MyBatis-Plus / JPA 接收者（如 `redisTemplate.delete(null)`）不亮图标。
:::

### 其他 ORM / JDBC 写法

同样以行内 gutter 图标触发，预览体验一致（均为第一阶段 MVP 覆盖，个别冷门方法形态以插件实际识别为准）：

| 写法 | 示例 |
|------|------|
| [JdbcTemplate](https://docs.spring.io/spring-framework/reference/data-access/jdbc/core.html) 字符串 SQL | `jdbcTemplate.queryForList("select * from user where id = ?", 1L)` |
| 自研 DAO 字符串 SQL | `beanCruder.selectList(User.class, "select ...")` |
| [xbatis](https://xbatis.cn/)（原 mybatis-mp） | `QueryChain.of(userDao, UserEntity.class).eq(UserEntity::getStatus, 1).toList()` |
| [Easy-Query](https://www.easy-query.com/)（proxy 风格） | `easyEntityQuery.queryable(Topic.class).where(o -> o.id().eq("123")).toList()` |
| [MyBatis Dynamic SQL](https://mybatis.org/mybatis-dynamic-sql/) | `SelectDSL.select(...).from(userTable).where(id, isEqualTo(1)).build().render(...)` |
| [Querydsl](https://github.com/querydsl/querydsl) | `queryFactory.selectFrom(QUser.user).where(QUser.user.status.eq(1)).fetch()` |

::: details 字符串 SQL 的解析口径（何时看：参数没回填，或调用行没出图标）
**JdbcTemplate 字符串 SQL**：命名参数 `:name` 按名回填，`StringBuilder` 拼接自动聚合。

**自研 DAO 字符串 SQL**：字符串实参调用行出图标；方法定义名行（方法体内有此类调用）同样出图标。
:::

::: details 解析不到时怎么表现（何时看：预览出现红字，或 SQL 比预期少一段时）
解析器认不出的写法不会被静默丢掉——你写了它而 SQL 里没有，面板就用红字点名；点名带实参（`eq(badCol, 2)` 而不是光秃秃的 `eq`），实参不同的各报一条，一模一样的合并。

- 查询链的条件全丢、又没有任何已知条件时不提供预览，面板写明「为避免输出缺少 WHERE 的全表 SQL，此处不提供预览」；链上没有解析不了的方法（如 `new LambdaQueryWrapper<>()` 这样的空链）或已有其它已知条件时照常预览，后者仍会红字提示有方法没解析
- UPDATE / DELETE 条件全丢则照常渲染，同时给出「无 WHERE 条件，将更新全表数据」或「无 WHERE 条件，将删除全表数据」的红字横幅
- `last(...)` 写多次只认最后一条，与 MyBatis-Plus 的单槽覆盖一致；删除族的 `last("AND …")` 尾缀与实体更新语句的 `last(...)` 照常渲染
- MPJ 的 `selectAll(Address.class, "a")` 按传入实体的列展开，第二个字符串是这些列的表别名；只传一个参数时用主表别名
:::

## 功能特性

按面板区域分组：参数 → 渲染 → 执行 → 导出。

### 语句类型与预览目标

预览面板顶部元信息行写明语句类型是怎么判出来的：「类型依据: `remove()` 消费（第 235 行）」——判型依据直接可见，不用翻源码猜。

同一个 wrapper 变量在多处被消费时（真实工程常见：同一个变量先 `update(entity, w)`、重新赋值后再 `delete(w)`），工具栏出现「语句: UPDATE」切换入口，列出该变量的全部消费档位（带方法名与行号），按需切换预览目标，悬停也能看到全部候选。

判型的边界如实可见：

- 判型取离光标最近的一条消费——优先锚点所在语句内的调用，其次锚点之后最近的一次；「声明与消费分离」（`w = new …; service.remove(w);`）判 DELETE
- 重新赋值即分段：锚点在哪一段就只收那一段的条件，赋值前拼的条件不会串进赋值后的语句
- `list.remove(wrapper)` / `map.remove(k, wrapper)` 这类 JDK 容器上的同名调用不参与判型——方法名撞上不等于 SQL 消费

::: details 实体更新语句的 SET 按列拆参数（何时看：想在 UPDATE 里只改某一列的值）
`update(entity, wrapper)` 预览的 SET 部分逐列给出参数来源：每列各占一行（如 `patch.order_no`），填哪个改哪个。

`setEntity(entity)` 同样按列拆开：实体全列展开出来的每个条件各占一个独立参数键（`query.id`、`query.password`…），左侧参数栏改哪个框只影响对应的那一个条件，点「清除」也只作用于该条件。`setUpdateEntity` 与 `updatable(entity)` 的全列 SET 同一口径。
:::

### 动态条件勾选

`.eq(true, ...)` 等布尔重载条件可在左侧面板勾选/取消，SQL 实时重渲染。

<GifPlayer src="/demo/wrapper-params.gif" alt="预览面板动态条件取消勾选 username 后 WHERE 实时少一个条件，勾回还原；参数框填值（tom / 1，不带引号）后 ? 即时替换为 'tom' / 1——引号由插件按字段类型决定" />

像 `eq("status", 1)` 这种没带判断条件的写法是**固定条件**，运行时恒参与。面板里同时有固定与动态条件时，标题行多一个默认不勾的「含固定」复选框：不勾时「全选 / 全不选」只动动态条件，勾上才连固定条件一起处理。勾选态在本次 IDE 会话里跨预览记住。

### 参数回填

- `?` 占位符替换为实际值
- LIKE 参数自动拼百分号，`LIKE '%value%'`
- 按字段类型决定是否加引号（数值类型不加引号，字符串加引号）
- 配置数据源后可按数据源真实列集合校正列名（设置页「按数据源校正列名」，默认开）

::: details 列名校正边界（何时看：实体字段名与库列名不一致时）
实体字段名与库真实列名不一致（字段 `orderID`、列为 `order_id`）时，仅在能唯一确定是哪一列才改写，歧义保持原样；无可用数据源时与关闭该开关完全一致。
:::

#### 多值输入与集合字面量展开

IN 参数的值框右侧内嵌一枚列表图标（悬停提示「编辑多个值：打开对话框，在当前值上续写或微调（一行一个值）」），点开多值对话框一次录入多个值：空框标题「粘贴多个值」，已有内容时标题「编辑多个值」并回显当前值；对话框**不读系统剪贴板**，粘贴请自己按 `Ctrl+V`。底部实时显示「已识别 N 项」，超过上限改说「仅取前 N 项（输入共 N 项）」。一行一个值，也认逗号分隔、`'单引号'` / `"双引号"` 与整段 `IN (...)`；`Ctrl+Enter` 或点「确定」写回成单行逗号分隔形态。

图标只挂在会真正拆分多值的值框上——IN 参数、XML `<foreach>` 与 iBatis `<iterate>`，单值参数框不出现；详见 [XML 预览 · 参数面板](./xml-preview#参数面板) 与 [iBatis 预览 · 参数面板](./ibatis-preview#参数面板)。对话框的「确定」/「取消」跟随插件语言（该批共覆盖 7 个对话框）。

::: details 集合字面量的展开（何时看：`in()` 里写的是 `List.of(...)` 或空集合）
`in(col, List.of(1, 2, 3))` 等集合字面量按元素逐项展开成多个 `?` 占位；空集合 `List.of()` / `Arrays.asList()` 的条件省略，但在面板红字留痕，不静默消失。
:::

#### 条件 Map 构建与长 SQL 折行

用局部变量逐条 `put` / `putAll` 拼出来的条件 Map，静态还原时按源码顺序合并初始化条目与后续变更，WHERE 完整呈现而不是只剩空 Map 或第一段。静态判不出的形态（条件块 / 循环里的 `put`、重新赋值或交给别的方法、`putAll` 源不可解析）不猜内容：已知条目照常出 SQL，面板附一条非阻断降级提示（写语句预览同样带）；通用基类的 Map 参数查询也能解析，详见 [JPA / Hibernate SQL 预览 · Map 参数条件查询](./jpa-preview#map-参数条件查询-后缀算子)。

::: details 长 SQL 的软折行（何时看：SQL 很长，想知道折行会不会影响复制出来的文本）
长 SQL 按视口在面板宽度内折行显示，不横向滚动；折行只作用于展示文本，SQL 正文与复制产物逐字不变。
:::

#### 参数预设与参数历史

参数区支持保存具名参数组合（「管理预设」），填过的值也会被自动记住（「默认预设」）。两类记忆都**按声明方法隔离**：键里带上方法签名，两个方法各自的参数互不串味；**预设永久绑定方法**——保存时记住所属方法，之后改写 SQL 文本（换参数名、调整结构）仍按方法命中。旧版本的全局预设在首次命中时自动迁移到方法作用域，不需手工重存。

<GifPlayer src="/demo/preset-method-binding.gif" alt="参数预设永久绑定方法：在 WrapperExtServiceImpl 的 listByNotAndNested 预览里，从预设下拉切到 tom-query，username 参数自动回填 tom、SQL 实时变 username LIKE '%tom%'；手工改写 SQL 文本（deleted = 0 改 1）后再次切换预设，参数照常回填——绑定在声明方法上，不因文本改写丢失" />

### 运行期拼接的 SQL 可以填值

Java 里运行期拼接出来的语句（字符串变量、三元、循环 `append`）不只是注释占位——参数区为每个运行期占位建一行「运行时值 #N · 类型」，按语义给控件：

| 占位形态 | 控件 |
|---------|------|
| 单值 | 填字符串 / 数字 / 布尔 / NULL |
| 循环 | 填一组值，按代码里的模板展开 |
| 三元 | 选真 / 假分支 |
| 可选片段 | 勾「包含这段」决定是否拼进语句 |

填值后**预览 / 复制可执行 SQL / 导出回放脚本 / 直接执行**四条链路取同一份文本；值按字面量渲染（`O'Brien` → `'O''Brien'`）。**留空即原样**，不影响任何既有行为。

::: details 循环内拼接的降级占位会说什么（何时看：占位那行显示的是摘要而不是具体值）
取 `append` 的字符串字面量做模板摘要，变量 / 调用 / 三元条件替 `…`，占位因此信息完整，不只一句「运行时重复执行」。
:::

<GifPlayer src="/demo/ib3_runtime_fill.gif" alt="运行期拼接的 SQL 可以填值：listByOptionalIf 预览的「运行时值」行 keyword 填 111 点刷新，SQL 出现 AND order_no LIKE '%111%'；minAmount 填 111 刷新后 AND amount >= 111 就地出现；取消勾 minAmount 的「包含这段」再刷新，对应整段收起、ORDER BY id DESC 仍在" />

### 方言分页渲染

按当前方言把分页子句渲染成该库真实接受的形式，共 15 种方言，验证口径见[方言支持矩阵](./dialect-support)。

| 方言 | 分页语法 |
|------|---------|
| MySQL / MariaDB / GoldenDB | `LIMIT [offset,] count` |
| OceanBase（MySQL 模式） | `LIMIT [offset,] count` |
| DM（达梦） | `LIMIT [offset,] count` |
| PostgreSQL / openGauss | `LIMIT count OFFSET offset` |
| KingBase（金仓） | `LIMIT count OFFSET offset` |
| GaussDB / HighGo（瀚高）/ Vastbase（海量） | `LIMIT count OFFSET offset` |
| SQLite / H2 | `LIMIT count OFFSET offset` |
| Oracle | 按 Hibernate 大版本分档：5.x → `ROWNUM` 包装；6.x + 12c → `OFFSET … FETCH`（细则见下） |
| SQL Server | `OFFSET {offset\|0} ROWS FETCH NEXT count ROWS ONLY` |

::: details Oracle 三档判定与 SQL Server 的 ORDER BY 补位（何时看：分页形态和你预期的不一样，或产物在真机报语法错）
**Oracle 按 Hibernate 大版本分档**：5.x（含 `Oracle12cDialect`）把整条语句包成 `ROWNUM` 子查询（`SELECT * FROM (…) WHERE ROWNUM <= m`；带 offset 时双层包装、外层 `WHERE rownum_ > n`）——Hibernate 5.x 的 `LimitHandler` 对 Oracle 从不输出 `FETCH FIRST`，11g 也没有这个语法；6.x + 12c 才用 `OFFSET n ROWS FETCH NEXT m ROWS ONLY`（无 offset 时 `FETCH FIRST m ROWS ONLY`）。定档靠三项探测：`hibernate-core` 版本、`javax` / `jakarta.persistence` 命名空间、`hibernate.dialect` 配置；都判不出时按 `OFFSET … FETCH` 渲染（12c+ 合法），面板给一条信息级提示说明「分页形态未定档」。

**SQL Server 要注意一点**：`OFFSET … FETCH NEXT` 必须跟在 `ORDER BY` 之后，没有排序时预览自动补 `ORDER BY (SELECT NULL)` 占位（T-SQL 社区标准写法，表示「不指定顺序」），否则产物在真机直接报 `Incorrect syntax near '0'.`；已有排序不补。

OceanBase 与 openGauss 的 upsert 冲突子句亦按各自真实形态渲染（openGauss 实为 `ON DUPLICATE KEY UPDATE` MySQL 形态，非 PG 的 `ON CONFLICT`）。
:::

::: details 方言族怎么分（何时看：想知道某驱动算哪门方言）
- **GaussDB 独立方言**：从 openGauss 的并入形态拆出，设置页下拉、日志库角标与 MCP 方言名都如实显示 GaussDB
- **瀚高 HighGo**：`jdbc:highgo:`，独立方言
- **海量 Vastbase**：`jdbc:vastbase:` / `jdbc:dws:iam:`，独立方言
- **金仓不被误认**：PG 协议版驱动（`postgresql-for-kingbase`）不被当成 PostgreSQL
- **GoldenDB**：`jdbc:goldendb://`，作为第 15 种方言并入 MySQL 族行——分页 `LIMIT [offset,] count`、反引号标识符、upsert `ON DUPLICATE KEY UPDATE`、`DELETE ... LIMIT` 文法级支持
- **预览形态**：GaussDB / 达梦 / 瀚高 / 海量四种方言下为完整模式，表 / 列补全可用
:::

<GifPlayer src="/demo/dialect-pagination.gif" alt="方言分页：设置页数据库方言从 MySQL 切到 Oracle 后，同一处重新预览，分页子句由 LIMIT 5, 5 变为 ORDER BY id DESC OFFSET 5 ROWS FETCH NEXT 5 ROWS ONLY，表名引号也从反引号换成双引号" />

带 `Page` / `IPage` 参数的语句按 MyBatis-Plus `PaginationInnerInterceptor` 的运行时行为模拟分页：预览在原语句后**尾追分页子句**。

::: details COUNT 产物的触发条件与开关（何时看：面板底部没出现 COUNT 语句，或它出现在你不想看的地方）
**并列产出**：分页预览还会并列产出一条 COUNT 包裹语句（`SELECT COUNT(*) FROM (原SQL) TOTAL`，带注释说明出处）；它附在面板底部，需要滚到底才看得到。设置页「SQL 预览」子页可关掉整个模拟，或用「附分页 COUNT 查询预览」单独关掉 COUNT 那半。

**`searchCount=false`** 与手写 LIMIT 的语句只产其一。

**只跟随真正的分页消费**：`service.page(Page, wrapper)`、`selectPage` 这类调用，或带 `IPage` 形参的 mapper 方法。用 `wrapper.last("limit 20")` 拼出来的 LIMIT 不算分页——预览照常渲染那条 LIMIT（形参还会显示成 `?` 占位等回填），但不会再附一条 COUNT，条件构造器的字符串追加触发不了 MyBatis-Plus 的 COUNT 查询。
:::

<GifPlayer src="/demo/pagination-sim.gif" alt="分页拦截器模拟：XML 语句带 IPage 形参时，预览在原 SQL 后尾追 LIMIT 并并列产出带注释的 COUNT 包裹语句 SELECT COUNT(*) FROM (…) TOTAL" />

写语句的 `LIMIT` 尾段同样按方言能力落地：`last("LIMIT 5")` 在 openGauss / GaussDB 上照常出现在 `UPDATE` / `DELETE` 末尾；金仓、瀚高不支持，尾段丢弃并由执行前自检提示；联表 UPDATE 不渲染 `LIMIT`，末尾留注释说明。

### JOIN 关系图

联表查询预览附带 JOIN 关系图，走 IDEA 原生 Diagrams 引擎渲染（设置页可切回自绘渲染）。

<GifPlayer src="/demo/join-diagram.gif" alt="JOIN 关系图：MPJ 联表预览切到「JOIN 图」标签页，IDEA 原生 Diagrams 渲染 user / user_address / area 三表节点（列、类型与数据库注释）与 ON 关系连线，可与 SQL 标签页来回对照" />

::: details 节点列口径与渲染行为（何时看：关系图节点列不全或渲染异常时）
JOIN 表与主表同口径绘制实体整表列——超过 50 列的宽表只留主键列，SQL 引用到的列追加在实体列之后；数据源里存在而实体未映射的列也会补进节点，带数据库 COMMENT 与真实类型。列注释来自实体注释与数据库 COMMENT 两路，实体没写注释时取数据库。渲染期间显示加载指示，渲染失败时落错误页并显示原因摘要。
:::

### 安全警示

<GifPlayer src="/demo/danger-warning.gif" alt="把预览 SQL 改成无 WHERE 的 UPDATE 后点「执行 SQL」，确认弹窗升级为无界写警示并逐类列出命中特征" />

UPDATE / DELETE 缺少有效过滤条件时，点「执行 SQL」的确认弹窗升级为无界写警示：标题与按钮形态不变（仍是「确认执行」+ Yes / No，不多加一步），正文改为逐类列出静态检查命中的特征——

- 无 WHERE 条件——语句将作用于全表
- 存在恒真条件（如 `1=1`）——WHERE 不起过滤作用
- OR 分支含恒真条件——任意行都会命中
- LIKE 为纯通配（如 `'%'`）——等价于无过滤
- WHERE 只有常量表达式——没有任何列引用

判据是对 SQL 语法树的静态分析（与回滚视图的弱谓词警示同源）；解析失败按最高风险处理，但始终只走这一次确认。不含上述特征时文案保持原样。

::: details 执行前自检的另外两类发现（何时看：确认弹窗里列出了方言能力缺口或未识别列）
同一个确认弹窗还承担**执行前自检**，把另外两类发现一并列出：

- **方言能力缺口**——语句用到了当前方言不支持的形态：`DELETE ... LIMIT n`（行数上限被静默丢弃，可能影响远多于预期的行）、无原生 UPSERT 形态（降级为纯 INSERT，行已存在时会失败）、`SET IDENTITY_INSERT` 包装（本方言不用该包装，可能是其它方言的遗留产物）
- **未识别列**——预览里对不上数据源真实列的列名，会带上「是否想写 xxx」的建议

两类发现与无界写特征共用同一个弹窗、不新增步骤；都没命中时确认文案逐字不变。
:::

### 静态性能建议

<GifPlayer src="/demo/perf-advice.gif" alt="预览一条单表 LAMBDA_QUERY 时，面板顶部元信息行下方出现静态性能建议分段：红色 ⚠ 的「LIKE '%xxx' 含前导通配符 —— 无法利用 B-Tree 索引，建议改用全文搜索或后缀匹配」；悬停元信息行可看全部建议全文（含 ℹ 前缀的 INFO 级条目，如「ORDER BY 无 LIMIT」）" />

预览出 SQL 的同时，面板顶部元信息行下方按静态规则逐条给出性能建议；红前缀 `⚠` 为警告、蓝前缀 `ℹ` 为提示，与 EXPLAIN 的真实执行计划同屏对照。可见文案按宽度预算截断（补 `…`），**悬停可看全文**。

::: details 静态规则覆盖的常见形态（何时看：想知道某条建议对应哪种写法，或没收到预期提示）
- `SELECT *`（含 JOIN 时冗余字段传输更明显）
- 查询或写操作没有 `WHERE` 条件（全表扫 / 全表改风险）
- `LIKE '%xxx'` 前导通配符（B-Tree 索引无法利用）
- `ORDER BY` 没有 `LIMIT`、`ORDER BY RAND()`、`ORDER BY` 的列不在 SELECT 列表
- `JOIN` 缺少 `ON` 条件（笛卡尔积风险）
- 列被函数包裹、隐式类型转换（都会让索引失效）
- 子查询嵌套过深、关联子查询（每行外查询执行一次）
- `IN` 子句过长、深分页的大 `OFFSET`
- `UNION` 未用 `UNION ALL`、`GROUP BY` 没有聚合函数
:::

::: details IN 列表规模规则（何时看：IN 项数很多，想知道会不会报错）
单个 `IN (...)` 的项数超过目标方言硬限就告警——Oracle 系（Oracle / 达梦 / 金仓）1000 项、SQL Server 2100 项、PostgreSQL 族（PostgreSQL / openGauss / GaussDB）65535 项。超限在真机是运行时直接报错，不是变慢；达梦与金仓的上限未在真实实例上取证，文案会写明这一前提。规则只报告、不改写，要不要拆批由你决定。
:::

信息各归各位：警告正文只在顶部黄色横幅里出现一次，元信息行不重复贴；性能建议占工具栏下方整行，放不下时尾部省略、悬停给全文。这一行建议不是 Wrapper 链独有——注解 SQL、mapper XML、iBatis 语句、`<pages>` 数据源与 JPA / HQL 各条预览链走同一套静态规则。工具栏的复制按钮跟着屏幕变文案：有错误或警示时是「复制错误信息」，只有性能建议、没有错误时是「复制诊断信息」，复制内容与屏幕一致。

### 实体字段的识别口径

预览展开实体列认的是「真机语义」，不是类里出现的每一个字段：

- 静态常量（`TABLE_NAME`、日志器等）不当表列
- 父子类同名字段只留子类那一条——`@TableLogic` / `@TableId` / `@Version` / `@TableField` 随子类字段生效
- 参数类型提示与 XML 属性补全同步去噪：`serialVersionUID` 不出现在候选里，`@类@` 静态成员补全不受影响
- 父类文件改过之后预览立即按新字段解析，不沿用旧缓存

### 逻辑删除注入

实体含 `@TableLogic` 时自动追加 `AND deleted = 值`（值可在设置页配置，默认 0）。

<GifPlayer src="/demo/interceptor-injection.gif" alt="逻辑删除注入开关：设置页 SQL 预览子页关掉「逻辑删除实体查询/删除自动追加 AND deleted = 0」后，同一处重新预览，WHERE 末行的 AND deleted = 0 立刻消失、下面的 ORDER BY 上移一行" />

### 执行 SQL

IntelliJ IDEA Ultimate + Database 插件环境下，预览后自动创建临时 .sql 文件，`Ctrl+Enter` 执行。预览弹窗为非模态——执行时如密码过期，IDEA 的输入框不会被遮挡；执行失败的错误直接显示在面板内，不弹模态框。

打开预览只显示 SQL，执行控制台在你第一次执行（或切换数据源）时才准备，补全不跟着失灵。打开 mapper 文件时后台还会预热一次预览装配（只算不建界面），把冷启动成本挪到你点击之前。

面板状态行会如实说明当前数据源是怎么来的：活控制台绑定显示「已绑定」；只有记忆命中时显示「数据源（上次使用）」或「数据源（本模块上次使用）」——多模块工程里各模块记住各自上次用的源，不会串到别的模块的库；都没有则提示「未绑定数据源（在控制台执行一次查询即可绑定）」。

::: details 数据源绑定与记忆（何时看：状态行显示的不是你要的库）
**三道记忆**：先是控制台绑定身份，其次是 UUID 与名字两级记忆；数据源改名或 IDE 重建会让后两级同时落空，这时还有第三道兜底：按「URL + 用户 + 库名」的连接事实指纹恢复——唯一命中就静默复用，不每次弹选择器；命中多条歧义则一律交给你选，不猜。

**按绑定身份复用控制台**：预览头部绑定的是哪个库，就落在那个库的控制台上执行，不会出现「预览显示已绑定 A 库、执行却跑在 B 库的既有控制台」的错位；你显式换过源之后，数据源选择器恢复完整的数据源列表。
:::

<GifPlayer src="/demo/execute-sql.gif" alt="执行 SQL 全流程：预览 car_device_info LEFT JOIN station_info 的联表链 → 点「执行 SQL」→ 生成临时文件 mpsql-exec.sql 并提交 mpj_demo@localhost 执行 → 预览窗内 Output / Result 1 页签返回真实数据网格（2 行，如 充电桩A-01），底部原生控制台同屏" />

#### 预览编辑器的 Schema 标注

预览 SQL 里的列名如果与数据源的真实列对不上，编辑器会用**红色波浪线**标出来，悬停给出建议列名——不用等执行报错才发现写错了列。标注只作用于预览生成的临时文件（含 `mpsql-exec.sql`），且**宁缺勿错**：冷缓存未就绪、JOIN 多表与 CTE 一律不标注。

#### 面板收尾动作

执行完想改 SQL 再跑一次，点执行视图头部的**「返回预览」**即可回到可编辑的 SQL。

面板底部四枚按钮里，**「复制 SQL 并关闭」**是蓝色主行动：一次复制当前 SQL 并关掉面板，比先点复制再点取消少一步。只读类动作（预估影响行数、EXPLAIN、回滚快照查询）走**只读旁路**，不替换你正在编辑器里看的 SQL——看结果开对应结果视图，继续编辑点「返回预览」。

<GifPlayer src="/demo/preview-copy-and-close.gif" alt="复制 SQL 并关闭：预览面板底部点蓝色主行动「复制 SQL 并关闭」→ 面板随即关闭，剪贴板拿到完整 SQL（含 JOIN 与 WHERE）" />

### DML 影响面预演

改完一条 UPDATE / DELETE，想知道它到底会动多少行——「更多」菜单里的「预估影响行数」把当前 WHERE 谓词改写成等价的只读 `COUNT(*)` 试算语句，经**只读旁路**对当前绑定数据源执行：不进共享控制台、不替换你正在看的 SQL。

<GifPlayer src="/demo/dml-impact.gif" alt="DML 影响面预演：预览面板「更多」→「预估影响行数」后，面板顶部出现蓝色加粗横幅「预估影响行数: 1」，悬停可看这次试算用的 COUNT 语句与目标表" />

结果以顶部独立横幅呈现（蓝色加粗），悬停可看试算语句、目标表与行数上限。`DELETE ... LIMIT n` 且方言支持时，横幅显示「≤n（DELETE LIMIT 上限）」，试算语句本身也包一层 `LIMIT` 子查询。

以下形态不做预演，只说明为什么不适用——**宁可不说，也不给一个错的数字**：

::: details 不预演的 6 种形态（何时看：点了「预估影响行数」却只看到一句说明）
| 形态 | 原因 |
|---|---|
| 语句无法解析 | 解析失败即无法保证改写等价 |
| 多语句 | 只支持单条 UPDATE / DELETE |
| 非 UPDATE / DELETE | 其他语句没有「影响行数」这个语义 |
| JOIN / 多表写 | COUNT 会把被 JOIN 匹配多次的行重复计数，数字必然偏大 |
| 无 WHERE | 全表 COUNT 就是全表扫描，正是执行确认里无界写警示拦的形态 |
| WHERE 过于复杂（超长子查询谓词） | 试算语句会极长且成本不可控 |
:::

没有绑定数据源时直接弹选择器，选定后自动重试。试算也受方言闸门约束：COUNT 按当前方言生成，与目标库方言不一致时 fail-closed，不会把另一语法族的 COUNT 送进目标库。

### 方言与数据源不匹配

预览方言与要执行的数据源方言对不上时（比如按 Oracle 渲染的 SQL 要提交到 MySQL），插件**只提示、不拦执行**：结果行给出一条灰色信息提示（不带按钮），SQL 照常提交到你选定的数据源。

这是有意的设计——方言是渲染与推断层面的事，不该成为执行层面的否决权；真正对不对，由目标库给出最准确的答案（比如 PostgreSQL 回 `ERROR: relation "user" does not exist`，MySQL 回语法错）。例外是**有一边方言未知**（渲染来源不明或目标数据源方言取不到）的写操作与 EXPLAIN——那不是「判断出冲突」而是「无从判断」，保持 fail-closed。

<GifPlayer src="/demo/dialect-gate.gif" alt="方言不一致时只提示不拦执行：预览按 PostgreSQL 渲染（方言：PostgreSQL 手动指定，SQL 呈 FROM &quot;user&quot; 双引号形态），点「执行 SQL」弹出数据源选择器（列出可用的 MySQL 源），选 mp_demo@localhost 后结果区出现「方言不一致：当前 SQL 由手动方言 PostgreSQL 渲染，所选数据源是 MySQL」的信息提示——不阻断，SQL 照常提交到所选数据源" />

::: details 判据透明与什么时候升级成错误行（何时看：想知道这次渲染凭什么算这个方言，或结果行是红的）
**判据透明**：这条 SQL 的方言来源、置信度与候选数据源标识，都可以在面板按需查看，不必猜插件是怎么判的。

**升级为错误行**：「自动重渲染失败」这类少数情况，提示升级为错误行并附「切换数据源」「方言设置」两个就地入口；真实执行报错时则是数据库自己的错误行，带「定位到出错语句」「复制错误信息」。
:::

### EXPLAIN 真实执行计划

预览面板按钮行的「执行计划」（英文界面 EXPLAIN）：选中数据源后点击，插件按当前方言把 SQL 包装成 EXPLAIN 语句提交原生数据库控制台执行，真实计划与面板顶部的静态性能规则标注同屏对照。EXPLAIN 免确认，无 DML 二次确认弹窗。

<GifPlayer src="/demo/explain-plan.gif" alt="EXPLAIN 真实执行计划：预览面板点「执行计划」（数据源已绑定 mpj_demo@localhost）→ 插件把 SQL 包装成 EXPLAIN 提交原生数据库控制台执行，下方 Output 页签返回真实计划表（id / select_type / table / partitions / type），与面板顶部「ORDER BY 无 LIMIT」静态性能规则标注同屏对照" />

| 方言 | 渲染形态 | 验证程度 |
|------|----------|----------|
| MySQL / MariaDB | `EXPLAIN <sql>`（原生表格行） | 真机通过 |
| PostgreSQL | `EXPLAIN (FORMAT JSON, VERBOSE) <sql>` | 真机通过 |
| KingBase（金仓） | `EXPLAIN (FORMAT JSON) <sql>` | 真机通过 |
| H2 | `EXPLAIN PLAN FOR <sql>` | 引擎级单测 |
| SQLite | `EXPLAIN QUERY PLAN <sql>` | 引擎级单测 |
| OceanBase（MySQL 模式） | `EXPLAIN <sql>`（文本计划树，非表格行） | 社区镜像引擎级实证（OB CE 4.3.5） |
| openGauss | `EXPLAIN (FORMAT JSON) <sql>` | 真机通过 |
| GaussDB | `EXPLAIN (FORMAT JSON) <sql>` | 官方文档级验证（真机留账） |
| HighGo（瀚高） | `EXPLAIN (FORMAT JSON) <sql>` | 社区镜像引擎级实证（V6.0.1，非厂商镜像） |
| Vastbase（海量） | `EXPLAIN (FORMAT JSON) <sql>` | 社区镜像引擎级实证（A 模式） |
| Oracle | `EXPLAIN PLAN FOR <sql>`（计划写入会话级 `PLAN_TABLE`） | 真机通过（Free 23 / XE 11g） |
| SQL Server | `SET STATISTICS XML ON; <sql>; SET STATISTICS XML OFF` | 真机通过（官方镜像 SQL Server 2022） |

「执行计划」与「执行 SQL」一样依赖已配置的数据源（Ultimate 的 Database 工具窗），未配置时会提示先配置。

::: details 方言能力矩阵与「查看计划树」（何时看：某个动作为什么在这条语句上不可用，或只想看一次结构化计划）
**Oracle / SQL Server 的计划落在哪**：Oracle 的计划行落在会话级 `PLAN_TABLE` 里、语句本身返回 0 行，面板会给出指引：在同一连接的数据库端另执行 `SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY)` 查看；SQL Server 的计划 XML 是语句执行后的附加结果集，在原生控制台的多结果页签里可见。

**方言能力矩阵**：预览面板顶部元信息行悬停可看——按这条 SQL 的实际渲染方言，列出 `EXPLAIN` / `DELETE ... LIMIT` / `UPSERT` / `IDENTITY 包装` 四项各自是「支持」还是不支持及原因。它是执行前自检与各动作可用性的解释面：某个动作为什么在这条语句上不可用，先看这里。

**查看计划树**：结果区「更多」菜单末项，点一下本次执行计划就走结构化视图——计划树、索引建议与上次计划的对比都在面板里看，**不改任何设置**。这个菜单项常驻，但 Oracle、SQL Server 这类文本 / XML 档的方言不做硬解析，点了会说明原因并回退原生控制台；没绑定数据源、社区版没有 Database 插件、或 SQL 里还有没填的 `?`，同样回退并给出原因。
:::

#### 跨次对比与计划历史（实验特性）

> 这一节的能力只在**结构化执行计划视图**里存在，且需要先在设置页「SQL 预览」组开启「预览面板内结构化渲染 EXPLAIN」（实验特性，默认关闭）；默认关闭时执行计划直接走原生数据库控制台，没有基线下拉与历史对比。

改完索引、加了条件之后计划变没变——本会话存过这条 SQL 的历史计划时，视图顶部会出现「选择历史基线对比（不重新执行 SQL）」与基线下拉，默认「上次执行（当前会话）」，把两次结果做树对齐 diff、标注 cost / rows 变化；节点按「结构路径 + 同型节点出现序」稳定标识，兄弟节点增删不会让后续节点串位。MySQL / MariaDB / 达梦 的表格族与 PG / KingBase / openGauss 的 JSON 族可比；Oracle / SQL Server 的文本计划诚实降级为不可比。

<GifPlayer src="/demo/explain-history-compare.gif" alt="结构化执行计划与基线下拉：同一语句第二次执行计划后，视图顶部出现「选择历史基线对比（不重新执行 SQL）」与「上次执行（当前会话）」下拉" />

默认只在当前会话内比较。要把计划留到下次开 IDE 还能比，需要在设置页「SQL 预览」组单独打开**「跨会话保留原始 EXPLAIN 计划」**——它默认关闭，因为原始计划未经脱敏，谓词里可能带业务值、凭据或密钥。

::: details 跨会话保留的隔离粒度与配额（何时看：要开这个开关，或计划没能存下来时）
开启后：

- 计划按「项目 + 数据源稳定 UUID + 方言 + 格式 + SQL 指纹」隔离，不会串到别的库或别的语句上
- 表格族（MySQL / MariaDB / 达梦）与 JSON 族（PG / KingBase / openGauss / 瀚高 / 海量 / GaussDB）按结构化快照保存；文本族（Oracle / SQLite / H2 等）按计划原文保存——**那些文本计划开启这个开关后也写进本地历史**，同样未脱敏
- 每条历史条目最多保留 5 份快照，单份序列化后上限 256 KiB（超限只跳过保存，当前显示的结果不受影响）
- 选历史基线做对比**只读**，不会重新执行 SQL
- 清除预览 SQL 历史会一并删掉已保留的计划；关闭这个开关只停止新增保存，不删已有计划

保存失败时会如实说明原因，不假装存上了：缺稳定数据源 UUID 或同项目历史条目时降级为「仅保留本会话」；计划过大时说明未保存；历史已清空或原条目被删时说明这次迟到结果没有写入。
:::

### 最近执行记录

想看 Wrapper 链最近一次实际执行长什么样——锚点图标右键选「最近执行记录」，插件从本次会话的日志里反查该位置附近的记录（同文件优先、行号 ±30 内排前），并打开浏览对话框。

::: details 浏览对话框的六条行为（何时看：要连续对比多条执行，或想找某个菜单项）
- **左侧列表**直接复用 SQL 日志面板的条目渲染（两行形态、类型色条、耗时与来源角标与日志页一致），支持 **Ctrl / Shift 多选**，状态行显示「已选 N 条」
- **右侧编辑器**展示参数还原后的可执行 SQL，**可直接编辑**——临时改字段值再复制，复制按钮与 Ctrl+C 都取改动后的文本；显示恒为格式化排版（长 SQL 不挤成一行），编辑器上方两枚图标按钮分别是格式化（幂等重排）与复制
- **多选时**右侧按行序拼接显示全部选中项（所见即复制），Ctrl+C 一次复制多段
- **打开预览**取最后交互的那一行；双击条目同样打开完整预览，且预览后对话框保持在场，便于连续对比多条
- **右键菜单**与 SQL 日志页同源六件：复制时间戳（受「显示时间戳」开关门禁，关闭时置灰）、屏蔽此 SQL、发送到 SQL → Java、发送到日志转 SQL、跳转到 Java、跳转到 Mapper XML（定位不到即隐藏）；**不含删除**——对话框是浏览视图，不改动全局日志缓冲
- 对话框为非模态、可拖拽、尺寸位置记忆；**空命中也弹对话框**，由状态行给出空态文案（不是一闪而过的通知）
:::

前置条件：日志捕获已开启且捕获过该位置的执行，详见 [SQL 日志工具窗口](./sql-log)。

### 「更多」菜单里的低频动作

预览面板按钮行只放高频动作，其余收进「更多」。这些动作都作用于**当前面板里这条 SQL**，不改变编辑器里的正文。

::: details 更多菜单动作清单（何时看：找某个低频动作）
| 动作 | 作用 |
|---|---|
| 回滚 SQL | 对当前语句推导逆向 SQL，弹窗先说明这次推导是否可信（详见 [XML 预览 · 回滚 SQL](./xml-preview#回滚-sql)） |
| 切换数据源 | 弹出 IDE 原生数据源列表就地换源；方言冲突、执行失败后想换库时走这里，入口常驻 |
| 导入参数 | 从剪贴板按 JSON / CSV / `key=value` 导入参数值，按列名匹配回填 |
| 差异对比 | 与上一次预览的 SQL 逐行对比 |
| 分享 | 复制为 Markdown / Markdown 表格 / 可执行 SQL，或导出 HTML 报告 |
| 导出可移植 SQL | 把当前 CRUD 语句与回滚语句串联输出，逐条注释标注方言 / 种类 / UPSERT 形态 |
| 导出回放脚本 | 见下文「导出回放脚本」 |
| 复制为 AI 上下文 | 见下文「复制为 AI 上下文」 |
| 复制为 AI 上下文（含表列名） | 同上，但保留表名与列名 |
| 预估影响行数 | 见上文「DML 影响面预演」 |
| 查看计划树 | 本次以结构化视图看执行计划（计划树与索引建议），不改设置；见上文「EXPLAIN 真实执行计划」 |
:::

#### 导出回放脚本

把面板里的 SQL 导出成**单个可直接执行的 `.sql` 文件**——参数已回填，语句按方言切分并补尾分号，嵌在里面的 `BEGIN ... END` 与引号内分号不会被误切。

<GifPlayer src="/demo/replay-script-export.gif" alt="导出回放脚本：预览面板「更多」→「导出回放脚本」→ 勾选「事务包裹（BEGIN … COMMIT）」→ 保存为 .sql → 打开可见注释头标注方言与条数、语句参数已回填、逐条带尾分号" />

可选「事务包裹（BEGIN … COMMIT）」：勾上后脚本以本方言的显式事务开始语句起头（MySQL `START TRANSACTION`、PG `BEGIN`、SQL Server `BEGIN TRANSACTION`），`COMMIT;` 收尾；整批回退把末行改成 `ROLLBACK;`。

::: details 事务包裹的方言边界与脱敏交互（何时看：Oracle / 达梦脚本，或开了脱敏再导出）
Oracle / DM 没有可靠的显式事务开始语句，该选项不可用并说明原因，脚本按原样导出。

如果开了「展示与导出脱敏」，导出前会逐语句打码、注释头标 `masked`——此时脚本不再逐字可执行，属预期。
:::

#### 复制为 AI 上下文

把当前 SQL 整理成一段给 AI 用的上下文块进剪贴板。块是**版本化的诊断投影**：带来源与方言、敏感字面量按既有规则参数化（附打码计数）；本会话已取过这条 SQL 的执行计划时，再附上**已取得计划摘要**与真实的静态表列计数。拿不到或已过期的信息**明确标注缺失**，不编造。

<GifPlayer src="/demo/ai-context-copy.gif" alt="复制为 AI 上下文：预览面板「更多」→「复制为 AI 上下文」→ 通知「AI 上下文 v2 已在本地复制（已遮蔽 N 个值、隐藏标识符，缺失项已标注；未请求数据库或网络）」；再演示「含表列名」出口" />

两个出口：默认出口把表名、列名也匿名化；**「复制为 AI 上下文（含表列名）」**保留结构与标识符，便于 AI 理解语义，但字面量照样打码、引号内容不复制。

::: details 两个出口的保留/匿名边界（何时看：要把这段上下文贴给外部 AI）
结构词（SELECT / FROM / WHERE / JOIN 等）在任何模式下都原样保留，聚合函数与关键字（COUNT / SUM / JSON / FIRST / NEXT 等）仍按匿名处理。

复制过程**不请求数据库、不调用网络、也不触发 MCP**——计划摘要只取本会话已经拿到的结果，不会为了补全上下文去补跑一次 EXPLAIN。计划摘要只保留白名单节点与数值，不附原计划的条件与 NOTICE。

需要说清边界：**非命中规则的普通字符串仍会保留原文**（比如 `name = 'tom'` 不会被当成敏感值），所以这个块不承诺整段无机密——复制到外部 AI 之前请自己看一遍再删改。它只写剪贴板，不自动上传。
:::

#### 导出诊断报告

分享对话框里的「复制诊断报告（Markdown）」与「导出诊断报告（HTML）」把排查所需的信息聚成一份报告，分五段：SQL 与参数 → 静态性能规则命中 → EXPLAIN 建议 → 无界写发现 → 回滚预案与方言能力。

<GifPlayer src="/demo/diagnostic-report.gif" alt="一键诊断报告：预览面板「更多」→「分享」→「复制诊断报告（Markdown）」得到五段式报告；再选「导出诊断报告（HTML）」得到自包含 HTML，浏览器打开可见同样的五段" />

HTML 版自包含（样式内联），可以直接发给同事或贴进 issue。IDE 侧拿不到真实计划数据时该段诚实标注缺失，不编造。

::: details 「审阅诊断报告并反馈」的脱敏与同意流程（何时看：要把诊断信息发到需求池）
分享对话框里的第三项把同一批诊断信息整理成一份**反馈草稿**并打开需求池提交对话框。草稿默认隐藏 SQL 值、注释、参数名与标识符，不附参数、路径、原始计划与附件；遇到不支持的引号形式直接省略 SQL 段，绝不退回原文。正文可逐段删除、可编辑，目的地（公开需求池）与 16 KiB 预算都写明后**逐次同意**才提交——编辑过或提交失败重试，都要重新同意一次。
:::

## 示例

```java
LambdaQueryWrapper<DeviceInfoEntity> wrapper = new LambdaQueryWrapper<DeviceInfoEntity>()
    .eq(DeviceInfoEntity::getId, 1001L)
    .isNotNull(DeviceInfoEntity::getStationId);
```

生成的 SQL：

```sql
SELECT id, station_id, share_scheme_id
FROM device_info_entity
WHERE id = 1001
    AND station_id IS NOT NULL
```

> 对这个功能有建议或遇到问题？[直达需求反馈池](/about/feedback?category=wrapper)
