---
title: "SQL Visualizer MCP Server（AI Agent 的 SQL 渲染与还原工具）"
description: "MyBatis SQL Visualizer 的 MCP Server 把 SQL 能力交给 AI Agent——12 个 MCP 工具（11 个实质只读 + 1 个占位返回不支持）：渲染可执行 SQL、还原日志、查表结构、EXPLAIN 执行计划、回滚预案与性能建议。"
---

<script setup>
import GeoFacts from '../.vitepress/theme/components/GeoFacts.vue'
</script>

# MCP Server：给 AI Agent 的 SQL 工具

<GeoFacts />

插件向 IDEA 内置 MCP Server 注册了 12 个 MCP 工具：11 个实质只读 + 1 个占位返回不支持（`sqlv_index_stats` 为 OpenIDEA 版专有索引通道，IntelliJ 版恒返回 `unsupported`）。这让 [Claude Code](https://code.claude.com/docs/en/overview)、[Cursor](https://cursor.com/)、[JetBrains AI Assistant](https://www.jetbrains.com/ai-ides/)、[Codex](https://github.com/openai/codex)、[ZCode](https://zcode.z.ai/cn)、[DeepSeek Harness](https://www.deepseek.com/harness/) 这类外部 agent 能直接调用插件的 SQL 能力：渲染可执行 SQL、查表结构、拿执行计划。你在 IDE 里照常写代码，agent 在旁边干活，两边互不打扰。

![SQL Visualizer MCP Server：外部 agent 经 MCP 连到 IDEA 内置 MCP Server，调用插件注册的 12 个 MCP 工具（11 个实质只读 + 1 个占位返回不支持）——按 agent 工作流分三组：拿 SQL（5 个）、看库（2 个）、执行前把关（5 个，含 1 个占位）](/demo/mcp-overview.svg)

## 快速上手

1. 确认 IDEA 为 2025.2 及以上——MCP Server 为平台内置，无需另装插件
2. 在支持 MCP 的 agent 里添加当前 IDE 的 MCP Server 连接（如 Claude Code 的 `use_idea_mcp`），工具列表里即可看到 `sqlv_*` 12 个 MCP 工具（11 个实质只读 + 1 个占位返回不支持）
3. 直接调用。比如把一段 mapper XML 丢给 `sqlv_render_sql`，拿回来的就是参数已回填、可直接执行的真 SQL

不需要改一行项目代码，也不用在插件里做额外配置；想控制哪些工具对 agent 可见，见下文「设置页门控」。

## 十二个工具

共 12 个 MCP 工具：11 个实质只读 + 1 个占位返回不支持（`sqlv_index_stats` 在 IntelliJ 版恒返回 `unsupported`，不可当作可用能力）。按 agent 的工作流分三组：先拿到 SQL，再了解数据库，最后执行前把关（5 项中含 1 个占位）。

### 拿 SQL

| 工具 | 输入 | 产出 |
|------|------|------|
| `sqlv_render_sql` | `filePath` + `line`（项目相对路径或项目内绝对路径，配行号），或直接贴 `xmlSnippet`（mapper XML 片段）；配了外部模板渲染时另可传 `paramsJson` | 真实可执行 SQL——参数已回填，渲染降级处附说明 |
| `sqlv_render_logs` | `logText` 整段控制台日志原文（可选自定义 `sqlPrefix` / `paramPrefix` 等前缀） | MyBatis / Hibernate / JdbcTemplate 日志还原成的可执行 SQL |
| `sqlv_crud_sql` | `filePath` 或 `className`（MyBatis-Plus 实体类） | INSERT / UPDATE / SELECT / DELETE 四件套 |
| `sqlv_reverse_sql` | `sql` 一条 SQL | 反向生成的 MyBatis-Plus Java 代码 |
| `sqlv_history_search` | 关键词 / 正则 / 时间范围 / 来源文件四维过滤（默认只搜当日，`allDates=true` 搜全量） | 历史落盘 SQL 的命中摘要与计数（时间戳、SQL 预览、来源位置、耗时、mapper 语句 id），新的在前、有上限不整段倾倒 |

### 看库

| 工具 | 输入 | 产出 |
|------|------|------|
| `sqlv_schema_context` | `tables` 表名清单（可选 `dataSource`、`maxTables`，默认最多 8 张、上限 20） | 数据源真实的表列结构、类型与注释，紧凑上下文 |
| `sqlv_explain` | `selectSql` 单条 SELECT（可选 `dataSource`；`dialect` 可省略，按数据源 URL 自动识别） | 按方言派发的 EXPLAIN 执行计划文本，附驱动 notices 与 index hints 建议 |

### 执行前把关

| 工具 | 输入 | 产出 |
|------|------|------|
| `sqlv_check_sql` | `sql` 一条 SQL | 静态写风险与类型核查结论 |
| `sqlv_mapper_check` | mapper XML（`xmlSnippet` 或 `filePath`），可选 `simulate` | mapper 契约核查；simulate 模式对渲染产物做写风险与性能分析——校验器给不出的证据形态 |
| `sqlv_rollback_plan` | `sql` 一条 INSERT / UPDATE / DELETE（可选 `primaryKeyColumns`） | 回滚预案——只产出预案，不执行任何语句 |
| `sqlv_perf_advice` | `sql` 一条 SQL | 按 21 条内置规则给性能建议，最多 30 条、超限按严重级别裁剪保留高危 |
| `sqlv_index_stats` | - | 索引统计（OpenIDEA 版专有，本版恒返回 `unsupported`；占位项，不产出统计读数） |

## 校验给置信度，这里给证据

插件里的各类校验与提示，给出的是置信度评分——「可能有风险」「建议关注」。MCP 工具走的是另一条路：把渲染链真实产出的可执行 SQL 本体交给 agent，agent 不用猜，拿着证据改代码。

比如 `sqlv_mapper_check` 除了静态契约核查，还能对渲染产物做写风险与性能分析——这是静态校验器产不出的实证形态。

### 输出分档（省 AI 上下文）

`sqlv_render_logs` 与 `sqlv_history_search` 支持一个可选的 `detail` 参数。不传时行为与原来完全一致——每条语句都带完整还原 SQL，历史契约不变；传 `detail=false` 拿到的是摘要档：一行头部加 160 字符的 SQL 预览，适合上下文预算紧张、只需要先看「有哪些」的场景。默认档不变意味着老会话里的调用不需要任何改动。

## 统一 JSON 信封

12 个 MCP 工具的返回统一走 JSON 信封；入参名不变，旧调用方继续读 `data.text` 即可拿到与原先逐字相同的文本。

成功响应：`{"ok":true,"confidence":"exact|partial|unresolved","data":{…,"text":"<旧返回文本逐字>"}}`。`data.text` 逐字保留旧返回文本，结构化字段并列在 `data` 中；`confidence` 只降不升——有未解析参数、渲染告警或降级信号时如实标 `partial` / `unresolved`，不会把 `partial` 抬回 `exact`。

失败响应：`{"ok":false,"confidence":"unresolved","error":{"code","messageKey","detail","aliases"}}`。`code` 为小写契约码，旧大写码保留在 `aliases` 中，`messageKey` 为消息键、`detail` 为 agent 可读原因；不抛平台异常、不在 IDE 里弹框，agent 拿到就能自行决定重试还是换路。第 12 个占位工具 `sqlv_index_stats` 也走这条失败出口，`code` 为 `unsupported`。

MCP 覆盖度自证字段 `checksExecuted` / `checksSkipped` 只接入 `sqlv_explain` 与 `sqlv_mapper_check` 的成功响应，落在原有正文末尾：前者列出实际执行的检查码，后者列出跳过的检查码及原因，让 agent 能判断这份结论覆盖了哪些环节。

## 典型工作流

<GifPlayer src="/demo/mcp-agent.gif" alt="AI Assistant 的 ACP agent 经 IDE 内置 MCP 调用 sqlv_check_sql：面板中出现 mcp: idea/sqlv_check_sql 调用卡，随后按工具返回的语句类型、dangerous 与 findings 给出分析结论" />
以「让 agent 查一条慢 SQL 的病根」为例，agent 会按需串起这些工具：

1. `sqlv_render_sql` 按文件与行号拿到真实可执行 SQL（参数已回填，不是源码里的 `?` 占位）
2. `sqlv_explain` 对这条 SELECT 拿执行计划——末尾如果命中全表扫描、filesort 之类模式，还会附 `index hints` 建议
3. `sqlv_perf_advice` 按 21 条规则拿性能建议；`sqlv_schema_context` 顺带取回表的列注释与结构佐证
4. 改完代码再用 `sqlv_render_sql` 复验渲染产物；写操作改动前可用 `sqlv_rollback_plan` 备好回滚预案

每一步都是确定性输出：SQL 是渲染链的真实产物，计划是数据库真实返回，建议有规则出处——不掺杂「我觉得」。

## 使用口径

| 工具 / 场景 | 口径 |
|------------|------|
| `sqlv_render_sql` | 一次渲染一条语句；同一位置有多个候选时取第一个并注明，多语句日志请交给 `sqlv_render_logs` |
| 带 `filePath` 的三个工具（`sqlv_render_sql` / `sqlv_crud_sql` / `sqlv_mapper_check`） | 路径口径一致：项目相对路径（相对项目根，如 `src/main/resources/mapper/UserMapper.xml`）或项目内绝对路径都收；项目外路径与 `..` 上跳一律拒绝 |
| `sqlv_schema_context` / `sqlv_explain` | 配置了多个数据源时显式指名 `dataSource`——目标数据源未在 Database 工具窗连接并内省时，同名表可能改从其他数据源解析；`sqlv_schema_context` 的成功输出首行会披露实际命中的数据源（`source: …`），未指名 `dataSource` 时标注 `auto-resolved` 并附 pin 提示，照提示重试即可锁定意图库 |
| `sqlv_render_logs` / `sqlv_rollback_plan` / `sqlv_mapper_check` | 语句头会带上语句名（取自日志前导 `-- Name:` 注释），多语句输出一目了然 |
| `sqlv_perf_advice` | 单条文案超长会被截断，避免无上限输出 |

## 错误码

调用失败一律返回上文「统一 JSON 信封」的失败形态，`error.code` 为小写契约码，旧大写码保留在 `error.aliases` 中（下表第三列）：

| 小写契约码 | 含义 | 旧大写码（`aliases`） |
|-----------|------|----------------------|
| `mcp_read_only` | 语句本身是写操作——需要连库执行的入口只接受 SELECT，这是第一道结构判定 | `MCP_READ_ONLY` |
| `sql_blocked` | 语句形态违规：多条语句、锁读（`FOR UPDATE` / `FOR SHARE`）、`SELECT … INTO`、解析失败（判不了就拒绝，不放行） | `SQL_BLOCKED` |
| `invalid_argument` | 入参缺失或形态非法（路径给得不全、`line` 越界、方言名不认识等） | `INVALID_ARGUMENT` |
| `datasource_not_found` | 数据源别名不匹配，或项目里还没有数据源；错误文本会列出可用的数据源名 | `DATASOURCE_NOT_FOUND` |
| `datasource_unreachable` | 建连或执行失败（不可达、鉴权失败等） | `DATASOURCE_UNREACHABLE` |
| `schema_not_available` | 表在所有数据源都取不到元数据（数据源未连接或内省未完成） | `SCHEMA_NOT_AVAILABLE` |
| `dialect_unsupported` | 当前方言没有对应的 EXPLAIN 渲染 | `DIALECT_UNSUPPORTED` |
| `source_not_found` | 给定位置找不到可识别的 SQL 源：不是语句行、路径在项目外、文件不存在，或该位置是插件尚未支持的模板格式 | `SOURCE_NOT_FOUND` |
| `tool_disabled` | 该工具在设置页被禁用；外部会话即使记住工具名直接调用也会拿到这个码，不执行任何工具逻辑 | `TOOL_DISABLED` |
| `project_not_ready` | 项目索引未完成或正在关闭，稍后重试 | `PROJECT_NOT_READY` |
| `unsupported` | 本宿主不提供该工具——`sqlv_index_stats` 为 OpenIDEA 版专有，IntelliJ 版恒返回此码 | `UNSUPPORTED` |

## 使用前提

- IDEA 2025.2 及以上：MCP Server 为平台内置，无需另装
- IDEA 2024.3 ~ 2025.1 不支持此功能面（平台没有内置 MCP Server），插件其余功能不受影响
- LightEdit 单文件模式下也注册 `sqlv_` 工具
- 环境里没有 MCP Server 插件时零影响：插件的 MCP 注册整份不加载，其余功能照常

### 版本兼容矩阵（何时看：想确认当前 IDE 上「设置页门控」是否生效）

平台的工具过滤器扩展点在不同版本线上形态不同，插件按探测结果分别适配：

| IDEA 版本（实测 build） | 平台过滤器扩展点 | MCP 服务 | 设置页门控 |
|---|---|---|---|
| 2024.3 ~ 2025.1 | 无内置 MCP Server | 不支持 | — |
| 2025.2 / 2025.3（253.31033） | 无 | 正常 | 不生效 |
| 2026.1.x 早期（261.17801） | 无 | 正常 | 不生效 |
| 2026.1.x 中间形态（261.22158） | 有，返回 `StateFlow` | 正常 | 不生效 |
| 2026.1.x（261.24374 / 261.25134） | 有，`getFilters` 形态 | 正常 | 生效 |
| 2026.2 / 2026.3（262.10968 / 263.7307） | 有，`applyFilters` 形态 | 正常 | 生效 |

标「不生效」的版本上，插件注册的工具和其他工具一样正常可见可用，只是设置页里逐个关掉的工具不会从 agent 的工具清单里隐藏——那一代平台没有对应扩展点，不是插件故障。

::: warning IDEA 2026.1.x（261）升级提示
插件 2026.10.29 及更早的版本在 IDEA 2026.1.x（261.22158 起）上会让**内置 MCP Server 对所有客户端不可用**：任何客户端连接都返回 500，其他插件注册的工具也一并消失，关掉插件里的 MCP 总开关同样无效（只能卸载插件）。升级到修复版即恢复，无需改任何配置。
:::

## 设置页门控

<GifPlayer src="/demo/mcp.gif" alt="插件设置页「MCP 工具」子页门控：横幅提示 12 个 MCP 工具已注册（11 个实质只读 + 1 个占位返回不支持），总开关关闭时十二项整组置灰；重新开启后单独停用 sqlv_rollback_plan，横幅即时变为「已停用 1 个工具——停用的工具不会出现在 AI 助手的工具清单」；左树同屏可见平台 Tools > MCP Server > Exposed Tools 入口" />
设置 → 「MCP 工具」子页提供门控区：

- 总开关：整体启停插件的 MCP 功能
- 12 个 MCP 工具逐项启用 / 禁用（含占位返回不支持的 `sqlv_index_stats`）
- 「全部启用」「全部禁用」快捷切换

所有变更即时生效：下一次工具列表刷新或工具调用就按新配置走，无需重启 IDE。子页里改动并确定即广播，挂到平台扩展点上的过滤 provider 当场热注册或热注销——不需要重启。

门控到底有没有挂上，设置页 MCP 区有一行只读状态直接回答：已生效 / 平台契约未识别 / 已关闭 / 无此能力 / 已熔断 / 尚未探测，不用翻 `idea.log` 猜。平台过滤器契约若再变形，探测走的是白名单策略——出现任何未登记的方法形态就整份不注册；万一运行期仍被调到未知方法，代理先按返回类型给出安全值、并立刻把自己从平台扩展点摘掉，最坏结果是门控不生效而不是 MCP 服务不可用。需要逃生时还可以只关掉过滤注册、不卸载插件。

禁用也不只是「从清单里消失」：所有工具共用的执行入口在每次调用前都会重新核对开关——外部会话即使记住了工具名直接调用，也会拿到 `tool_disabled` 错误，不会执行任何工具逻辑。

::: details 与平台 MCP 开关的关系（何时看：关了插件开关 agent 仍能看到别的工具，或想彻底关闭 MCP 服务时）
这里的开关只管插件的 12 个 MCP 工具对 agent 是否可见，与 IDE「工具 → MCP 服务器」页的「启用 MCP 服务器」相互独立——后者是平台内置 MCP 服务（127.0.0.1:64342）的总开关，其他插件与平台自带的工具都挂在同一个服务下。关掉插件开关不会动平台开关：服务照常，插件经平台的工具过滤扩展（`mcpToolFilterProvider`）把 `sqlv_*` 从 agent 的工具清单摘掉——下一次列表刷新或新会话即生效，已连接的客户端刷新后可见。
:::

## 只读与安全

11 个实质只读工具全部向 agent 显式声明只读、幂等、非破坏性，可以放心交给 agent 自动调用；第 12 个 `sqlv_index_stats` 是占位项，在 IntelliJ 版恒返回 `unsupported`，既不产出索引读数也不执行任何副作用。除此之外还有几道防线：

- 查询白名单：需要连库执行的入口只接受 SELECT——语句结构判定加关键字粗扫两道保险，判不了的一律拒绝而不是放行；判定前会剥离字符串字面量，避免字面量里的关键字造成误判
- 全程零弹窗：MCP 调用链不会在 IDE 里弹任何对话框打断你——不合规的请求以错误消息返回给 agent，数据库建连也不会弹密码询问
- 审计留痕：每次工具调用都会在 IDE 日志（idea.log）写一条 `[MCP-AUDIT]` 审计记录

## 计划与建议类输出

涉及连接数据库的输出还带几类附加信息：

| 工具 | 附加信息 |
|------|---------|
| `sqlv_explain` | 执行前先清掉连接上残留的驱动消息，PostgreSQL 的 NOTICE / WARNING 等以 `notices` 节随计划一并返回；计划末尾对高频低效模式（大表全表扫描、filesort / temporary、PG Seq Scan 等）追加 `index hints` 建议——只提示，不改 SQL 也不执行 |
| 连库查询 | 查询不存在的表名（AI 生成的幻觉表名是高频场景）时，负结果按数据源缓存 30 秒，长会话里同一个幻觉表名不会反复触发全库扫描 |

> 对 MCP 工具有建议或遇到问题？[直达需求反馈池](/about/feedback?category=mcp)
