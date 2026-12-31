---
title: "数据库方言支持矩阵"
description: "15 种数据库方言支持矩阵：MySQL、PostgreSQL、Oracle、SQL Server、达梦、金仓、openGauss、GaussDB、OceanBase、瀚高、海量、GoldenDB 等，分页渲染与 EXPLAIN 执行计划按方言输出。"
---

<script setup>
import GeoFacts from '../.vitepress/theme/components/GeoFacts.vue'
</script>

# 数据库方言支持矩阵

<GeoFacts />

插件内置 15 种数据库方言，覆盖 Wrapper、XML / 注解动态 SQL、JPA / Hibernate 等来源的 SQL 渲染（分页、标识符引用、UPSERT、批量插入），以及执行计划与增强捕获的方言识别。

**我的数据库能用吗？** 主流数据库基本都在支持面内，共 15 种。装上插件即按当前方言渲染 SQL，零配置；整组已转正发行（自 v2026.10.31 起，逐方言起始版本见[更新日志](/about/changelog)）。

## 方言速览

「EXPLAIN」列＝计划的语句形态与验证程度；「预览形态」列＝计划在面板的呈现族，表格行与 JSON 可结构化对比，文本按原文呈现。

| 方言 | 分页渲染 | EXPLAIN | 预览形态 |
|------|----------|---------|----------|
| MySQL | `LIMIT [offset,] count` | `EXPLAIN <sql>`，真机 | 表格行 |
| MariaDB | `LIMIT [offset,] count` | `EXPLAIN <sql>`，真机 | 表格行 |
| GoldenDB（中兴） | `LIMIT [offset,] count` | —（计划模板未登记） | — |
| PostgreSQL | `LIMIT count OFFSET offset` | `EXPLAIN (FORMAT JSON, VERBOSE) <sql>`，真机 | JSON |
| Oracle | `OFFSET n ROWS FETCH NEXT m ROWS ONLY`（无 offset 时 `FETCH FIRST m ROWS ONLY`） | `EXPLAIN PLAN FOR <sql>`，真机 | 文本 |
| SQL Server | `OFFSET {offset\|0} ROWS FETCH NEXT count ROWS ONLY` | `SET STATISTICS XML`，官方镜像 | 文本 |
| SQLite | `LIMIT count OFFSET offset` | `EXPLAIN QUERY PLAN <sql>`，引擎级单测 | 文本 |
| H2 | `LIMIT count OFFSET offset` | `EXPLAIN PLAN FOR <sql>`，引擎级单测 | 文本 |
| DM（达梦） | `LIMIT [offset,] count` | — | 表格行 |
| KingBase（人大金仓） | `LIMIT count OFFSET offset` | `EXPLAIN (FORMAT JSON) <sql>`，真机 | JSON |
| OceanBase | `LIMIT [offset,] count`（MySQL 模式） | `EXPLAIN <sql>`，社区镜像 | 文本 |
| openGauss | `LIMIT count OFFSET offset` | `EXPLAIN (FORMAT JSON) <sql>`，真机 | JSON |
| GaussDB | `LIMIT count OFFSET offset` | `EXPLAIN (FORMAT JSON) <sql>`，文档级 | JSON |
| HighGo（瀚高） | `LIMIT count OFFSET offset` | `EXPLAIN (FORMAT JSON) <sql>`，社区镜像 | JSON |
| Vastbase（海量） | `LIMIT count OFFSET offset` | `EXPLAIN (FORMAT JSON) <sql>`，社区镜像 | JSON |

## 使用注意

- SQL Server 的 `OFFSET … FETCH` 必须跟在 `ORDER BY` 后：无排序时自动补 `ORDER BY (SELECT NULL)` 占位，否则真机报语法错
- OceanBase 执行计划是 OB 自有 ASCII 计划树（单列 `Query Plan`），按文本档呈现，按文本树规则识别全表扫描类形态并给索引建议（与 MySQL 同口径，建议节挂 MCP `sqlv_explain`）；结构化渲染面只认 MySQL / PostgreSQL 两族格式
- GoldenDB 渲染形态来自厂商文档与驱动级对照（vendor 驱动连 MySQL 8.0 协议实例，384 个保留字逐词全量扫描 PASS），未在 GoldenDB 引擎上验证；计划模板未登记，能力矩阵显示不支持
- 磐维 PanWeiDB：`jdbc:panwei:` / `jdbc:panweidb:` 可识别、增强捕获已登记，日志角标「Panwei（磐维）」；渲染恒按 Oracle——兼容模式由建库参数决定（出厂默认 A＝Oracle），PG / MySQL 模式的库需在面板改选
- 增强捕获（SQL 日志的增强通道）在金仓 / 瀚高 / 海量三族无 attach 端到端读数，渲染与预览不受影响
- openGauss / GaussDB 的 `DELETE ... LIMIT n`、`UPDATE ... LIMIT n` 照常渲染（临时表探针验过语义）；金仓 / 瀚高判不支持，`DELETE ... LIMIT` 尾段被丢弃，执行前自检提示行数上限被静默丢弃。逐方言以预览面板的能力矩阵为准

