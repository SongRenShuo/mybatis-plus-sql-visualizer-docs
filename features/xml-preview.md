---
title: "MyBatis XML 动态 SQL 预览（foreach / if / choose 拼接结果）"
description: "MyBatis XML 动态 SQL 预览（foreach / if / choose 拼接结果）——mapper XML 按 MyBatis 语义渲染成可执行 SQL，OGNL 条件可勾选，MBG Example 语句的条件可从调用点还原，Hibernate HQL 与 JPA JPQL 同样可预览。"
---

<script setup>
import GeoFacts from '../.vitepress/theme/components/GeoFacts.vue'
</script>

# XML / HQL 动态 SQL 预览

<GifPlayer src="/demo/xml-preview.gif" alt="XML 动态 SQL 预览演示" />

<GeoFacts />

mapper XML 的动态 SQL（foreach / if / choose）按 MyBatis 语义渲染成可执行 SQL，OGNL 条件可在面板勾选；HQL 与 JPQL 同样支持。

## 触发方式

mapper XML 的 `<select>` / `<update>` / `<delete>` / `<insert>` 行左侧 gutter 图标，点击即预览。

自研框架的 mapper XML（根元素名不固定、SQL 写在自定义标签的 CDATA 或文本里，如 RFListPage）同样可预览：叶子标签首段文本以 SELECT / INSERT / UPDATE / DELETE / WITH / REPLACE 开头即出图标，不依赖标签名与根元素名。

自研框架 `<pages>` 的 `<datasource>` 也支持，判为 HQL 时走转换管道，面板给「来源: HQL（已转换）」与「原文」两个只读页签。

::: details 自研框架的 HQL 管道、载体与语言判定（何时看：自定义框架的 XML 不被识别，或源语言判错）
- **管道**：实体名→表名、属性路径→列名、JOIN 副表实体映射、命名 / 位置参数提取，框架占位符（如 `#{SESSION_BASE_ORGAN}`）预处理成命名参数
- **语言判定**：默认自动（按 entityClass 与语句根标识符的关系），设置页「自研框架数据源语言」可固定为仅 SQL / 仅 HQL
- **通用 XML 载体**：载体标签或祖先带 `type="hql"` / `"jpql"` 时走同一条管道（别名作用域列名映射照常生效），实体不可解析或转换失败时回退原文直显
- **总开关**：设置页「界面与操作」的「识别通用 XML 内嵌 SQL（叶子标签文本/CDATA）」，默认开
:::

## Mapper 双向跳转

mapper XML 与 Mapper 接口之间有五个方向的跳转入口，各自独立出图标（默认开，受设置页 gutter 总开关与「mapper XML 语句」分组开关控制）：

