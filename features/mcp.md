---
title: "SQL Visualizer MCP Server（AI Agent 的 SQL 渲染与还原工具）"
description: "MyBatis SQL Visualizer 的 MCP Server 把 SQL 能力交给 AI Agent——12 个 MCP 工具：渲染可执行 SQL、还原日志、查表结构、EXPLAIN 执行计划、回滚预案与性能建议。"
---

<script setup>
import GeoFacts from '../.vitepress/theme/components/GeoFacts.vue'
</script>

# MCP Server：给 AI Agent 的 SQL 工具

<GeoFacts />

插件向 IDEA 2025.2+ 内置 MCP Server 注册 12 个工具，供外部 AI agent 直接调用插件的 SQL 能力。你在 IDE 写代码，agent 在旁边干活，互不影响。

![MCP Server 架构：外部 agent 经 IDE 内置 MCP Server 调用插件的 SQL 工具](/demo/mcp-overview.svg?v=20261224)

## 快速上手

1. 确认 IDEA 为 2025.2 及以上，MCP Server 平台内置，无需另装
2. 在支持 MCP 的 agent 里添加当前 IDE 的 MCP Server 连接（如 Claude Code 的 `use_idea_mcp`），工具列表即见 `sqlv_*`
3. 直接调用：把一段 mapper XML 丢给 `sqlv_render_sql`，拿回参数已回填的可直接执行 SQL

不改项目代码，零额外配置；控制工具对 agent 的可见性见「设置页门控」。

## 十二个工具

按 agent 工作流分三组：拿 SQL 5 / 看库 2 / 执行前把关 5。

| 工具 | 入参 | 产出 |
|------|------|------|
| `sqlv_render_sql` | `filePath` + `line`，或 `xmlSnippet`；配外部模板时传 `paramsJson` | 参数已回填的可执行 SQL，降级处附注 |
| `sqlv_render_logs` | `logText` 整段日志（可选 `sqlPrefix` / `paramPrefix`） | MyBatis / Hibernate / JdbcTemplate 日志还原的 SQL |
| `sqlv_crud_sql` | `filePath` 或 `className`（实体类） | INSERT / UPDATE / SELECT / DELETE 四件套 |
| `sqlv_reverse_sql` | `sql` | 反向生成的 MyBatis-Plus Java 代码 |
| `sqlv_history_search` | 关键词 / 正则 / 时间范围 / 来源文件（默认当日，`allDates=true` 全量） | 落盘 SQL 命中摘要（时间戳、预览、来源位置、耗时、mapper 语句 id），新的在前、限量 |
| `sqlv_schema_context` | `tables` 表名清单（可选 `dataSource`、`maxTables`，默认 8、上限 20） | 表列结构、类型与注释的紧凑上下文 |
| `sqlv_explain` | `selectSql` 单条 SELECT（可选 `dataSource`；`dialect` 可省，按 URL 自动识别） | 按方言派发的 EXPLAIN 文本，附 notices 与 index hints |
| `sqlv_check_sql` | `sql` | 静态写风险与类型核查结论 |
| `sqlv_mapper_check` | mapper XML（`xmlSnippet` 或 `filePath`），可选 `simulate` | 契约核查；simulate 另做写风险与性能分析——静态校验器给不出的证据 |
| `sqlv_rollback_plan` | `sql` 一条 INSERT / UPDATE / DELETE（可选 `primaryKeyColumns`） | 回滚预案——只产出不执行 |
| `sqlv_perf_advice` | `sql` | 21 条内置规则出建议，最多 30 条、超限按严重级裁剪保留高危 |
| `sqlv_index_stats` | - | 索引统计（OpenIDEA 专有通道；IntelliJ 版恒 `unsupported`） |

仅 `sqlv_index_stats` 占位返 `unsupported`，其余均为只读

### 校验给置信度，这里给证据

插件里的校验给的是置信度——「可能有风险」「建议关注」。MCP 工具走另一条路：把渲染链产出的真实 SQL 交给 agent，不用猜，拿证据改代码。`sqlv_mapper_check` 即典型：除契约核查外还能对渲染产物做写风险与性能分析。

**输出分档**：`sqlv_render_logs` 与 `sqlv_history_search` 支持可选 `detail`——不传同原来（每条带完整 SQL）；`detail=false` 取摘要档：一行头部 + 160 字符预览。

::: details 使用口径（何时看：多数据源 / 路径 / 输出截断）