::: details 依据与验证记录（何时看：核对验证口径与证据编号）

内部验证口径与证据编号（commit 短哈希、任务代号、插件仓路径），仅供维护者核对。

**等级定义**

| 等级 | 含义 |
|------|------|
| 真机引擎级 | 真实数据库引擎上执行插件渲染 SQL 套件（分页 / 引用 / UPSERT / 批量 / 逐保留字扫描）全通过 |
| 社区镜像级 | 仅在社区版或社区第三方镜像实例上完成上述验证，非厂商官方商业版本 |
| 文档级 | 只按官方文档实现，未在真实引擎上执行 |

**支持矩阵（验证等级与依据）**

「渲染」列＝保留字集合全量扫描词数（每词建列后跑 SELECT / INSERT / UPDATE）；「EXPLAIN」逐方言 evidence 见依据索引 `ExplainSupport.kt` 行；「采集」＝增强捕获（字节码 agent）深度，四档见下。

| 方言 | 显示名 | 验证等级 | 渲染 | EXPLAIN | 采集 | 依据 |
|------|--------|----------|------|---------|------|------|
| MySql | — | 真机引擎级 | PASS 262 词 | 真机 | attach E2E | `afd3d091`、`20260828` |
| PostgreSQL | — | 真机引擎级 | PASS 86 词 | 真机 | attach E2E | `afd3d091`、`20261010-1535` |
| Oracle | — | 真机引擎级 | PASS 109 词 | 真机 | attach E2E | `afd3d091`、`20260828`、`20261010-1535` |
| SqlServer | SQL Server | 真机引擎级 | PASS 180 词 | 官方镜像 | attach E2E | `afd3d091`、`b0e79325`、`44c50cd2` |
| H2 | — | 真机引擎级 | PASS TC 套件（H2 2.3.232） | 引擎级单测 | 字节织入 | `DialectH2VerificationTest`、`20260828` |
| Sqlite | SQLite | 真机引擎级 | PASS TC 套件（SQLite 3.50.3） | 引擎级单测 | 织入+冒烟 | `DialectSqliteVerificationTest`、`20260828` |
| MariaDb | MariaDB | 真机引擎级 | PASS 281 词 | 真机 | 织入+冒烟 | `afd3d091`、`e767edc7`、`9409993a` |
| DM | DM（达梦） | 真机引擎级 | PASS 254 词 | 真机 | attach E2E | `afd3d091`、`20260828`、`d14b15a` |
| KingBase | KingBase（人大金仓） | 真机引擎级 | PASS 118 词 | 真机 | 织入+冒烟 | `b29ca61e`、`427f69c9` |
| OceanBase | — | 社区镜像级 | PASS 262 词 | 社区镜像 | 织入+冒烟 | `afd3d091`、`58b8b5f3`、`9409993a` |
| OpenGauss | openGauss | 真机引擎级 | PASS 186 词 | 真机 | 字节织入 | `e767edc7`、`afd3d091` |
| GaussDb | GaussDB | 真机引擎级（Kernel 503） | PASS 197 词 | 文档级 | 字节织入 | `e767edc7`、`afd3d091`、`20261031-1512` |
| HighGo | HighGo（瀚高） | 社区镜像级 | PASS 153 词 | 社区镜像 | 织入+冒烟 | `b29ca61e`、`427f69c9`、`20261030-1300` |
| Vastbase | Vastbase（海量） | 社区镜像级 | PASS 201 词 | 社区镜像 | 织入+冒烟 | `b29ca61e`、`427f69c9`、`d9f9262e` |
| GoldenDb | GoldenDB（中兴） | 文档级（驱动级替代对照） | PASS 384 词（vendor 驱动 × MySQL 8.0.46 协议实例） | 未登记 | 驱动字节登记 | `20261109-1705` |

采集列的四种深度：

- **attach 端到端**：真实应用挂载 agent 后，SQL 事件回流 IDE 有读数。
- **织入+冒烟**：真实驱动字节织入通过 JVM 链接期校验，另在真实 JVM 上做过 premain / attach 冒烟（`matched` / `woven` 计数、宿主无强转异常）；IDE 回流未验证。
- **字节织入**：真实驱动字节织入通过 JVM 链接期校验，未做 attach 冒烟。
- **驱动字节登记**：织入面按 vendor 驱动真实字节登记（连接 / 语句 / prepare 三面），未做冒烟与 attach。

**已知边界（等级口径）**