| 位置 | 图标 | 跳到 |
|------|------|------|
| XML 语句行（`select` / `insert` / `update` / `delete`） | 跳转箭头 | 对应的接口方法 |
| `<mapper namespace="...">` 根标签行 | 「跳 Mapper 接口类」 | 对应的接口类（接口里一个方法都没有也能跳） |
| 接口方法行 | 跳转箭头 | 对应的 XML 语句 |
| 接口声明行 | 「类 → 对应 XML 根标签」 | mapper XML 根标签 |
| Service 调用 Mapper 接口方法的行（上一层） | 跳转箭头（默认关） | 对应的 XML 语句，光标落在语句 `id` 上；详见下方 [调用处的预览与跳转图标](#调用处的预览与跳转图标-上一层) |

目标按 `namespace` + 标签 `id` 解析，解析不到就不显示图标，也不猜同名方法凑数。

跳转也接入 IDEA 原生入口：Ctrl+B / Ctrl+Click 在接口方法与 XML 语句间双向跳转，Ctrl+Alt+Home 弹「关联符号」选择；键位归平台 action，Keymap 改绑自动跟随，根标签与类名两枚同理。

::: details 两枚开关各管什么 / 为什么默认关（何时看：图标没出来，或图标指的不是你以为的那条语句）
- **「在调用处也显示跳转图标（上一层）」**：调用行出跳转箭头，直达 XML 语句、光标落在语句 `id` 上
- **「在调用处也显示预览图标（上一层）」**：原本只覆盖 iBatis 调用行与经 helper 透传的 HQL，本版扩到 MyBatis 调用行
- **为什么默认关**：反查比定义处点击多一次方法解析，大工程里这笔索引开销不该默认付
- **反查只认一层**：`a() → b() → baseMapper.xxx()` 只有直接调 mapper 方法的那行出图标；多个 `databaseId` 变体时图标含义不唯一，点击让选择框决定
:::

<GifPlayer src="/demo/mapper-nav-jump.gif" alt="Mapper 双向跳转：UserMapper.xml 里点 selectUserListByXml 语句行的跳转图标，编辑器落到 UserMapper 接口中同名的 selectUserListByXml 方法行；再点该接口方法行的跳转图标，跳回 XML 语句" />

### 调用处的预览与跳转图标（上一层）

再往前推一层：Service 调用行 `this.baseMapper.selectUserListByXml(...)` 上就能看 SQL、能跳 XML。两枚开关都在设置页「界面与操作」，**默认关**，且不参与同类插件让位。

![Service 调用行 257 行左侧的两枚图标：左为 SQL 预览（紫色放大镜），右为跳转（红色箭头）](/demo/callsite-icons.webp)

![调用处预览：点左图标弹出 SQL 预览，头行回显解析用的语句 id，下面是动态条件、参数表与渲染后的完整 SQL](/demo/callsite-preview.webp)

![调用处跳转：点右图标落在 UserMapper.xml 第 25 行的 selectUserListByXml 语句上，光标停在 id 属性](/demo/callsite-jump.webp)

![设置页「界面与操作」：红框内为两枚调用处开关](/demo/settings-callsite-icons.webp)

::: details 接口方法行预览的细则（何时看：想确认渲染口径、注解 SQL 行为、变体定位或图标缺失）
- **渲染口径**：参数表、`<include>`、`${}` 注入与 XML 语句行点击完全一致，同一个渲染面
- **变体定位**：点 XML 语句行同样按 `id + databaseId` 定位，选中哪条变体就渲染哪条，meta 行回显变体名
- **注解 SQL 按方法定位**：光标停在 `int createDemoTable();` 这类声明行（注解在上一行）时预览该方法自己的 `@Select` / `@Update`；光标在类体空白处才回落到文件级列表
- **哪些参数出图标**：无方法体的接口 / 抽象方法上的 Wrapper 参数只是 `${ew.customSqlSegment}` 占位符、不是链起点，参数名上不出图标；实现类与 `default` 方法（有 body）的参数照旧出
:::

### 接口方法行的 SQL 预览图标

接口方法行除跳转箭头外还有一枚 SQL 预览图标，与 XML 语句行共用同一个渲染面：

- 点图标，或光标停在方法名 / 参数 / 返回类型上按 `Alt+Shift+Q`（右键菜单同一入口），预览该方法绑定的 XML 语句
- 没有 XML 语句的方法（含 MyBatis-Plus 内置 CRUD）不出图标、不猜
- 开关让位时只让跳转、预览保留，只装 MyBatisCodeHelperPro 时该行不再为空

::: details 与同类导航插件共存（何时看：装了 MyBatisCodeHelperPro / MyBatisX / MyBatisPlus 等同类插件时）
**让位范围**：同类插件会在同一行画自己的箭头，插件默认**让出**跳转图标，覆盖两侧（XML 语句行、接口方法行，根标签与类名同理）。设置项「与同类 MyBatis 导航插件共存时让出 XML 与 Mapper 跳转图标」默认开，关闭后对方在位也保留本插件图标。

**能力边界**：XML 侧三家都画箭头；Java 侧 MyBatisX 与 MyBatisPlus 会画（锚方法名），MyBatisCodeHelperPro 的 UAST 箭头当前平台不产出——只装它时 Java 方法行让位后会空，预览图标仍在。其余 gutter 不受影响；让位门只管 MyBatis mapper，iBatis 箭头照常显示（见 [iBatis 2.x SQL 预览与跳转](./ibatis-preview)）。
:::

## 支持的动态标签

| 标签 | 说明 |
|------|------|
| `<if>` | 条件渲染，test 表达式可在面板勾选 |
| `<choose>` / `<when>` / `<otherwise>` | 分支选择 |
| `<where>` | 智能 WHERE 拼接（去 AND/OR） |
| `<set>` | 智能 SET 拼接（去逗号） |
| `<foreach>` | 集合迭代，值可在面板编辑 |
| `<bind>` | 变量绑定 |
| `<sql>` + `<include>` | SQL 片段复用，跨命名空间全限定 refid 同样支持 |
| `<trim>` | 自定义修剪 |
| `<selectKey>` | 主键回填子语句：放在 `<insert>` / `<update>` 的直接子级时，预览只渲染主语句并说明这条子语句的执行时机（before / after）；放在 `<sql>` 等 DTD 不允许的位置时给警示——真机会在加载 mapper 时整份失败，并提示挪回合法位置 |

::: details 示例：一个 `<if>` 的渲染前后（何时看：想对照标签写法与产物）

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

渲染结果（勾选 name 条件，status 不勾选）：

```sql
SELECT * FROM user
WHERE name LIKE ?
ORDER BY create_time DESC
```
:::

### 跨命名空间 include

`refid="其它命名空间.片段id"` 的全限定写法可跨文件展开——预览按 namespace 找到对应 mapper 文件，把 `<sql id>` 片段内容合并进引用处；片段内的 `<if>` / `<foreach>` 照常渲染，`${}` 动态 refid、property 静态替换与环检测同样生效。

::: details 跨命名空间 include 的失败警示与索引（何时看：片段没展开、警示含义不明，或片段里用了常量）
**失败警示**：找不到目标时预览不中断，警示给出具体原因——namespace 无 mapper 文件 / 该 namespace 下无此片段 / 多个文件重复声明同名片段（歧义，差异如实标注）；裸 id 只在本文件内查找。

**索引与常量**：片段定位按 namespace 走 IDE 索引，改了公共片段立即生效；`@常量@` 也能求值（此前求值为空），声明在父类或接口上时按 `@子类@常量` 解析。
:::

## 编辑器与表达式辅助

### mapper XML 编辑辅助

除预览外，插件还给 mapper XML 的**编辑器本身**注入了一套能力：

- **语法着色**：语句文本按 SQL 语法着色，`#{}` / `${}` 占位分色加底色，`test` / `value` 表达式同样着色
- **输入与补全**：输入 `#` / `$` 自动补出 `{}`；补全覆盖标签属性值、resultMap 的 `column` 与 `mybatis-config.xml`
- **引用导航**：`<include refid>`、resultMap 引用等可在定义与用法间跳转
- **动态标签折叠**：`<if>` / `<where>` 等按语句结构折叠展开

::: details 着色分色口径、补全面与让位判定（何时看：颜色与预期不符，或想确认补全能补到哪一层）
**着色四层**：关键字 / 表名 / 列名 / 运算符分色；`#{}` 与 `${}` 分色加底色；`${}` 内与属性值内的 OGNL 细着色；`test` / `value` 表达式同样着色。颜色可在插件颜色设置页自定义。

**补全面**：`#{}` 补 `jdbcType` / `javaType` / `typeHandler`；标签属性值全覆盖；resultMap 的 `column` 补列名。

**与别的 SQL 着色插件共存**：让位按**注入区间**判定，只让出对方真正在着色的区间，不再整文件让位。
:::

<GifPlayer src="/demo/xml-editing-support.gif" alt="mapper XML 编辑辅助：在 UserMapper.xml 的 &lt;where&gt;&lt;if&gt; 体内行尾敲 #，自动补出 {}（光标落在 # 与 } 之间）；续敲参数名与逗号后唤起补全，列表给出带中文注释的候选；Esc 收起、撤销还原" />

### OGNL 表达式面板

<GifPlayer src="/demo/xml-ognl.gif" alt="OGNL 表达式面板：条件行带求值结果「真 / 假」，勾掉条件后 WHERE 实时收窄" />

动态条件的 OGNL 表达式（如 `name != null and name != ''`）可在左侧面板勾选，对应 SQL 实时变化。if 的 test 求值失败时不再静默按 true 展开，改为记一条可见错误「已按 true 展开，可用开关覆盖」，把预览与运行时的分叉摆到明面上。

::: details 参数类型识别的边界（何时看：警示提示或 mock 值不符预期时）
- **非法输入**：数字或时间不合法时行尾给淡色警示——提示不是闸门，值仍原样进 SQL
- **mock 分派**：`BigInteger` 归数值档、`UUID` 归文本档；识别不了类型的参数在执行 / EXPLAIN 前提示一次（预览不阻断）
- **引号与 IN 形态**：引号按元素类别决定（`List<String>` 带引号、`List<Long>` 裸渲染），`IN` 与 `(` 之间的换行、多空格也认作 IN
:::

## 参数面板

参数按签名识别类型类别，输入行给对应占位提示：

| 参数类别 | 占位提示 |
|---------|---------|
| 数字 | `42` |
| 时间 | `2026-01-01 12:00:00` |
| 集合 | `[1, 2, 3]` |
| 对象 | `{"id": 1}` |

集合参数按签名拆分多值：直写 `IN (#{taskTypeList})`（无 `<foreach>`）的语句，输入 `PI,WP` 渲染为 `IN ('PI', 'WP')` 而非整串一个值。

`<foreach>` 的值框右侧内嵌列表图标，点开多值对话框一次录入多个值（见 [Wrapper → SQL 预览 · 多值输入与集合字面量展开](./wrapper-preview#多值输入与集合字面量展开)）。

设置页「SQL 预览」组的「空参数填充策略」单选（占位符 `?`（默认）/ NULL 字面量 / 空字符串）决定参数行留空时的填充值。默认保留 `?`——NULL 会静默过滤行（如 `amount >= NULL` 恒不匹配），要可直接执行的 SQL 再切另两档。

### MBG Example：条件按调用点还原

MBG Example 的条件运行期在 Java 侧拼进 `Example`，XML 里只剩 `${criterion.condition}` 占位，直接预览是残缺骨架。识别面是 `parameterType` 以 Example 结尾的语句。

面板从方法的**调用点**反推：找到传入的 example 变量，在同一方法体里解析 `and*` / `or*` 调用并读 `addCriterion` 常量。

占位符因此变成真实列名与操作符。左栏的行按条件文本生成，行名就是条件本身（如 `staff_login LIKE 值`、`create_time between 起始值/结束值`），区间条件分「起始值 / 结束值」两格。

::: details 反推边界与容器值框（何时看：条件没收全、容器框不能编辑，或没调用点的语句骨架看着怪）
- **反推边界**：只收同一方法里与实参同一个 Example 的条件；`example.or()` 另开的条件按 Criteria 分组、以 `or` 连接；解析不到调用点或方法体里没有 addCriterion 常量时回退普通骨架，不报错
- **容器只读**：`oredCriteria` / `criteria.criteria` 的值框只读，填值入口是上面按条件生成的行；已还原元素对象不回显历史值，显示「已还原 N 项」
- **行内交互**：「清除」把已播种的展开项清掉；没勾选展开的值框给灰字「本轮未展开：填了不影响产物」
:::

```sql
WHERE ( {{criterion.condition}} ? )
```

打开 mapper 文件时 gutter 渲染会在后台预取一次条件解析（带失败记忆与单条在途护栏），首次打开立即出占位骨架，解析落地后自动补上真实条件。

## 执行防护

- **无界写发现清单**：UPDATE / DELETE 的执行确认命中静态检查的无界写特征时列出发现——无 WHERE 全表、恒真条件（`1=1` 等）、`LIKE '%'` 纯通配等
- **执行超时**：设置项「执行超时」（秒，默认 30，0 = 不限），超时先请求取消再报错
- **报错定位**：报错富化 SQLState / 驱动错误码与出错位置，「定位到出错语句」一键跳到预览源中该语句起始行
- **失败可诊断**：临时 SQL 文件建不出 PSI 时给出原因，并带「改用项目根落点重试」（写到项目根 `.sql-visualizer/`，自带 `.gitignore`）与「打开文件类型设置」两个入口
- **断连 DDL 探测**：连接断开时执行 CREATE 类 DDL，后台探测对象是否存在并如实警示
- **多语句确认**：日志转 SQL 产物一键执行，单条直通、多条弹候选勾选浮层
- **`\G` 后缀剥离**：MySQL 的 `\G` 后缀（如 `SELECT 1\G`）执行前自动剥离；非 MySQL 不剥离
- **会话与数据源**：同名多条数据源不再静默取第一条，最近使用记忆按 UUID 精确命中；共享控制台复用前先做身份探测

::: details 多语句与界符细节（何时看：存储过程脚本或多语句切分异常时）
`DELIMITER $$` 等自定义界符的脚本按界符整段收集，不再被顶层 `;` 误切；语句里 IME 误输的全角括号（`（`/`）`）与半角同栈计数，混对语句不再被误切或吞并后续语句。`\G` 剥离在注释与字符串内不碰，历史保留原文。
:::

### ${} 直替提示与执行确认

- 预览含 `${}` 直替时，面板顶部显示可关闭的非模态横幅「预览含 N 处 ${} 直接替换——替换文本未转义，注意 SQL 注入面」，关掉后本 IDE 会话不再弹
- 「执行 SQL」与「EXPLAIN」前弹确认框，说明 raw 段以模拟值填充，选否即中止；确认一次后同一面板不再重复弹
- 复制可执行 SQL 不弹窗，产物头部带一行 `-- contains ${} raw segments (mock values)` 注释，让风险随产物走
- 产物里有没求到值的 `${}` 时，该段以双花括号占位原样标出，头部注释变成带计数的占位提醒：

  ```sql
  -- contains N unresolved ${} placeholders shown as {{...}}; replace them before executing
  ```

  分享面板的复制链同样接上。

<GifPlayer src="/demo/xml-exec-guard.gif" alt="含 ${} 直替的语句预览：面板顶部出现「⚠ 预览含 1 处 ${} 直接替换——替换文本未转义，注意 SQL 注入面」横幅（右侧带关闭 ✕），SQL 里 ORDER BY ${orderBy} 以模拟值渲染成 ORDER BY 1；点「执行 SQL」后先弹出确认闸门「SQL 含 ${} 原文拼接段（当前以模拟值填充），执行前请确认值的真实性。继续？Yes / No」，选 No 即中止" />

### 渲染标注与降级提示

- 竖排模式下 UPDATE 的 SET 各项行尾追加「列名 (new) = 表达式」标注，新旧值对照更直观
- 多列动态 INSERT 在每个 VALUES 表达式 / SELECT 投影旁以 inlay 提示标出目标列名，列-值错位一眼可见
- 产物变成没有 WHERE 的全表 DELETE / UPDATE 时，预览顶部给「全表写风险」横幅，优先级高于普通渲染警示
- 预览面板与日志转 SQL 面板内嵌非模态降级提示，说明哪段没还原、为什么、能做什么；警示有多条时「共 N 条」放最前、正文只留首条摘要（超过 60 字截断），悬停逐条看全文
- 语句里的 XML 实体（`&gt;` / `&lt;` / `&apos;` / `&amp;`）在预览里还原成字符本身
- 静态性能建议与「复制诊断信息」在各条预览链上口径一致，见 [Wrapper → SQL 预览 · 静态性能建议](./wrapper-preview#静态性能建议)

::: details 快捷模板执行失败怎么读（何时看：EXPLAIN / COUNT / 抽样报错）
失败信息带上当前库与数据源（形如 `[当前库=mpj_demo, 数据源=mpj_demo@localhost, 数据源默认库=mpj_demo]`），据此判断该换库还是换表名。失败气泡带「定位到出错语句」「复制错误信息」，与预览面板「执行 SQL」失败时一致。
:::

### SQL 快捷模板

mapper XML 与预览编辑器里选中文本后，右键菜单「SQL 快捷模板」可一键 EXPLAIN / COUNT / 抽样 10 行，走原生 Database 控制台链路；三个动作默认不占键位，可在 设置 > Keymap 或插件设置页「快捷键」节录制。

<GifPlayer src="/demo/sql-snippets.gif" alt="光标停在 schema.sql 里的表名 car_device_info 上，右键菜单最后一项「SQL 快捷模板」展开出 EXPLAIN 选中表 / COUNT 选中表 / 抽样 10 行三项；点一项后原生 Database 控制台打开并执行生成的语句" />

选中的文本**按表名原样使用**（不做标识符校验，也不判断属于哪个库）——选中片段也行，但该表不在**当前绑定库**里执行会失败。

::: details 弹窗文案、恢复指引与快照旁路（何时看：想核对警示原文，或快照查询没法执行）
- **原因文案**：「UPDATE 无法自动回滚：原值不可考。」/「DELETE 无法自动回滚：被删数据不可考。」
- **恢复路径**：binlog、闪回或备份还原；只有库内仍是写入后的状态才回滚得动
- **旁路**：快照查询走只读旁路，不替换预览编辑器里的 SQL；没绑数据源时弹选择器，选定后自动重试
- **方言对不上**：按目标方言重新渲染并重试，或换一个数据源
:::

## 回滚 SQL

<GifPlayer src="/demo/xml-preview-rollback.gif" alt="XML 预览回滚 SQL 演示" />

预览面板「更多」菜单首项「回滚 SQL」对当前语句推导逆向 SQL，弹窗先说明这次推导是否可信，再给出可复制的产物。

### INSERT：自动生成回滚

INSERT 是唯一能自动生成回滚的语句：按 VALUES 逐行生成 `DELETE FROM 表 WHERE …`，谓词是该行每列的等值（`NULL` 渲染为 `IS NULL`）。

插件不查元数据、拿不到主键，谓词只能按整行——可能误匹配多行。弹窗为此给出警示并附 `SELECT COUNT(*) FROM 表 WHERE …` 自查语句；含未回填 `?` 时另行标注。无列清单的 INSERT、INSERT … SELECT 与 upsert 一律拒绝。

### UPDATE / DELETE：粘贴查询结果生成

UPDATE 与 DELETE 不给自动回滚——插件只有 SQL 文本、没有执行前的原值（before-image），逆推会连带覆盖别人的后续修改。弹窗说明原因，给恢复指引，并附快照查询 `SELECT * FROM 表 [WHERE 原 WHERE]`：

1. 点「执行快照查询」——走只读旁路（**不进共享控制台、不替换你正在看的 SQL**），结果表格直接显示在弹窗里
2. 结果自动填入并**立即生成回滚语句**：DELETE 拼 INSERT 全列回填，UPDATE 生成反向 UPDATE 并把新值写进 WHERE 做乐观锁校验
3. 想手工干预时切到「文本」视图自编排，再点「按粘贴结果生成回滚」

快照结果支持**表格 / 文本双态**切换。

::: details 快照表格能做什么（何时看：想排序、复制或批量编辑）
表格态支持点列头排序、拖列宽、「自适应列宽」一键铺满、右键复制单元格 / 整行 / 整列 / 全选、`Ctrl+C` 带走 TSV；Ultimate 下更能「在 CSV 编辑器中打开」，用原生 CSV 表格查看与编辑快照（Community 版打开为文本编辑器）。
:::

<GifPlayer src="/demo/rollback-snapshot-dual.gif" alt="UPDATE 回滚弹窗：说明原值不可考并给出快照查询 SQL；点「执行快照查询」后结果表格（1 行 × 13 列）就地显示，并立即生成反向 UPDATE 回滚语句；随后切到「文本」视图查看可手工编排的回滚语句" />

主键列可在输入框按逗号分隔填写（对 UPDATE 生效）：填了按主键定位，不填按整行旧值镜像；粘贴行数或语句体量超上限会截断并提示；生成出内容之前「执行回滚」与「复制」是禁用态。主键列名**按标识符归一化后匹配**，带不带引号都能对上语句里的列。

::: details 主键列怎么匹配 / 其余语句怎么办（何时看：填了主键却提示未匹配到语句列，或语句根本打不开弹窗）
- **主键归一化**：`id` / `"id"` / `` `id` `` / `[id]` 等价；表名前缀的 `t.id` / `"t"."id"` / `[dbo].[t].[id]` 也认，只看引号外最后一个点之后的列名，大小写不敏感
- **匹配失败时**：警示明说「主键列 … 未匹配到语句列」，并提示谓词**按整行**生成、可能误匹配多行，附 COUNT 自查语句
- **其余语句**：SELECT、MERGE、DDL 等不打开弹窗，只给说明为什么不支持的消息框
- **多语句判定**：一条不可推导就不输出部分回滚——半截回滚比不回滚更危险
:::

## HQL / JPQL 预览

Hibernate HQL 与 JPA JPQL 同样可静态预览，入口都在 Java 源码行左侧 gutter：

| 入口 | 位置 |
|------|------|
| `session.createQuery(hql)` 等 Hibernate HQL 调用 | HQL 字符串所在行 |
| `@Query("...")` 注解（JPQL，含 `@Modifying` DML） | 注解行 |
| JPA Repository 派生方法与 CRUD 方法 | 方法声明 / 调用行 |

HQL 字符串被 `+` 拆分到多行或经链式赋值拼接时同样可识别；`@NamedQuery`、JPA CriteriaQuery 调用链、自定义 DAO 的 HQL 查询方法、`.hbm.xml` 映射实体同样触发。

完整触发面与能力说明（Repository CRUD 写路径、派生查询、Specification、QueryByExample、分页排序等）见 [JPA / Hibernate SQL 预览](./jpa-preview)。

### SELECT 实体别名自动展开

HQL 里 `SELECT u` 表示取整个实体 `u`，照原样输出会在 MySQL 报 `[1054] Unknown column 'u' in 'field list'`；插件自动把裸实体别名展开为列清单：

```sql
-- HQL: SELECT u FROM User u WHERE u.status = 1
-- 展开后：
SELECT u.id, u.name, u.status, ... FROM user u WHERE u.status = 1
```

展开规则：裸别名且登记在 FROM / JOIN 中才展开（DELETE / DISTINCT / 子查询 / 聚合 / 显式列清单不受影响）；没有 SELECT 子句时自动补列清单；JOIN 副表或实体元数据缺失时降级为 `alias.*`

> 对这个功能有建议或遇到问题？[直达需求反馈池](/about/feedback?category=xml)