| 工具 / 场景 | 口径 |
|------------|------|
| `sqlv_render_sql` | 一次一条；同位置多候选取第一个并注明，多语句日志交 `sqlv_render_logs` |
| 带 `filePath` 的三个工具（`sqlv_render_sql` / `sqlv_crud_sql` / `sqlv_mapper_check`） | 项目相对（如 `src/main/resources/mapper/UserMapper.xml`）或项目内绝对路径都收；项目外与 `..` 上跳拒 |
| `sqlv_schema_context` / `sqlv_explain` | 多源时显式指名 `dataSource`——目标库未在 Database 窗连接内省时同名表可能从别处解析；成功输出首行披露命中源（`source: …`），未指名时标 `auto-resolved` 并附 pin 提示 |
| `sqlv_render_logs` / `sqlv_rollback_plan` / `sqlv_mapper_check` | 语句头带语句名（取自日志前导 `-- Name:`） |
| `sqlv_perf_advice` | 单条文案超长即截断，防无上限输出 |

:::

## 统一 JSON 信封

12 个工具统一走 JSON 信封：成功 `ok: true` 带 `confidence`（`exact` / `partial` / `unresolved`，只降不升）与 `data`；失败 `ok: false` 带 `error{code, messageKey, detail, aliases}`。入参名不变，`data.text` 逐字保留旧文本。

::: details 信封示例与覆盖度自证（何时看：写对接代码或排查字段含义）

```json
{"ok":true,"confidence":"exact|partial|unresolved","data":{"…":"…","text":"<旧返回文本逐字>"}}
{"ok":false,"confidence":"unresolved","error":{"code":"…","messageKey":"…","detail":"…","aliases":["…"]}}
```

**成功**：结构化字段与 `data.text` 并列在 `data`；`confidence` 只降不升——有未解析参数、渲染告警或降级即标 `partial` / `unresolved`。

**失败**：`messageKey` 为消息键、`detail` 为 agent 可读原因；不抛平台异常、不弹框，由 agent 决定重试或换路。

**覆盖度自证**：`checksExecuted` / `checksSkipped` 只接入 `sqlv_explain` 与 `sqlv_mapper_check` 的成功响应，落在正文末尾——前者列实际执行的检查码，后者列跳过项及原因。

:::

`error.code` 取小写契约码，`aliases` 同时带旧大写码（小写码的大写形式）。

::: details 错误码（何时看：调用返回 ok:false）

| 小写契约码 | 含义 |
|-----------|------|
| `mcp_read_only` | 语句是写操作——连库入口只收 SELECT |
| `sql_blocked` | 形态违规：多语句、锁读（`FOR UPDATE` / `FOR SHARE`）、`SELECT … INTO`、解析失败即拒 |
| `invalid_argument` | 入参缺失或非法（路径不全、`line` 越界、方言名不识） |
| `datasource_not_found` | 别名不匹配或项目无数据源；错误文本列可用名 |
| `datasource_unreachable` | 建连或执行失败（不可达、鉴权失败） |
| `schema_not_available` | 各源都取不到该表元数据（未连接或内省未完成） |
| `dialect_unsupported` | 当前方言无 EXPLAIN 渲染 |
| `source_not_found` | 该位置无可用 SQL 源：非语句行、路径在项目外、文件不存在或模板未支持 |
| `tool_disabled` | 工具在设置页被禁用；直接调用也拿到此码，不执行逻辑 |
| `project_not_ready` | 索引未完成或项目正在关闭，稍后重试 |
| `unsupported` | 本宿主不提供该工具 |

:::

## 典型工作流

<GifPlayer src="/demo/mcp-agent.gif" alt="agent 经 IDE 内置 MCP 调用 sqlv_check_sql，面板出现调用卡并给出结论" />

以「查一条慢 SQL 的病根」为例，agent 按需串起这些工具，每步都是确定性输出（SQL 是渲染链真实产物，计划由数据库真实返回，建议有规则出处）：

1. `sqlv_render_sql` 按文件与行号拿可执行 SQL（参数已回填，不是源码里的 `?`）
2. `sqlv_explain` 取执行计划——命中全表扫描、filesort 时附 `index hints`
3. `sqlv_perf_advice` 按 21 条规则出建议；`sqlv_schema_context` 取回列注释与结构佐证
4. 改完代码用 `sqlv_render_sql` 复验；写操作前用 `sqlv_rollback_plan` 备预案

## 使用前提

- IDEA 2025.2+：MCP Server 平台内置
- IDEA 2024.3 ~ 2025.1 不支持此功能面（平台无内置 MCP Server），其余功能照常
- LightEdit 单文件模式也注册 `sqlv_` 工具
- 无 MCP Server 插件时零影响：MCP 注册整份不加载