- 等级口径：「真机引擎级」＝独立数据库实例（含厂商官方镜像）上执行渲染套件；「社区镜像级」只用于社区版或社区第三方镜像（非厂商商业版），如瀚高（V6.0.1，非 V9 线）、海量、OceanBase CE。H2 / SQLite 为嵌入式引擎，本进程内执行，同样计入真机引擎级。
- GaussDB / openGauss 读数都取自 GaussDB Kernel 503.1.0（2023 年内核，兼容命名 A/B/C/PG，不等于 openGauss 5.x / 6.x 的新命名与关键字表）；官方 openGauss 5.0.0 实例因 public schema 无 CREATE 权限未能建夹具表；GaussDB 商用版需华为授权或云实例，未验证。
- GoldenDB 只有厂商文档与驱动级替代对照、无引擎读数，故「全部方言都在厂商官方实例上验证」不成立；增强捕获在金仓 / 瀚高 / 海量三族无 attach 端到端读数，故「增强捕获已验证」对这三族不成立。
- SQL Server 无排序分页补 `ORDER BY (SELECT NULL)` 占位（`b0e79325`）；OceanBase `EXPLAIN` 按文本档接收（`58b8b5f3`），文本树索引建议规则补齐（TABLE SCAN / TABLE FULL SCAN，`9219ca61`）。
- 方言清单以 `DialectRegistry.dialects` 为准（15 种），设置页下拉顺序与本表一致。

**依据索引**

| 标识 | 结论 |
|------|------|
| `afd3d091` | T-DialectExternalGate：真机验证改外部实例门禁，首轮矩阵 13 条（12 PASS / 1 SKIP）；见 `docs/变更记录.md` 2026-10-31 行 |
| `e767edc7` | T-DialectDriverGap：补三族驱动、修六处脚手架缺陷，达梦 / openGauss / GaussDB / MariaDB 真机读数闭环 |
| `b29ca61e` | T-XcDialects3 §7.6b：渲染 SQL 套件在瀚高、海量、金仓三实例全 PASS |
| `427f69c9` | T-XcDialects3 合流：金仓升真机引擎级、瀚高 / 海量升社区镜像级；三族 attach 端到端未闭环 |
| `58b8b5f3` | OceanBase EXPLAIN 由 TABLE 改 TEXT（真机实证返回单列 ASCII 计划树） |
| `b0e79325` | SQL Server 无排序分页渲染非法 T-SQL，补 `ORDER BY (SELECT NULL)`（真机实证） |
| `44c50cd2` | SQL Server EXPLAIN 升为官方镜像引擎级实证（SQL Server 2022 CU27-GDR on Linux） |
| `9409993a` | T-CaptureCoverage：MariaDB / SQLite / OceanBase 采集面字节硬断言 + JVM premain / attach 冒烟 |
| `d14b15a` | T-DmWeave：达梦增强捕获语句面 / prepare 面补登，真库 E2E 红转绿 |
| `d9f9262e` | T-XcDialects3 海量 A 模式真机实证定案 upsert 与 DELETE LIMIT；Vastbase EXPLAIN 社区镜像实证 |
| `ExplainSupport.kt` | `src/main/kotlin/cn/song/mybatisplus/visualizer/sql/ExplainSupport.kt`：14 方言 EXPLAIN 模板与逐条 evidence |
| `20260828` 报告 | `docs/调研报告/20260828-2000-P-立项-05-方言输出真实验证-报告.md`：Tier 2 真机矩阵（MySQL / PostgreSQL / Oracle / SQL Server / MariaDB / 达梦 / 金仓 / H2 / SQLite） |
| `20261010-1535` 发行说明 | `docs/发行说明/20261010-1535-编码期能力补齐与增强捕获方言扩面-发行说明.md`：增强捕获向 PG / Oracle / SQL Server / 达梦 DM8 运行中应用 attach 扩面 |
| `20261030-1300` 发行说明 | `docs/发行说明/20261030-1300-十四方言与采集方言无关化-发行说明.md`：十四方言与采集方言无关化内测版，含已知边界 |
| `20261031-1512` 发行说明 | `docs/发行说明/20261031-1512-十四方言转正与动态标签补全修复-发行说明.md`：转正版，含 GaussDB Kernel 503 与采集 attach 未闭环口径 |
| `20261109-1705` 发行说明 | `docs/发行说明/20261109-1705-内测-beta.1-iBatis2支持与GoldenDB方言与SQL列表提速-发行说明.md`：GoldenDB 第 15 方言与增强捕获三面登记 |
| `DialectH2VerificationTest` | `src/test/kotlin/cn/song/mybatisplus/visualizer/sql/verify/DialectH2VerificationTest.kt`：H2 2.3.232 上跑 TC 套件与保留字扫描 |
| `DialectSqliteVerificationTest` | `src/test/kotlin/cn/song/mybatisplus/visualizer/sql/verify/DialectSqliteVerificationTest.kt`：SQLite 3.50.3 上跑 TC 套件与保留字扫描 |

:::

> 对方言支持有建议或遇到问题？[直达需求反馈池](/about/feedback?category=other)
