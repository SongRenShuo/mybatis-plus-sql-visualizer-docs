---
title: "SQL Visualizer 常见问题 FAQ"
description: "SQL Visualizer 常见问题：支持哪些 IDE 版本、gutter 图标为什么不显示、XML 没有高亮或补全怎么办、是否必须配方言与数据源、MPJ 联表与 JPA findAllById 支持情况、预览 SQL 与实际执行有差异吗、问号能否替换成真实值、EXPLAIN 与日志捕获失败怎么排查。"
head:
  - - script
    - type: application/ld+json
    - |
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "inLanguage": "zh-CN",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "插件支持哪些 IDE 版本？",
            "acceptedAnswer": { "@type": "Answer", "text": "IntelliJ IDEA 2024.3 及以上（since-build=243），兼容 2024.3 / 2025.3 / 2026.2 全系列。Community 与 Ultimate 均支持，但「执行 SQL」需 Ultimate + Database 插件。" }
          },
          {
            "@type": "Question",
            "name": "为什么 gutter 图标不显示？",
            "acceptedAnswer": { "@type": "Answer", "text": "Gutter 图标只出现在：Wrapper 链末尾行（.eq() 等终止调用所在行）、mapper XML 的 <select> / <update> 等语句行、Java Mapper 接口中 @Select 等注解行、Hibernate HQL 调用行与 JPA @Query 注解行、Repository 推导方法行。多行 + 拼接的 HQL 也支持。确认光标在上述位置；仍不显示就检查设置页「代码左侧显示预览 SQL 图标」是否开启。" }
          },
          {
            "@type": "Question",
            "name": "为什么 mapper XML 里没有高亮或补全？",
            "acceptedAnswer": { "@type": "Answer", "text": "高亮与补全由本插件自己提供（语言注入 + 自研高亮器），不需要配置 SQL 方言。看不到时先看版本（2026.10.13 起提供，2026.10.9 及更早不含）与根标签是否带 namespace 的 <mapper>，再查同类插件冲突与索引就绪，语句内补全用 Ctrl+Space 手动触发。" }
          },
          {
            "@type": "Question",
            "name": "需要配置 SQL 方言才有高亮吗？",
            "acceptedAnswer": { "@type": "Answer", "text": "不需要，高亮与补全不依赖 SQL 方言配置。编辑器若出现 SQL dialect is not configured.，那是 IDE 平台的弱警告、不是本插件的报错；到 Settings → Languages & Frameworks → SQL Dialects 配上方言只是锦上添花，不配也不影响高亮。" }
          },
          {
            "@type": "Question",
            "name": "配置数据源是为了让 XML 里有高亮吗？",
            "acceptedAnswer": { "@type": "Answer", "text": "不是。数据源是执行类能力的前置：执行 SQL、EXPLAIN 要先在 Database 工具窗口配好数据源（Ultimate 的 Database 插件）。高亮与补全不读数据源，不配也有；配好后列名补全会并入数据库真实列与注释，JOIN 图节点也会带出真实列注释。" }
          },
          {
            "@type": "Question",
            "name": "支持 MyBatis-Plus-Join（MPJ）联表查询吗？",
            "acceptedAnswer": { "@type": "Answer", "text": "支持。MPJLambdaWrapper 与 MPJQueryWrapper 的联表预览、以及 MPJ 形态的 SQL→Java 反向转换均已实现。反向转换选 MPJ 形态时，项目需引入 mybatis-plus-join 依赖（1.5.6+）。" }
          },
          {
            "@type": "Question",
            "name": "JPA 的 findAllById 有预览吗？",
            "acceptedAnswer": { "@type": "Answer", "text": "有。findAllById 会展开为主键 IN (?, ?, ...) 集合查询，与其他派生查询一样直接生成预览。" }
          },
          {
            "@type": "Question",
            "name": "预览 SQL 与实际 SQL 有差异吗？",
            "acceptedAnswer": { "@type": "Answer", "text": "预览目标是对齐 MyBatis-Plus 运行时语义。静态常量内联、集合单占位符、分页字面量计算这三类差异是静态求值的固有特性，语义等价、仅文本不同。" }
          },
          {
            "@type": "Question",
            "name": "? 占位符能不能识别并替换为实际值？",
            "acceptedAnswer": { "@type": "Answer", "text": "可以。左侧面板输入框支持逗号分隔多值回填（输入 1,2,3 → 渲染为 (1, 2, 3)）；LIKE 参数自动拼百分号，按字段类型决定是否加引号。设置页「替换 ? 占位符」默认开启，关闭后变量也渲染为 ?。" }
          },
          {
            "@type": "Question",
            "name": "EXPLAIN 点击失败或没反应？",
            "acceptedAnswer": { "@type": "Answer", "text": "最常见原因是未配置数据源：EXPLAIN 与「执行 SQL」一样依赖 IntelliJ IDEA Ultimate 的 Database 工具窗，先配好数据源再试。Oracle 的计划行落在会话级 PLAN_TABLE、语句本身返回 0 行，按面板指引在同一连接的数据库端查 DBMS_XPLAN.DISPLAY 即可；SQL Server 的计划 XML 在原生控制台的附加结果页签。" }
          },
          {
            "@type": "Question",
            "name": "SQL 日志捕获不到 SQL 怎么办？",
            "acceptedAnswer": { "@type": "Answer", "text": "先看面板空态给出的诊断（增强捕获通道状态、控制台已扫描行数），它按档给出下一步。增强捕获通道：确认设置页「增强捕获」已开启（默认开、勾选即授权），并运行或调试过一次项目（随应用进程挂载）。控制台通道：日志需含 Preparing: / Parameters:（==> Preparing: 形态需开启「混合前缀」）、参数行开到 TRACE，且未被「移除包含关键字」命中、输出到运行控制台而非独立日志文件。" }
          },
          {
            "@type": "Question",
            "name": "MyBatis 的 N+1 怎么排查？",
            "acceptedAnswer": { "@type": "Answer", "text": "不用一条条数日志。把 ? 和参数抹掉后文本一样的 SQL 算同形状：累计到 3 条时日志面板先给琥珀色的「同结构 N 条」计数提示；同一线程 60 秒滑动窗内累计满 5 条，升级成红色「疑似 N+1」徽章——循环里逐条查询会命中，同一个模板分散在多个线程时不误报。点徽章进入聚合视图：该组按参数化模板聚成一组，顶部给出条数、首末时间与涉及线程，每条带真实参数、耗时和发起调用的源码位置，改完重跑同一场景即可复验。" }
          },
          {
            "@type": "Question",
            "name": "gutter 右键「最近执行记录」是空的？",
            "acceptedAnswer": { "@type": "Answer", "text": "「最近执行记录」从本次会话捕获的日志里反查该位置附近的执行，需要日志捕获开启且此前已捕获过该位置的执行。新会话刚启动、还没跑过 SQL 时显示空态属正常；日志一直捕获不到时按上一节步骤排查。" }
          },
          {
            "@type": "Question",
            "name": "「跳转到源码」跳不准怎么办？",
            "acceptedAnswer": { "@type": "Answer", "text": "跳转只认插件真实捕获到的位置，不做表名猜测回退。增强捕获条目自带执行时的真实调用栈，落点精确；控制台捕获的日志不含调用位置，需把插件自带的自包含拦截器 SqlSourceInterceptor 复制到项目并注册为 MyBatis-Plus InnerInterceptor 才能精确落点。" }
          },
          {
            "@type": "Question",
            "name": "自动弹出的日志窗口能彻底关掉吗？",
            "acceptedAnswer": { "@type": "Answer", "text": "可以。捕获到第一条 SQL 时会自动展开日志窗口；手动关掉后本次会话内不再自动弹出。想彻底关闭，在设置页把「发现 SQL 时自动打开日志窗口」关掉即可；重新开启该开关或重启 IDE 后恢复。" }
          },
          {
            "@type": "Question",
            "name": "复制 SQL（按显示模式）与按启动类筛选？",
            "acceptedAnswer": { "@type": "Answer", "text": "日志与历史右键在原「复制 SQL」之后新增一条「复制 SQL（按显示模式）」，产物跟随「SQL 显示模式」（单行 / 关键字换行 / 格式化，默认「关键字换行」），不带展示脱敏与 160 字摘要；旧「复制 SQL」与 Ctrl+C 恒纯 SQL。按来源定位可开启「在来源位置前显示模块名与启动类名（模块名#启动类名）」（默认关），来源前出现 [模块名#启动类名]；类型过滤弹窗「按启动类筛选」勾选后只保留对应启动类产生的 SQL，无启动身份条目会被滤掉。「只看慢查询」只按耗时阈值过滤，端点网络读数异常时不计入「慢 N」。" }
          },
          {
            "@type": "Question",
            "name": "升级后 SQL 历史记录去哪了？",
            "acceptedAnswer": { "@type": "Answer", "text": "v2026.9.2 起，项目内数据目录由 .idea/mybatis-plus-sql-visualizer/ 改名为 .idea/sql-visualizer/，此次更名不做旧数据迁移。如需保留旧记录，可手动把旧目录 sql-history/ 下的 .sql 文件复制到新目录。" }
          },
          {
            "@type": "Question",
            "name": "升级后我的 SQL 方言怎么变了？",
            "acceptedAnswer": { "@type": "Answer", "text": "v2026.9.18 起数据库方言默认改为「智能推断（跟随数据源）」，兜底不再硬编码 MySQL；老配置里从未手动设置过方言的，升级后自动进入推断模式（原默认 MySQL）。想固定方言就在设置页手动选定，也可随时切回「智能推断」。" }
          },
          {
            "@type": "Question",
            "name": "SQL → Java 生成的代码能直接编译吗？",
            "acceptedAnswer": { "@type": "Answer", "text": "可以。生成代码严格基于 MyBatis-Plus 公开 API（以本地 jar 反编译为唯一权威），不含虚构方法。自动推断实体类后使用 Lambda 形态生成类型安全代码；找不到实体时回退字符串列 QueryWrapper。" }
          },
          {
            "@type": "Question",
            "name": "如何切换插件界面语言？",
            "acceptedAnswer": { "@type": "Answer", "text": "Settings → Tools → SQL Visualizer → 界面语言，支持 简体中文 / English / 跟随系统。插件语言独立于 IDE 语言设置，切换后重新打开预览弹窗即生效。" }
          },
          {
            "@type": "Question",
            "name": "内网 / 无外网环境能用吗？",
            "acceptedAnswer": { "@type": "Answer", "text": "可以，核心功能完全离线——预览、参数回填、反向转换、日志还原、JOIN 图、格式化、CRUD 生成都不需要外网，插件不发任何使用数据，也没有账号校验。仅「检查更新」与「提交反馈」会访问外网，失败时只提示不阻塞。内网部署需预置执行 SQL 的 JDBC 驱动，并可用系统属性把更新源换成内网地址。" }
          },
          {
            "@type": "Question",
            "name": "支持哪些数据库方言的分页语法？",
            "acceptedAnswer": { "@type": "Answer", "text": "支持 15 种主流方言（MySQL、PostgreSQL、Oracle、SQL Server、H2、SQLite、MariaDB、达梦、金仓、OceanBase、openGauss、GaussDB、瀚高、海量、中兴 GoldenDB），分页与 upsert 冲突子句按方言差异渲染。" }
          },
          {
            "@type": "Question",
            "name": "老项目用的是 iBatis 2.x，能预览吗？",
            "acceptedAnswer": { "@type": "Answer", "text": "能。iBatis 2.x 的 <sqlMap> 有独立渲染链：#name# 占位、14 种 <isXxx> 条件标签按官方引擎语义渲染（口径以 iBatis 2.3.4.726 做黄金对照），参数可勾选可填值，语句与 Java DAO 调用双向跳转，编辑器还有着色与补全；MyBatis 3 的 <mapper> 不会被误判。" }
          },
          {
            "@type": "Question",
            "name": "快捷键冲突怎么办？",
            "acceptedAnswer": { "@type": "Answer", "text": "在插件设置页点快捷键旁的「编辑」重新录制。冲突时弹窗提供「使用」（共存）或「强制使用」（抢占）；也可在 Settings → Keymap 中直接改。" }
          },
          {
            "@type": "Question",
            "name": "分页查询的 COUNT 语句是从哪来的？",
            "acceptedAnswer": { "@type": "Answer", "text": "分页与 COUNT 由「模拟分页拦截器」按 PaginationInnerInterceptor 的运行时行为补出来：带 Page / IPage 参数的语句在原语句后尾追分页子句，并并列产出一条 COUNT 包裹（SELECT COUNT(*) FROM (...) TOTAL）。searchCount=false 与手写 LIMIT 的语句只产其一；可在设置页关总开关，或用子开关只去掉 COUNT 那半。" }
          },
          {
            "@type": "Question",
            "name": "预览里能体现数据权限（DataPermission）的影响吗？",
            "acceptedAnswer": { "@type": "Answer", "text": "数据权限是运行期由拦截器动态追加条件的，静态预览看不到。可用设置页「SQL 预览」的「数据权限模拟条件」手填 WHERE 片段，预览追加后的形态；也可打开「显示 DataPermissionInterceptor 运行时差异提示」，让警告区提醒该语句运行时会被动态改写。" }
          },
          {
            "@type": "Question",
            "name": "JdbcTemplate 里的字符串 SQL 能预览吗？",
            "acceptedAnswer": { "@type": "Answer", "text": "可以。设置页「SQL 预览」的「启用 JdbcTemplate SQL 字符串预览」默认开启：queryForList / update 的字符串 SQL 实参有预览图标，也能用 Alt+Shift+Q 触发；NamedParameterJdbcTemplate 的 :name 命名参数可回填。" }
          },
          {
            "@type": "Question",
            "name": "执行计划为什么不渲染成表格？",
            "acceptedAnswer": { "@type": "Answer", "text": "默认走原生数据库控制台——「预览面板内结构化渲染 EXPLAIN」是实验特性、默认关闭。想面板内渲染可在设置页开启：MySQL 家族出表格行、PostgreSQL 家族出 FORMAT JSON 树并附索引建议，其余方言与失败路径回退原生控制台。不想改设置时，点预览面板「更多」的「查看计划树」可单次以结构化视图查看。" }
          },
          {
            "@type": "Question",
            "name": "参数值每次都要重填吗？",
            "acceptedAnswer": { "@type": "Answer", "text": "不用。参数区的「预设」分两层：默认预设记住填过的值，并在下次预览同一声明方法时自动召回（按方法隔离）；「管理预设」可保存多套具名参数组合随时切换。动态条件区的「全不选 / 清除」可快速清空当前条件，「全不选」只动带判断条件的动态条件，eq(\"status\", 1) 这类固定条件不受影响。" }
          },
          {
            "@type": "Question",
            "name": "预估影响行数为什么不可用？",
            "acceptedAnswer": { "@type": "Answer", "text": "只对单条 UPDATE / DELETE 有效。语句无法解析、多语句、非 UPDATE / DELETE、JOIN / 多表写、无 WHERE、WHERE 过于复杂等形态直接给出原因而不试算；未绑定数据源时会先弹数据源选择器，选定后自动重试。" }
          },
          {
            "@type": "Question",
            "name": "AI 上下文里为什么还有原始值？",
            "acceptedAnswer": { "@type": "Answer", "text": "「复制为 AI 上下文」只对命中规则的敏感字面量打码（密码类列名、身份证 / 手机号形态），普通字符串保留原文，例如 name = 'tom'。该块不承诺整段无机密，复制给外部 AI 前请自己看一遍再删改；要更严的出口可开启「展示与导出脱敏」。" }
          },
          {
            "@type": "Question",
            "name": "EXPLAIN 计划历史为什么默认不保存？",
            "acceptedAnswer": { "@type": "Answer", "text": "原始执行计划未脱敏，谓词里可能带业务值、凭据或密钥，所以「跨会话保留原始 EXPLAIN 计划」默认关闭，此时计划只在当前会话内可比。跨会话对比需在设置页显式开启；开启后按项目 + 数据源 UUID + 方言 + SQL 指纹隔离保存，清除预览历史时一并删除。" }
          },
          {
            "@type": "Question",
            "name": "反馈问题需要提供什么信息？",
            "acceptedAnswer": { "@type": "Answer", "text": "到官网需求池提交反馈，建议附上：插件版本号（设置页「内部构建号」可一键复制）、IDE 版本（Help → About）、复现步骤与示例代码、相关日志或截图。" }
          }
        ]
      }