## 设置页门控

<GifPlayer src="/demo/mcp.gif" alt="设置页「MCP 工具」子页：总开关整组置灰，停用单工具即时提示" />

设置 → 「MCP 工具」子页：总开关整体启停 MCP 功能，12 个工具逐项启用 / 禁用，另有「全部启用」「全部禁用」。

变更即时生效，无需重启 IDE：子页确定即广播，过滤 provider 当场热注册或热注销。禁用不只是「从清单消失」——共用入口每次调用前重核开关，记住工具名直接调用也返 `tool_disabled`。

::: details 门控状态与探测白名单（何时看：状态行怎么看、平台契约再变形时）

**状态行**：一行只读状态回答门控是否挂上——已生效 / 平台契约未识别 / 已关闭 / 无此能力 / 已熔断 / 尚未探测，不必翻日志。

**探测策略**：契约再变形走白名单——出现未登记形态即整份不注册。

**运行期兜底**：被调到未知方法时代理按返回类型给安全值并立刻摘掉自己；最坏是门控不生效，非服务不可用。

**逃生**：可只关过滤注册，不卸载插件。

:::

::: details 与平台 MCP 开关的关系（何时看：关了插件开关 agent 仍见别的工具，或想彻底关闭 MCP 服务）

**相互独立**：这里只管插件 12 个工具对 agent 是否可见，与 IDE「工具 → MCP 服务器」页的「启用 MCP 服务器」独立。

**平台开关**：后者是平台内置 MCP 服务（`127.0.0.1:64342`）总开关，其他插件与平台工具都挂其下。

**关插件开关**：不动平台开关——经 `mcpToolFilterProvider` 把 `sqlv_*` 摘掉，下次刷新或新会话生效。

:::

### 版本兼容

平台过滤器扩展点各版本线形态不同，插件按探测结果适配。

::: details 版本兼容矩阵（何时看：想确认当前 IDE 上门控是否生效）

| IDEA 版本（实测 build） | 平台过滤器扩展点 | MCP 服务 | 设置页门控 |
|---|---|---|---|
| 2024.3 ~ 2025.1 | 无内置 MCP Server | 不支持 | — |
| 2025.2 / 2025.3（253.31033） | 无 | 正常 | 不生效 |
| 2026.1.x 早期（261.17801） | 无 | 正常 | 不生效 |
| 2026.1.x 中间形态（261.22158） | 有，返回 `StateFlow` | 正常 | 不生效 |
| 2026.1.x（261.24374 / 261.25134） | 有，`getFilters` 形态 | 正常 | 生效 |
| 2026.2 / 2026.3（262.10968 / 263.7307） | 有，`applyFilters` 形态 | 正常 | 生效 |

「不生效」的版本上插件工具照常可用，只是设置页关掉的工具不从 agent 清单隐藏——该代平台无对应扩展点，非插件故障。

:::

::: warning IDEA 2026.1.x（261）升级提示
插件 2026.10.29 及更早的版本在 IDEA 2026.1.x（261.22158 起）上会让**内置 MCP Server 对所有客户端不可用**：任何客户端连接都返回 500，其他插件注册的工具也一并消失，关掉插件里的 MCP 总开关同样无效（只能卸载插件）。升级到修复版即恢复，无需改任何配置。
:::

## 只读与安全

所有工具均向 agent 声明只读、幂等、非破坏性，可放心自动调用。三道防线：

- **查询白名单**：连库入口只接受 SELECT——结构判定 + 关键字粗扫两道保险，判不了一律拒绝；判定前剥离字符串字面量防误判
- **全程零弹窗**：调用链不在 IDE 弹任何对话框——不合规请求以错误消息回给 agent，建连不弹密码
- **审计留痕**：每次调用在 idea.log 写一条 `[MCP-AUDIT]` 记录

连库输出另带附加信息：

- `sqlv_explain`：执行前清掉连接上残留的驱动消息，PostgreSQL 的 NOTICE / WARNING 以 `notices` 节随计划返回；末尾对高频低效模式（大表全表扫、filesort / temporary、PG Seq Scan）追加 `index hints`——只提示，不改不执行
- 连库查询：查不存在的表名（AI 幻觉表名高频）时，负结果按数据源缓存 30 秒，不反复触发全库扫

> 对 MCP 工具有建议或问题？[直达需求反馈池](/about/feedback?category=mcp)
