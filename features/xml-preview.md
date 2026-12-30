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

mapper XML 文件中的动态 SQL 完整预览——按 MyBatis 语义渲染，动态标签（foreach / if / choose）的拼接结果直接可见，OGNL 表达式可在面板勾选。同样支持 Hibernate HQL 与 JPA JPQL 预览（见下文）。

## 触发方式

mapper XML 的 `<select>` / `<update>` / `<delete>` / `<insert>` 行左侧 gutter 图标，点击即预览。

自研框架的 mapper XML（根元素名不固定、SQL 写在自定义标签的 CDATA 或文本里，如 RFListPage）同样可预览：叶子标签的首段文本以 SELECT / INSERT / UPDATE / DELETE / WITH / REPLACE 开头即出现 gutter 图标，不依赖标签名与根元素名。

自研框架 `<pages>` 页面 XML 的 `<datasource>` 也支持：判定为 HQL 时走 JPA / HQL 转换管道——实体名→表名、属性路径→列名、JOIN 副表实体映射、命名 / 位置参数提取，框架占位符（如 `#{SESSION_BASE_ORGAN}`）预处理成命名参数；预览面板给「来源: HQL（已转换）」与「原文」两个只读页签对照。源语言判定默认自动（按 entityClass 与语句根标识符的关系），设置页「自研框架数据源语言」可固定为仅 SQL / 仅 HQL 两档兜底。

设置页「界面与操作」提供总开关「识别通用 XML 内嵌 SQL（叶子标签文本/CDATA）」，默认开。

::: details 通用 XML 的 HQL 载体（何时看：自定义标签里写的是 HQL 时）
载体标签自身或祖先带 `type="hql"` / `"jpql"` 时走 HQL 转换管道（别名作用域属性列名映射照常生效），实体不可解析或转换失败时回退原文直显；右键与 `Alt+Shift+Q` 入口、多语句选择栏行为与 mapper XML 一致。
:::

## Mapper 双向跳转

mapper XML 与 Mapper 接口之间有五个方向的跳转入口，各自独立出图标：