---

<script setup>
import GeoFacts from '../.vitepress/theme/components/GeoFacts.vue'
</script>

# 常见问题 FAQ

<GeoFacts />

## 装不上、看不到

装完找不到入口、图标不出来、高亮消失——先看这组

### 插件支持哪些 IDE 版本？

IntelliJ IDEA 2024.3 及以上（`since-build=243`），兼容 2024.3 / 2025.3 / 2026.2 全系列；Community 与 Ultimate 均可，「执行 SQL」需 Ultimate + Database 插件。

::: details 版本兼容的边界（何时看：在更老的 IDE 上试装，或只装了 Community）
最低版本由 `since-build=243` 界定，更老的 2023.x 系列装不上。Community 与 Ultimate 均支持，Community 版可用全部预览类能力，只有「执行 SQL」与「EXPLAIN」依赖 Ultimate 的 Database 插件。
:::

### 为什么 gutter 图标不显示？

图标只出现在 Wrapper 链末尾行、mapper XML 语句行、`@Select` 等注解行、HQL 调用行（多行 `+` 拼接亦可）、`@Query` 与 Repository 推导方法行。

::: details 图标位置清单与后续排查（何时看：确认光标位置后图标仍不出来）

- Wrapper 链末尾行（`.eq()` 等终止调用所在行）
- mapper XML 的 `<select>` / `<update>` 等语句行
- Java Mapper 接口中 `@Select` 等注解行
- Hibernate HQL 调用行（`session.createQuery(...)`）与 JPA `@Query` 注解行、Repository 推导方法行