| 位置 | 图标 | 跳到 |
|------|------|------|
| XML 语句行（`select` / `insert` / `update` / `delete`） | 跳转箭头 | 对应的接口方法 |
| `<mapper namespace="...">` 根标签行 | 「跳 Mapper 接口类」 | 对应的接口类（接口里一个方法都没有也能跳） |
| 接口方法行 | 跳转箭头 | 对应的 XML 语句 |
| 接口声明行 | 「类 → 对应 XML 根标签」 | mapper XML 根标签 |
| Service 调用 Mapper 接口方法的行（上一层） | 跳转箭头（默认关） | 对应的 XML 语句，光标落在语句 `id` 上；详见下方 [调用处的预览与跳转图标](#调用处的预览与跳转图标-上一层) |

跳转目标按 `namespace` + 标签 `id` 解析，解析不到就不显示图标，也不会猜一个同名方法凑数。图标受设置页 gutter 总开关与「mapper XML 语句」分组开关控制。

解析走 IDE 自定义索引：大工程里图标毫秒级出现，不再随项目体量变慢或长期缺席；索引尚未就绪时也不会闪没——本会话确认过存在的语句不再消失。接口方法删掉或 `<mapper namespace>` 改名后，图标立即摘除，不留「指向已死目标」的旧图标。

除点击图标外，跳转也接入了 IDEA 原生入口：Ctrl+B / Ctrl+Click 在 Mapper 接口方法与 XML 语句间双向跳转，Ctrl+Alt+Home 弹出「关联符号」选择——键位归平台 action 所有，在 Keymap 里改绑自动跟随。根标签与类名两枚新图标同样接这两条原生入口。

<GifPlayer src="/demo/mapper-nav-jump.gif" alt="Mapper 双向跳转：UserMapper.xml 里点 selectUserListByXml 语句行的跳转图标，编辑器落到 UserMapper 接口中同名的 selectUserListByXml 方法行；再点该接口方法行的跳转图标，跳回 XML 语句" />

### 调用处的预览与跳转图标（上一层）

预览和跳转图标从 Mapper 接口方法行再往前推一层，直接给到 Service 里的调用行——`this.baseMapper.selectUserListByXml(...)` 这一行就能看 SQL、能跳 XML，不用先跳进接口。两枚图标各由一个开关管，都在设置页「界面与操作」，**默认关**。

![Service 调用行 257 行左侧的两枚图标：左为 SQL 预览（紫色放大镜），右为跳转（红色箭头）](/demo/callsite-icons.webp)

![调用处预览：点左图标弹出 SQL 预览，头行回显解析用的语句 id，下面是动态条件、参数表与渲染后的完整 SQL](/demo/callsite-preview.webp)

![调用处跳转：点右图标落在 UserMapper.xml 第 25 行的 selectUserListByXml 语句上，光标停在 id 属性](/demo/callsite-jump.webp)

![设置页「界面与操作」：红框内为两枚调用处开关](/demo/settings-callsite-icons.webp)

两枚图标在同一行时顺序固定为**预览在左、跳转在右**，与 Mapper 接口方法行同构。

::: details 两枚开关各管什么（何时看：只想开其中一枚，或想知道预览图标覆盖到哪些调用行）
- **「在调用处也显示跳转图标（上一层）」**：Service 调 Mapper 接口方法的行上也出跳转箭头，点击直达 XML 语句，光标落在语句 `id` 上
- **「在调用处也显示预览图标（上一层）」**：这枚开关原本只覆盖 iBatis 调用行与经 helper 透传的 HQL，本版扩到 MyBatis Mapper 调用行；点击弹 SQL 预览，与 Mapper 方法行同源，多个 `databaseId` 变体照样弹选择框

调用处的跳转图标**不参与**「与同类 MyBatis 导航插件共存时让出」——三家竞品在 Java 侧都只在 XML 语句行和接口方法行画箭头，调用行不画任何图标，不存在冲突，所以让位开关勾着调用处照显示。
:::

::: details 为什么默认关 / 反查口径（何时看：图标没出来，或图标指的不是你以为的那条语句）
反查从调用行出发，解析被调 Mapper 方法的方法声明、再到它绑定的 XML 语句，比定义处点击多一次方法解析；工程很大时这一步的索引开销不该默认付，所以两个开关都默认关。

反查只认**一层**：`a() → b() → baseMapper.xxx()` 这种链，只有直接调用 mapper 方法的那一行出图标，`a()` 里调 `b()` 的行不出。方法上有多个 `databaseId` 变体时图标含义不唯一，点击让选择框决定；解析不到 XML 语句（含 MyBatis-Plus 内置 CRUD 这类没有 XML 的）就不显示图标，不猜。
:::



Mapper 接口方法行除了跳转箭头，还有一枚 SQL 预览图标（与 XML 语句行、gutter 预览同一个渲染面）：

- 点图标，或把光标停在方法名 / 参数 / 返回类型上按 `Alt+Shift+Q`（右键菜单同一入口），直接预览这个方法绑定的 XML 语句——参数表、`<include>`、`${}` 注入与 XML 语句行点击完全一致
- 同名多方言（`databaseId`）变体弹选择器让你挑
- 点 XML 语句行时同样按 `id + databaseId` 定位：选中哪条变体就渲染哪条，meta 行回显变体名
- 没有 XML 语句的方法（含 MyBatis-Plus 内置 CRUD）仍回落到原来的链，不出「未找到」这类错源提示
- 注解 SQL 的快捷键按方法定位：光标停在 `int createDemoTable();` 这类声明行（注解在上一行）时直接预览该方法自己的 `@Select` / `@Update`，不再列出整个文件的注解 SQL；光标在类体空白处才回落到文件级列表
- 方法行因此有两枚图标，顺序固定为**预览在左、跳转在右**，与 XML 语句行同构——开关同类插件让位时只让跳转、预览保留（三家竞品在 Java 侧都只有跳转箭头），只装 MyBatisCodeHelperPro 时开让位该行不再为空

::: details 哪些参数上会出预览图标（何时看：图标看起来重复或某处没有图标）
`List<Order> selectByXxx(@Param("ew") Wrapper<Order> ew)` 这种签名里，无方法体的接口 / 抽象方法上的 Wrapper 参数只是 `${ew.customSqlSegment}` 占位符、不是可预览的链起点，所以参数名上不再出图标（此前会在方法行预览图标旁边再出一枚，看着像重复）。实现类与接口 `default` 方法（有 body）的参数照旧出图标。形参名写成常量引用（`@Param(Constants.WRAPPER)`）与写字面量等价，判定同样认。
:::

::: details 与同类导航插件共存（何时看：装了 MyBatisCodeHelperPro / MyBatisX / MyBatisPlus 等同类插件时）
同类 MyBatis 导航插件启用时，对方会在同一行画自己的跳转箭头，两枚图标叠在一行没有意义——插件默认**让出**跳转图标。当前登记的同类插件是 MyBatisCodeHelperPro、MyBatisX、MyBatisPlus。

让位覆盖**两侧**：mapper XML 语句行与 Mapper 接口方法行都不再显示本插件的跳转图标，同一位置只留对方那一套；根标签与类名两枚跳转图标同理。行为由设置项「与同类 MyBatis 导航插件共存时让出 XML 与 Mapper 跳转图标」控制（默认开，与 gutter 分组开关同区块），关闭后即使对方在位也保留本插件图标，切换后已打开的 mapper / XML 立即重算、无需重开文件。

能力边界如实说明：XML 侧三家都会画箭头；Java 侧 MyBatisX 与 MyBatisPlus 会画（锚方法名），MyBatisCodeHelperPro 的 UAST 箭头在当前平台不产出——只装它时，Java 方法行让位后确实会空，此时预览图标仍在。其余 gutter（SQL 预览、注解 SQL、JPA / HQL、JDBC、Wrapper 链等）不受让位影响。让位门只作用于 MyBatis mapper 文件——iBatis 的跳转箭头照常显示，竞品没有 iBatis 能力、不存在图标冲突（见 [iBatis 2.x SQL 预览与跳转](./ibatis-preview)）。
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

### 跨命名空间 include

`refid="其它命名空间.片段id"` 的全限定写法可跨文件展开——预览按 namespace 在项目内找到对应 mapper 文件，取出 `<sql id>` 片段内容合并进引用处。

片段内的 `<if>` / `<foreach>` 等动态标签照常渲染，`${}` 动态 refid 也支持，property 静态替换与环检测同样生效。

找不到目标时预览不中断，警示给出具体原因：namespace 无 mapper 文件 / 该 namespace 下无此片段 / 多个文件重复声明同名片段（歧义，差异如实标注）。裸 id 仍只在本文件内查找，与 MyBatis 运行时一致。

片段定位按 namespace 走 IDE 索引——改了跨命名空间的公共片段，下一次预览立即生效，不随项目 XML 数量变慢。片段里的 `@常量@` 静态常量也能求值：被 include 进来的片段同样认得出（此前一律求值为空），常量声明在父类或接口上时按 `@子类@常量` 解析。

## mapper XML 编辑辅助

除预览外，插件还给 mapper XML 的**编辑器本身**注入了一套能力：

- **语法着色**：语句文本按 SQL 语法着色——关键字 / 表名 / 列名 / 运算符分色，`#{}` 与 `${}` 参数占位分色并加底色，`${}` 内与属性值内的 OGNL 表达式细着色，`test` / `value` 属性表达式同样着色；颜色可在插件的颜色设置页自定义
- **输入与补全**：输入 `#` / `$` 自动补出 `{}`；`#{}` 占位符补 `jdbcType` / `javaType` / `typeHandler` 等结构属性，标签属性值（`id` / `refid` / `resultMap` / `resultType` / `parameterType` 等）全覆盖补全，resultMap 的 `column` 属性补列名；`mybatis-config.xml` 的配置项同样可补全
- **引用导航**：`<include refid>`、resultMap 引用等可在定义与用法之间跳转
- **动态标签折叠**：`<if>` / `<where>` 等动态标签按语句结构折叠展开

<GifPlayer src="/demo/xml-editing-support.gif" alt="mapper XML 编辑辅助：在 UserMapper.xml 的 &lt;where&gt;&lt;if&gt; 体内行尾敲 #，自动补出 {}（光标落在 # 与 } 之间）；续敲参数名与逗号后唤起补全，列表给出带中文注释的候选；Esc 收起、撤销还原" />

::: details 与其他 SQL 插件共存（何时看：装了别的 SQL 着色插件、mapper XML 着色不符合预期时）
着色让位按**注入区间**判定——只把对方真正在着色的区间让出去，其余区间照常着色，不再是「检测到对方就整个文件让位」的一刀切。
:::

## OGNL 表达式面板

<GifPlayer src="/demo/xml-ognl.gif" alt="OGNL 表达式面板：条件行带求值结果「真 / 假」，勾掉条件后 WHERE 实时收窄" />

动态条件的 OGNL 表达式（如 `name != null and name != ''`）可在左侧面板勾选，对应 SQL 实时变化。

if 的 test 表达式求值失败时不再静默按 true 展开——会记一条可见错误「已按 true 展开，可用开关覆盖」，预览产物与真实运行时的分叉摆在明面上。

::: details 表达式标注（何时看：条件行出现淡色标注时）
超出受限 OGNL 支持面的 test 表达式，条件行会带一条淡色标注：语法不支持（三元运算、静态方法、`new` 等）标「不支持的表达式形态」，含运行期降级形态标「含运行期降级调用」，悬停可看具体理由。`list.size()`、`isEmpty()` 这类常见写法不会标注；标注只是提示，条件展开行为与勾选开关语义不变。
:::

## MBG Example 语句：条件按调用点还原

MyBatis Generator（MBG）生成的 Example 用法里，条件不写在 XML 中——运行期在 Java 侧拼进 `Example` 对象，XML 语句体内只有 `${criterion.condition}` 这样的占位，直接预览出来是残缺骨架。现在面板会从 mapper 方法的**调用点**反推条件：找到传入的 example 变量，在同一方法体里逐个解析 `and*` / `or*` 调用并读取 `addCriterion` 的常量，`${criterion.condition}` 由占位符变成真实列名与操作符。

识别面是 `parameterType` 以 Example 结尾的语句（MBG 的命名惯例），语句行 gutter 图标照常触发。反推有明确边界：同一方法里先后两次查询，只收与实参同一个 Example 的条件；`example.or()` 另开的条件按 Criteria 分组、以 `or` 连接；解析不到调用点或方法体里没有 addCriterion 常量时回退普通骨架，不报错。

### 左栏可填可解释

- **按条件文本生成可填行**：行名就是条件本身（如 `staff_login LIKE 值`、`create_time between 起始值/结束值`），区间条件分「起始值 / 结束值」两格，不再是「条件 2 值」这类读不懂的名字
- **「清除」显式回收**：已播种的展开项一并清掉，不再残留 `BETWEEN '11' AND ?`
- **容器只读**：条件对象容器（`oredCriteria` / `criteria.criteria`）的值框一律只读，并注明去哪里填——填值入口是上面按条件生成的行；已还原元素对象的集合不回显历史值，显示「已还原 N 项」
- **没走到的分支如实说明**：分支没被勾选展开的值框给灰字「本轮未展开：填了不影响产物」
- **没有调用点的语句骨架收敛**：delete / update 解析不到调用点时，骨架固定收敛为下方形态，不再退化成连占位符都没有的样式；双花括号里的 `criterion.condition` 表示这里没求到值，复制产物头部会带一条带计数的注释提醒替换（见下文「${} 直替提示与执行确认」）

  ```sql
  WHERE ( {{criterion.condition}} ? )
  ```

打开 mapper 文件时，gutter 渲染会对这类语句在后台预取一次条件解析（带失败记忆与单条在途护栏），大工程里首次打开立即出占位骨架，解析落地后自动补上真实条件，首次点开不必现场反推。

## 示例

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

## ${} 直替提示与执行确认

- 预览含 `${}` 直替时，面板顶部显示一条非模态提示横幅（「预览含 N 处 ${} 直接替换——替换文本未转义，注意 SQL 注入面」），可关闭，关闭后本 IDE 会话不再弹
- 「执行 SQL」与「EXPLAIN」前会弹确认框，说明 raw 段当前以模拟值填充，选否即中止；确认一次后同一面板不再重复弹
- 复制可执行 SQL 不弹窗，产物头部带一行 `-- contains ${} raw segments (mock values)` 注释，让风险随产物走
- 产物里有没有求到值的 `${}` 时，该段以双花括号占位原样标出，头部注释相应变为带计数的占位提醒：

  ```sql
  -- contains N unresolved ${} placeholders shown as {{...}}; replace them before executing
  ```

  分享面板的复制链同样接上。

<GifPlayer src="/demo/xml-exec-guard.gif" alt="含 ${} 直替的语句预览：面板顶部出现「⚠ 预览含 1 处 ${} 直接替换——替换文本未转义，注意 SQL 注入面」横幅（右侧带关闭 ✕），SQL 里 ORDER BY ${orderBy} 以模拟值渲染成 ORDER BY 1；点「执行 SQL」后先弹出确认闸门「SQL 含 ${} 原文拼接段（当前以模拟值填充），执行前请确认值的真实性。继续？Yes / No」，选 No 即中止" />

## 参数面板

参数按签名识别类型类别，输入行给对应占位提示：

| 参数类别 | 占位提示 |
|---------|---------|
| 数字 | `42` |
| 时间 | `2026-01-01 12:00:00` |
| 集合 | `[1, 2, 3]` |
| 对象 | `{"id": 1}` |

集合参数按签名拆分多值：`@Param("taskTypeList") List<String>` 这类直写 `IN (#{taskTypeList})`（无 `<foreach>`）的语句，输入 `PI,WP` 渲染为 `IN ('PI', 'WP')` 而不是整串一个值。

`<foreach>` 集合表达式的值框右侧同样内嵌列表图标，点开多值对话框一次录入多个值（空框「粘贴多个值」/ 非空「编辑多个值」，回显当前值、不读剪贴板、`Ctrl+Enter` 写回单行逗号分隔，底部实时「已识别 N 项」）；图标只挂在会拆分多值的值框上。完整口径见 [Wrapper → SQL 预览 · 多值输入与集合字面量展开](./wrapper-preview#多值输入与集合字面量展开)。

设置页「SQL 预览」组的「空参数填充策略」单选（占位符 `?`（默认）/ NULL 字面量 / 空字符串）决定带签名信息的参数行留空时的填充值。默认保留 `?` 待填提示——NULL 会静默过滤行（如 `amount >= NULL` 恒不匹配），不易察觉有参数没填；需要可直接执行的 SQL 时再切 NULL / 空字符串档。

::: details 类型识别边界（何时看：警示提示或 mock 值不符预期时）
- 数字或时间输入不合法时行尾给淡色警示，提示不是闸门，值仍原样进 SQL。
- mock 占位值按类别分派：`BigInteger` 归数值档、`UUID` 归文本档；含识别不了类型的参数时执行 / EXPLAIN 前提示一次（预览不阻断）。
- 引号按元素类别决定（`List<String>` 带引号、`List<Long>` 裸渲染），`IN` 与 `(` 之间的换行、多空格也能正确识别为 IN 形态。
:::

## 执行防护

- **无界写发现清单**：UPDATE / DELETE 的执行确认在静态检查命中无界写特征时列出发现——无 WHERE 全表、恒真条件（`1=1` 等）、`LIKE '%'` 纯通配等；无发现时确认文案保持不变
- **执行超时**：设置项「执行超时」（秒，默认 30，0 = 不限），超时先请求取消再报错，挂死查询不再停在加载态
- **报错定位**：执行报错富化 SQLState / 驱动错误码与出错位置，「定位到出错语句」按钮一键跳到预览源中该语句起始行
- **失败可诊断**：执行用的临时 SQL 文件建不出 PSI 时，失败行给出具体原因，并带「改用项目根落点重试」（把临时文件写到项目根 `.sql-visualizer/`，目录自带 `.gitignore`）与「打开文件类型设置」两个入口；排除 / 忽略设置改动后下一次执行立即生效
- **断连 DDL 探测**：连接断开时执行 CREATE 类 DDL，后台探测对象是否已存在并如实警示（「已存在」/「未检出」），不把「没查到」包装成「没生效」
- **多语句确认**：日志转 SQL 产物一键执行，单条直通、多条弹候选勾选浮层
- **`\G` 后缀剥离**：MySQL 命令行的 `\G` 后缀（如 `SELECT 1\G`）粘进预览或控制台执行前自动剥离；非 MySQL 数据源不剥离
- **会话与数据源**：同名多条数据源不再静默取第一条，最近使用记忆按 UUID 精确命中（数据源改名也认）；共享控制台复用前先做身份探测

::: details 多语句与界符细节（何时看：存储过程脚本或多语句切分异常时）
`DELIMITER $$` 等自定义界符的存储过程脚本按界符整段收集，不再被顶层 `;` 误切；语句里 IME 误输的全角括号（`（`/`）`）与半角括号同栈计数，混对语句不再被误切成多条或吞并后续语句。`\G` 后缀剥离在注释与字符串内不碰，历史保留原文。
:::

预览执行、日志转 SQL 执行与回滚执行共用同一套确认与防护链路。

## 回滚 SQL

<GifPlayer src="/demo/xml-preview-rollback.gif" alt="XML 预览回滚 SQL 演示" />

预览面板「更多」菜单里的「回滚 SQL」（菜单首项）对当前预览的语句推导逆向 SQL，弹窗先说明这次推导是否可信，再给出可复制的产物。

### INSERT：自动生成回滚

INSERT 是唯一能自动生成回滚的语句：按 VALUES 逐行生成 `DELETE FROM 表 WHERE …`，谓词是该行每一列的等值（`NULL` 渲染为 `IS NULL`）。

插件不查数据库元数据，拿不到主键，谓词只能按整行——可能误匹配多行。弹窗为此给出警示，并附一条 `SELECT COUNT(*) FROM 表 WHERE …` 自查语句供执行前核对；语句含未回填的 `?` 占位符时另行标注。

无列清单的 INSERT（列名未知）、INSERT … SELECT（执行前数据未知）与 upsert（可能改过已存在的行，DELETE 回不干净）一律拒绝。

### UPDATE / DELETE：粘贴查询结果生成

UPDATE 与 DELETE 不给自动回滚——插件只有 SQL 文本，没有执行前的原值（before-image），逆推出来的语句会连带覆盖别人的后续修改。

弹窗如实说明原因（「UPDATE 无法自动回滚：原值不可考。」/「DELETE 无法自动回滚：被删数据不可考。」），给出 binlog、闪回或备份还原的人工恢复指引，并附一条快照查询 `SELECT * FROM 表 [WHERE 原 WHERE]`：

1. 点「执行快照查询」——走只读旁路（**不进共享控制台、不替换你正在看的 SQL**），结果表格直接显示在弹窗里
2. 结果会自动填入并**立即生成回滚语句**，不需要你手工复制粘贴：原语句是 DELETE 时拼 INSERT 全列回填，原语句是 UPDATE 时生成反向 UPDATE，并把写入后的新值一并写进 WHERE 做乐观锁校验——只有库内仍是写入后的状态才回滚得动
3. 想手工干预时，仍可切到「文本」视图自己编排，再点「按粘贴结果生成回滚」（这条是降级通道，日常用不上）

快照结果支持**表格 / 文本双态**切换。表格态还能：点列头排序、拖列宽调宽度、「自适应列宽」一键铺满、右键复制单元格 / 整行 / 整列 / 全选、`Ctrl+C` 直接带走 TSV；Ultimate 下更能「在 CSV 编辑器中打开」，用 IDE 原生 CSV 表格查看与编辑快照（Community 版打开为文本编辑器）。

快照查询走只读旁路，不替换预览编辑器里的 SQL；没有绑定数据源时会直接弹数据源选择器，选定后自动重试。

快照语句的方言与目标数据源对不上时，弹窗里同样给出口：按目标方言重新渲染并重试，或直接换一个数据源。

<GifPlayer src="/demo/rollback-snapshot-dual.gif" alt="UPDATE 回滚弹窗：说明原值不可考并给出快照查询 SQL；点「执行快照查询」后结果表格（1 行 × 13 列）就地显示，并立即生成反向 UPDATE 回滚语句；随后切到「文本」视图查看可手工编排的回滚语句" />

主键列可在输入框按逗号分隔填写，对 UPDATE 生效：填了按主键定位，不填按整行旧值镜像。粘贴行数或语句体量超上限会截断并提示；生成出内容之前「执行回滚」与「复制」是禁用态。

主键列名**按标识符归一化后匹配**，带不带引号都能对上语句里的列：`id` / `"id"` / `` `id` `` / `[id]` 等价；加了表名前缀的 `t.id` / `"t"."id"` / `[dbo].[t].[id]` 也认，匹配时只看引号外最后一个点之后的列名部分，大小写不敏感。填了主键但语句里根本没有这一列时，弹出的警示会明说「主键列 … 未匹配到语句列」，并提示这条谓词是**按整行**生成的、可能误匹配多行，附一条 COUNT 自查语句供执行前核对。

### 其余语句与多语句判定

SELECT、MERGE、DDL 等其余语句不打开弹窗，只给一条说明为什么不支持的消息框。多语句预览整体判定：只要有一条不可推导就不输出部分回滚——半截回滚比不回滚更危险。

## SQL 快捷模板

mapper XML 与预览编辑器里选中文本后，右键菜单「SQL 快捷模板」可一键 EXPLAIN / COUNT / 抽样 10 行，走原生 Database 控制台链路执行。这三个动作默认不占键位，如需快捷键可在 设置 > Keymap 或插件设置页「快捷键」节录制。

<GifPlayer src="/demo/sql-snippets.gif" alt="光标停在 schema.sql 里的表名 car_device_info 上，右键菜单最后一项「SQL 快捷模板」展开出 EXPLAIN 选中表 / COUNT 选中表 / 抽样 10 行三项；点一项后原生 Database 控制台打开并执行生成的语句" />

选中的文本**按表名原样使用**（不做标识符校验，也不判断它属于哪个库）——所以选中片段也行，但若该表不在**当前绑定库**里，执行会失败；失败信息里会带上当前库与数据源（形如 `[当前库=mpj_demo, 数据源=mpj_demo@localhost, 数据源默认库=mpj_demo]`），据此可判断是否要换个库或换个表名。执行失败时气泡上带「定位到出错语句」「复制错误信息」两个动作，与预览面板「执行 SQL」失败时的可操作项一致。

## 渲染标注与降级提示

- 竖排模式下 UPDATE 的 SET 各项行尾追加「列名 (new) = 表达式」标注（自引用写法如 `a = a + 1` 原样即新值），新旧值对照更直观
- 多列动态 INSERT 的预览在每个 VALUES 表达式 / SELECT 投影旁以 inlay 提示标出目标列名，列-值错位一眼可见（投影已带同名列别名、或静态不可判时不重复提示）；IDEA Ultimate 自带同款列名提示时本插件让位，只留原生那枚——未装 DatabaseTools（Community 版）或检测不到时照常提示，你在 IDEA 设置里关掉该提示本插件也不补回
- 产物变成没有 WHERE 的全表 DELETE / UPDATE 时，预览顶部直接给「全表写风险」警示横幅，优先级高于普通渲染警示；判据只看未回填产物——字面量与注释先挖空再判，参数值里出现 `where` 字样不会误触发
- 预览面板与日志转 SQL 面板内嵌非模态降级提示，说明哪段没还原、为什么、能做什么，不再静默截断
- 警示有多条时，横幅把「共 N 条」放在最前面，正文只留首条摘要（超过 60 字截断），悬停逐条看全文——首条再长也挡不住条数
- 语句里的 XML 实体（`&gt;` / `&lt;` / `&apos;` / `&amp;`）在预览里还原成字符本身，不再把实体原文带进产物
- 静态性能建议与「复制诊断信息」按钮在各条预览链上口径一致，见 [Wrapper → SQL 预览 · 静态性能建议](./wrapper-preview#静态性能建议)

## HQL / JPQL 预览

插件对 Hibernate HQL 与 JPA JPQL 同样提供静态预览，入口均在 Java 源码行左侧 gutter 图标：

| 入口 | 位置 |
|------|------|
| `session.createQuery(hql)` 等 Hibernate HQL 调用 | HQL 字符串所在行 |
| `@Query("...")` 注解（JPQL，含 `@Modifying` DML） | 注解行 |
| JPA Repository 派生方法与 CRUD 方法 | 方法声明 / 调用行 |

HQL 字符串被 `+` 拆分到多行、或经链式赋值拼接时同样可识别，gutter 图标正常出现。

其余入口（`@NamedQuery` 命名查询、JPA CriteriaQuery 调用链、自定义 DAO 的 HQL 查询方法、`.hbm.xml` 映射实体）同样触发预览。

完整触发面与能力说明（Repository CRUD 写路径、派生查询、Specification、QueryByExample、分页排序等）见 [JPA / Hibernate SQL 预览](./jpa-preview)。

### SELECT 实体别名自动展开

HQL 语义中 `SELECT u` 表示取整个实体 `u`，但照原样输出到 SQL 会在 MySQL 报 `[1054] Unknown column 'u' in 'field list'`。插件会自动把裸实体别名展开为该实体的列清单：

```sql
-- HQL: SELECT u FROM User u WHERE u.status = 1
-- 展开后：
SELECT u.id, u.name, u.status, ... FROM user u WHERE u.status = 1
```

展开规则：

- 裸别名且登记在 FROM / JOIN 中才展开，DELETE / DISTINCT / 子查询 / 聚合 / 显式列清单不受影响
- 没有 SELECT 子句时自动补列清单
- JOIN 副表或实体元数据缺失时降级为 `alias.*`

> 对这个功能有建议或遇到问题？[直达需求反馈池](/about/feedback?category=xml)