确认光标在上述位置后仍不显示，检查设置页「代码左侧显示预览 SQL 图标」是否开启；六组来源分组开关各自控制一类代码，详见[配置详解 · 界面与操作](./configuration.md#界面与操作)。
:::

### 为什么 mapper XML 里没有高亮或补全？

高亮（关键字 / 字符串 / 注释与 `#{}` / `${}` 占位着色）与语句内补全**由本插件自己提供**（语言注入 + 自研高亮器），**不需配置 SQL 方言**。看不到时多为版本旧（**2026.10.13** 起提供）或根标签非带 `namespace` 的 `<mapper>`。

::: details 完全没有高亮或补全时的排查清单（何时看：确认过版本与根标签，仍然一片无色）

**5 步排查（按顺序）**

1. **插件版本是否包含该能力**：mapper XML 注入着色是较新的能力，**2026.10.9 及更早的发行版不含**；该能力自 2026.10.13 起提供，请升级到最新版（升级后重启 IDE）；
2. **文件是否被识别为 mapper**：根标签须为 `<mapper>`（带 `namespace`）——`mapper` 出现在根标签里才会启用注入；
3. **是否与其他 MyBatis 插件冲突**：装了其他 MyBatis 插件（如 MyBatisCodeHelperPro）时，本插件只在**对方已占用的区间**让位（如参数占位符 `#{}`），语句其余部分照常着色；
4. **补全依赖索引**：候选来自「实体类 / Mapper 接口可被解析」，项目依赖需已导入、索引已就绪（否则不产候选）；
5. 语句内补全的手动触发键是 `Ctrl+Space`。

高亮由设置页「界面与操作」的**「mapper XML 语法高亮（关键字 + 参数占位着色）」**总控（默认开），被误关会整片无色，可先确认它处于开启状态。

:::

::: details 需要配置 SQL 方言才有高亮吗？配数据源是为了高亮吗？（何时看：想消除那份 dialect 警告或想用平台的 SQL 能力）

**需要配置 SQL 方言才有高亮吗？**

不需要，高亮与补全不依赖 SQL 方言配置，配了只是锦上添花，不配也不影响高亮。编辑器里若出现 `SQL dialect is not configured.`，那是 **IDE 平台**的提示——**Ultimate 的 SQL 注入**对 mapper XML 语句文本给出的弱警告，**不是本插件的报错**。想消除它，或用平台的 SQL 能力（语句解析、对象跳转、直接执行）时，到 `Settings → Languages & Frameworks → SQL Dialects` 把项目（或 mapper 文件所在目录）指到实际方言即可。

**配置数据源是为了让 XML 里有高亮吗？**

不是。高亮与补全不读数据源，不配也一样有；配好后列名补全会额外并入数据库真实列与注释（详见[功能详解 · SQL 代码补全](../features/code-completion.md)），JOIN 图节点也会带出真实列注释。数据源本身是**执行类**能力的前置——执行 SQL 与 EXPLAIN 都要先在 Database 工具窗口配好（Ultimate 的 Database 插件）。

:::

## 支持哪些写法

框架、注解、方言、老项目——能不能预览。

### 支持 MyBatis-Plus-Join（MPJ）联表查询吗？

支持。`MPJLambdaWrapper` 与 `MPJQueryWrapper` 联表预览、MPJ 形态的 SQL→Java 反向转换均已实现；选 MPJ 形态时需引入 [`mybatis-plus-join`](https://mybatis-plus-join.github.io/)（1.5.6+）依赖。

### JPA 的 findAllById 有预览吗？

有。`findAllById` 展开为主键 `IN (?, ?, ...)` 集合查询，与其他派生查询一样直接生成预览，见[JPA / Hibernate SQL 预览](../features/jpa-preview.md)。

### 老项目用的是 iBatis 2.x，能预览吗？

能。iBatis 2.x 的 `<sqlMap>` 有独立渲染链：`#name#` 占位、14 种 `<isXxx>` 条件标签按官方引擎语义渲染，参数可填值、双向跳转；MyBatis 3 的 `<mapper>` 不会误判。

::: details iBatis 2.x 渲染链的口径与编辑器能力（何时看：想确认渲染按哪一版引擎对齐）
条件标签的口径以 **iBatis 2.3.4.726** 做黄金对照；参数可勾选，语句与 Java DAO 调用双向跳转，编辑器另有着色与补全。详见 [iBatis 2.x SQL 预览与跳转](../features/ibatis-preview.md)。
:::

::: details 其余 5 个问题（何时看：方言、快捷键、内网、界面语言这类一次性问题）

**支持哪些数据库方言的分页语法？**

支持 15 种主流方言（MySQL / PostgreSQL / Oracle / SQL Server / H2 / SQLite / MariaDB / 达梦 / 金仓 / OceanBase / openGauss / GaussDB / 瀚高 / 海量 / 中兴 GoldenDB），分页与 upsert 冲突子句按方言差异渲染，逐方言形态见[方言支持矩阵](../features/dialect-support.md)。

**快捷键冲突怎么办？**

在插件设置页点快捷键旁的「编辑」重新录制。与其他插件冲突时，弹窗提供「使用」（共存）或「强制使用」（抢占）；也可在 `Settings → Keymap` 中直接改。

**内网 / 无外网环境能用吗？**

可以，核心功能完全离线——预览、参数回填、反向转换、日志还原、JOIN 图、格式化、CRUD 生成都不需要外网，插件不发任何使用数据，也没有账号校验。仅「检查更新」与「提交反馈」会访问外网，失败时只提示不阻塞。

内网部署另需预置执行 SQL 的 JDBC 驱动（缺失时由 IDE 平台联网下载），并可用系统属性把更新源换成内网地址。详见[内网与离线环境](./offline.md)。

**如何切换插件界面语言？**

`Settings → Tools → SQL Visualizer → 界面语言`。支持 简体中文 / English / 跟随系统。插件语言独立于 IDE 语言设置，切换后重新打开预览弹窗即生效。

**分页查询的 COUNT 语句是从哪来的？**

分页与 COUNT 由「模拟分页拦截器」按 `PaginationInnerInterceptor` 的运行时行为补出来：带 `Page` / `IPage` 参数的语句在原语句后**尾追分页子句**（如 `LIMIT ?, ?`）并**并列产出**一条 COUNT 包裹（`SELECT COUNT(*) FROM (...) TOTAL`，带注释说明出处）。`searchCount=false` 与手写 LIMIT 的语句只产其一；COUNT 附在面板底部。开关与子开关（「附分页 COUNT 查询预览」）见[配置详解 · SQL 预览](./configuration.md#sql-预览)。

**预览里能体现数据权限（DataPermission）的影响吗？**

数据权限是运行期由拦截器动态追加条件的，静态预览看不到。可用设置页「SQL 预览」的「数据权限模拟条件」手填 WHERE 片段（如 `dept_id IN (1,2,3)`），预览追加后的形态；也可打开「显示 DataPermissionInterceptor 运行时差异提示」，让警告区提醒该语句运行时会被动态改写。见[配置详解 · SQL 预览](./configuration.md#sql-预览)。

**JdbcTemplate 里的字符串 SQL 能预览吗？**

可以。设置页「SQL 预览」的「启用 [JdbcTemplate](https://docs.spring.io/spring-framework/reference/data-access/jdbc/core.html) SQL 字符串预览」默认开启：`queryForList` / `update` 的字符串 SQL 实参有预览图标，也能用 `Alt+Shift+Q` 触发；`NamedParameterJdbcTemplate` 的 `:name` 命名参数可回填。见[配置详解 · SQL 预览](./configuration.md#sql-预览)。

:::

## 预览结果对不上

预览和实际跑的不一样、参数没回填、计划不渲染。

### 预览 SQL 与实际 SQL 有差异吗？

预览目标是对齐 MP 运行时语义；以下三类差异是静态求值的固有特性，语义等价、仅文本不同：

| 差异 | 说明 |
|------|------|
| **静态常量内联** | `in(col, DicConstants.A)` 等静态 final 常量被求值内联（预览 `IN (1)`），运行时为 `IN (?)` |
| **集合单占位符** | `in(col, 集合变量)` 运行时大小无法静态展开 → 预览 `IN (?)`；输入框支持逗号分隔回填 |
| **分页字面量计算** | `page(new Page<>(1, 10), wrapper)` 直接算出 `LIMIT 0, 10`；运行时为 `LIMIT ?, ?` |

### `?` 占位符能不能识别并替换为实际值？

可以。左侧面板输入框支持逗号分隔多值回填（输入 `1,2,3` → 渲染为 `(1, 2, 3)`）；设置页「替换 ? 占位符」默认开启，关闭后变量也渲染为 `?`。

::: details LIKE 参数与引号的处理口径（何时看：回填后引号或百分号不合预期）
LIKE 参数自动拼百分号，是否加引号由字段类型决定。
:::

### EXPLAIN 点击失败或没反应？

最常见原因是未配置数据源：「EXPLAIN」与「执行 SQL」一样依赖 Ultimate 的 Database 工具窗。

::: details 各数据库计划行的落点（何时看：数据源已配好但拿不到计划）
先配好数据源再试。执行出错时错误信息直接显示在面板内，不弹窗。Oracle 的计划行落在会话级 `PLAN_TABLE`、语句本身返回 0 行，按面板指引在同一连接的数据库端查 `DBMS_XPLAN.DISPLAY` 即可；SQL Server 的计划 XML 在原生控制台的附加结果页签。
:::

### 执行计划为什么不渲染成表格？

默认走原生数据库控制台——「预览面板内结构化渲染 EXPLAIN」是**实验特性、默认关闭**。想面板内渲染（MySQL 表格行、PostgreSQL FORMAT JSON 树附索引建议）去设置页开启；不改设置就点「更多」→「查看计划树」单次查看。

::: details 面板内渲染的开关与回退规则（何时看：要长期开启面板内结构化计划，或想确认失败路径）
开关与回退规则见[配置详解 · SQL 预览](./configuration.md#sql-预览)：其余方言（TEXT / XML，不做硬解析）与一切失败路径自动回退原生控制台，两条通道并存。「查看计划树」不改动任何设置。
:::

::: details 其余 4 个问题（何时看：参数预设、行数预估、AI 上下文、计划历史）

**参数值每次都要重填吗？**

不用。参数区的「预设」分两层：**默认预设**记住填过的值，并在下次预览同一声明方法时自动召回（按方法隔离，两个方法的参数互不干扰；即便改过 SQL 文本，仍按该方法最近一次保存回落）；**管理预设**可保存多套具名参数组合（如「线上样例」「边界值」）随时切换。动态条件区的「全不选 / 清除」可快速清空当前条件，「全不选」只动带判断条件的动态条件，`eq("status", 1)` 这类固定条件不受影响，要一并处理就勾上标题行的「含固定」。

**预估影响行数为什么不可用？**

只对单条 UPDATE / DELETE 有效，以下形态直接给出原因而不试算：语句无法解析、多语句、非 UPDATE / DELETE、JOIN / 多表写（COUNT 会把被 JOIN 匹配多次的行重复计数）、无 WHERE（全表 COUNT 即全表扫描）、WHERE 过于复杂（超长子查询谓词，成本不可控）。未绑定数据源时会先弹数据源选择器，选定后自动重试。

**AI 上下文里为什么还有原始值？**

「复制为 AI 上下文」只对**命中规则**的敏感字面量打码（密码类列名、身份证 / 手机号形态），普通字符串保留原文——例如 `name = 'tom'` 不会被当成敏感值。所以这个块不承诺整段无机密，复制给外部 AI 前请自己看一遍再删改。要更严的出口可开启「展示与导出脱敏」，或复制前手动清理。（该块是版本化诊断投影，复制过程不请求数据库、不调用网络，计划摘要只取本会话已取得的结果。）

**EXPLAIN 计划历史为什么默认不保存？**

原始执行计划未脱敏，谓词里可能带业务值、凭据或密钥，所以「跨会话保留原始 EXPLAIN 计划」默认关闭，此时计划只在当前会话内可比。跨会话对比需在设置页显式开启；开启后按项目 + 数据源 UUID + 方言 + SQL 指纹隔离保存，清除预览历史时一并删除。

:::

## 日志相关问题

抓不到 SQL、跳转跳不准、窗口自己弹

### SQL 日志捕获不到 SQL 怎么办？

先看面板空态的诊断（增强捕获状态、控制台已扫描行数），它按档给下一步。**增强捕获（默认）**要开关已开启并跑过一次项目；**控制台通道（回落）**要日志含 `Preparing:` / `Parameters:`、参数行开到 TRACE。

::: details 捕获不到 SQL 的逐步排查（何时看：空态诊断按档给的下一步不够用时）

**增强捕获（默认通道）**

1. 总开关被关掉了：到设置页「增强捕获」重新勾上——默认开启且勾选即授权，不需要额外确认
2. 还没跑过项目：增强捕获随应用进程挂载，先运行 / 调试一次项目

**控制台通道（增强捕获不可用时的回落）**

3. 应用日志要包含 `Preparing:` / `Parameters:`；`==> Preparing:` 形态需在设置页开启「混合前缀」
4. 参数行可能被日志级别挡掉，通常要开到 TRACE
5. 检查是否被「移除包含关键字」过滤规则命中
6. 确认日志输出到运行控制台，而不是独立日志文件

想系统了解「日志里只有 `?` 占位符」的成因与方案对比，见 [MyBatis 日志里的问号怎么变成真实参数](./mybatis-log-params.md)；不想引入 p6spy 代理驱动的，见 [不用 p6spy 看带真实参数的完整 SQL](./without-p6spy.md)。

:::

### 「跳转到源码」跳不准怎么办？

跳转只认插件真实捕获到的位置，不做表名猜测回退。增强捕获条目自带真实调用栈、落点精确；控制台日志不含调用位置，需装插件自带的 `SqlSourceInterceptor` 并注册为 MP `InnerInterceptor`。

::: details 配置 SqlSourceInterceptor 的完整步骤（何时看：控制台捕获的日志跳转落不到业务代码行）
文件在插件仓库 `docs/instrumentation/SqlSourceInterceptor.kt`，复制到项目并注册为 MyBatis-Plus `InnerInterceptor` 即可精确落点；不配置也不影响其他功能。详见[功能详解 · 跳转到源码](../features/sql-log.md#跳转到源码)。
:::

::: details 其余 4 个问题（何时看：N+1、最近执行记录、自动弹窗、复制与筛选）

**MyBatis 的 N+1 怎么排查？**

不用一条条数日志。把 `?` 和参数抹掉后文本一样的 SQL 算同形状：同结构条目累计到 3 条时，日志面板先给琥珀色的「同结构 N 条」计数提示；同一线程 60 秒滑动窗内累计满 5 条，升级成红色「疑似 N+1」徽章——循环里逐条查询会命中，同一模板分散在多个线程时不误报。

点徽章进入聚合视图：这一组按参数化模板过滤成一组，顶部给出条数、首末时间与涉及线程，每条带真实参数、耗时和发起调用的源码位置，改完重跑同一场景即可复验。判定细节见 [SQL 日志工具窗口 · 疑似 N+1 徽章](../features/sql-log.md#疑似-n-1-徽章)。

**gutter 右键「最近执行记录」是空的？**

「最近执行记录」从本次会话捕获的日志里反查该位置附近的执行，需要日志捕获处于开启状态，且此前已捕获过该位置的执行。

新会话刚启动、还没跑过 SQL 时显示空态文案属正常现象；日志一直捕获不到时，先按上一节的步骤排查。

**自动弹出的日志窗口能彻底关掉吗？**

可以。「发现 SQL 时自动打开日志窗口」默认开启，捕获到第一条 SQL 时自动展开；手动关掉后本次会话内不再自动弹出。想彻底关闭，在设置页把「发现 SQL 时自动打开日志窗口」关掉即可；重新开启该开关或重启 IDE 后恢复自动展开。

**复制 SQL（按显示模式）与按启动类筛选？**

日志与历史列表右键菜单在原「复制 SQL」之后新增**一条**「复制 SQL（按显示模式）」：产物跟随设置项「SQL 显示模式」（单行 / 关键字换行 / 格式化，默认「关键字换行」），不带展示脱敏与单行档 160 字摘要；旧「复制 SQL」与 Ctrl+C 恒纯 SQL。详见 [SQL 日志工具窗口 · 复制 SQL（按显示模式）](../features/sql-log.md#复制-sql-按显示模式)。

想按来源定位，可开启「在来源位置前显示模块名与启动类名（模块名#启动类名）」（默认关，见[配置详解 · 界面与操作](./configuration.md#界面与操作)），来源**前**出现 `[模块名#启动类名]`；类型过滤弹窗「只看慢查询」之后新增「按启动类筛选」，勾选后只保留对应启动类产生的 SQL，无启动身份条目会被如实滤掉。慢查询仍只按耗时阈值过滤，端点网络读数异常时不计入「慢 N」，列表改显橙色 `[网络链路 {0}ms]` / `[网络探测超时]` 徽章。详见 [SQL 日志工具窗口 · 日志来源身份与按启动类筛选](../features/sql-log.md#日志来源身份与按启动类筛选)。

:::

## 升级与反馈

升级后数据与方言去哪了，以及怎么反馈。

### 升级后 SQL 历史记录去哪了？

v2026.9.2 起，项目内数据目录由 `.idea/mybatis-plus-sql-visualizer/` 改名为 `.idea/sql-visualizer/`（历史 SQL 与临时文件），不做迁移，历史从新目录起算。

::: details 想保留升级前的旧记录（何时看：升级后想找回上一版的历史 SQL）
手动把旧目录 `sql-history/` 下的 `.sql` 文件复制到新目录即可；目录本身的来历与清理入口见[配置详解 · 数据目录](./configuration.md#数据目录)。
:::

### SQL → Java 生成的代码能直接编译吗？

可以。生成代码严格基于 MyBatis-Plus 公开 API（以本地 jar 反编译为唯一权威），不含虚构方法；自动推断实体类后生成 Lambda 形态的类型安全代码。

::: details 哪些情况会回退字符串列 QueryWrapper（何时看：生成结果不是 Lambda 形态）
找不到实体类时回退字符串列 `QueryWrapper`。
:::

::: details 其余 2 个问题（何时看：升级后方言变了，或要提交反馈）

**升级后我的 SQL 方言怎么变了？**

v2026.9.18 起，数据库方言默认改为「智能推断（跟随数据源）」，兜底不再硬编码 MySQL；老配置里从未手动设置过方言的，升级后自动进入推断模式（原默认 MySQL）。想固定方言就在设置页手动选定，也可随时切回「智能推断」；推断规则与「去设置方言」提示见[配置详解 · SQL 预览](./configuration.md#sql-预览)。

**反馈问题需要提供什么信息？**

请到 [官网需求池](https://sql-visualizer.jvtools.cn/about/feedback) 提交反馈。建议附上：

- 插件版本号（设置页「内部构建号」可一键复制）
- IDE 版本（`Help → About`）
- 复现步骤与示例代码
- 相关日志或截图

:::
