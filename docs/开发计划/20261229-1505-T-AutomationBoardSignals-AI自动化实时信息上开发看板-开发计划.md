# T-AutomationBoardSignals：AI 自动化实时信息上开发看板的需求分析与立项

- **立项日**：2026-12-29 15:05（Asia/Shanghai）
- **触发**：用户 2026-12-29 14:57「还有这个开发看板 我们ai自动化的一些实时信息 有哪些可以体现到上面的 你分析下需求生成开发计划文件」；15:00 补充「如果是需要存后端的话 也可以保留最近几个」（后一句针对运行记录作业持久化，已另开 `lane/all-runs-jobs` 处理，不在本计划范围）。
- **状态**：🔵 已立项 · 待实施（本文件只做需求分析与项目立项，不改代码、不部署、不 push）。

## 一、现状取证

**公开载荷三层白名单防线**（`sql-visualizer-admin`）：
1. `src/services/dev-board-sync.ts:2439 buildPublicBoard`：逐字段显式重建，无 spread / 原始对象透传；
2. `src/modules/admin/board.ts:30 GET /api/v1/public/dev-board`：`caches.default` 缓存 TTL 运行中 10s / 空闲 60s，命中零 KV 读；
3. 官网 `.vitepress/theme/components/board/devBoard.ts:611 normalizeDevBoard`：前端再白名单重建。

**已落地的 AI / 自动化能力（13 项，按数据流向）**：

| 能力 | 源码证据 | 现流向 | 上公开看板？ |
|---|---|---|---|
| `buildReviewHints`（9 种 kind，`MAX_REVIEW_HINTS=12`，`STALE_REVIEW_DAYS=14`） | `dev-board-sync.ts:1939` | 仅后台 `reviewHints` → 管理台「自动校核建议」区；`tests/dev-board.test.ts:2030` 断言公开无 `reviewHints` | 明细绝不；按类聚合纯计数可 |
| `pending_release`（master CI success + `开发中/内测 Beta` + 11 条 `RELEASE_TAG_RULES` 全未命中） | `dev-board-sync.ts:2032`（`bf03bad` 收紧「规划中」误报） | 仅后台 hints | 明细绝不；待发版候选计数可 |
| `buildFrStaleHints` 候选 0（`status=2` 且 ≥14 天无官方动作） | `dev-board-sync.ts:2076`，`maintenance.fr_stale_days` | 仅后台 hints（线上实读 1 条 `FR-0045` 60 天） | 绝不 |
| `buildReleaseVersionHints` C1（已完成 FR 缺版本号回填建议） | `dev-board-sync.ts:2117` | 仅后台 hints + `adoptReleaseVersionHint:2670` | 绝不 |
| `buildBountyPrescreenHints` C2（悬赏新单预筛、30 天 hash 去重） | `dev-board-sync.ts:2168` | 仅后台 hints | 绝不 |
| `inferReleaseTags`（11 组白名单关键词匹配 stable release notes） | `dev-board-sync.ts:1811` | KV `items.releaseTag` + 审计 `release_tag_inferred` | 计数可；rule id / 版本明细不可 |
| `applyReleaseTransitions`（真发布自动转「已发布」） | `dev-board-sync.ts:2208` | **已上板**（当前在研「已发布」列）+ 审计 `release_stage_transition` | 结果已公开；自动流转次数计数可 |
| `reconcileDevBoardIntent`（结构化公开意图清单受控对齐） | `dev-board-sync.ts:1858` + 主仓 `dev-board/intent.json` | **已上板**（待发版修复批次阶段/摘要）+ 审计 `intent_sync` | 对齐次数计数可；intent 原始对象不可 |
| `aggregateFbStats` 的 `PublicFbSummary`（5 个纯计数字段） | `dev-board-sync.ts:1541` / `:2494` | **公开载荷已含但 `DevBoard.vue` 未渲染**；7 个诊断数组仅后台 | 纯计数可直接渲染；诊断数组绝不 |
| C3 `notification-auto-retry.ts`（502/503/504/520–526 + 超时重试 ≤2 次/≤7s） | `src/services/notification-auto-retry.ts:43`、`src/index.ts:232` | 仅日志 + `sys_audit_logs(action='notification_auto_retry')` | 仅后台健康度；公开最多布尔级 |
| `gen-dev-board-intent.py`（CHANGELOG `[Unreleased]` → `intent.json`） | 主仓 `dev-support/`，自测 6 组 | 公开产物 + 后台同步源（已上板） | 条目数/生成时间可；编号脱敏见 §三 |
| `gen-doc-drafts.py` C5（变更记录/计划索引草稿生成） | 主仓 `dev-support/`，仅 `.local/doc-drafts/` | 仅本地草稿/stdout，未公开 | 仅「待审核草稿计数」可；草稿正文/计划名绝不 |
| C4 悬赏关联徽标（`hasBounty` / `bountyNo`） | `20261229-1334` 计划 §七 | **已上板**（6 条公开需求池徽标） | 已公开，不新增此类字段 |

**现有公开顶层白名单**：`generatedAt, stale, latestStable, latestBeta, inDevelopment, recentReleases, ci, fbSummary`；其中 `fbSummary` 的 `inProgress / completed / statusChanges30d / shippedLogs30d / releaseVersions` 已在后端与前端类型中存在，但官网尚未渲染。

## 二、可上公开看板的候选（按性价比排序）

### P0-1：渲染现有需求池与发版自动化聚合计数（零后端改动）

- **形态**：官网看板顶部或「当前在研」下方增一条紧凑统计行——「需求池处理中 N · 近 30 天状态流转 N · 近 30 天发货 N · 已发布版本 N」。
- **数据流**：`fbSummary`（已进公开载荷）→ `devBoard.ts normalizeFbSummary` 已归一化 → `DevBoard.vue` 新增渲染块，中英双语、跟随明暗、手机 390 0 溢出。
- **价值/成本**：把已采集但未利用的真实数据呈现给用户，成本最低、风险为零（纯计数，不触任何禁用词）。
- **门禁**：docs `npm run build` 70 URL 异常 0 / geo 100/100；中英 390/768/1440 六视口 0 溢出；公开禁用词 0。

### P0-2：自动校核待人工复核计数（按类聚合，只出数字）

- **形态**：「自动校核：待人工复核 N 项（待发版候选 N / 跟进提醒 N / 建议公开 N）」，仅 `number` 与固定文案，点击可打开后台口径说明（不列明细）。
- **数据流**：`buildAllReviewHints`（`dev-board-sync.ts:2189`，≤12 条）→ 公开侧只按 `kind` 聚合为 `automationSummary.reviewHintsPending` 等纯计数；**绝不输出** `id / itemId / topic / evidence / suggestion / fields` 与任何 `FR-`/`BB-` 编号。
- **价值/成本**：把后台 6 项自动化能力转化为用户可感知的「自动化透明度」，价值最高且风险低。
- **门禁**：admin 五门禁 + 反向探针（临时把 `evidence` 或 `id` 放进 `automationSummary` 确认禁用词测试恰红）；公开载荷 `reviewHints` 与禁用词 0。

### P1-3：近 30 天自动流转 / 意图对齐次数

- **形态**：「最近自动流转 N 次」，可从详情抽屉解释口径（关联版本匹配、真发布阶段流转、公开意图对齐三类合计）。
- **数据流**：仅从 `items[].auditTrail[].action ∈ {release_stage_transition, release_tag_inferred, intent_sync}` 聚合近 30 天计数 → `automationSummary.autoTransitions30d`；**绝不输出** `changes`、版本号、条目 id、`releaseTag`、`publishedVersion`。
- **价值/成本**：直接体现「全自动模式」真实工作量，后端无需新采集源、KV 不增写。
- **门禁**：计数与 auditTrail 聚合测试 + 反向探针；公开载荷禁用词 0、KV.put=1。

### P1-4：AI 文档草稿待审核计数

- **形态**：「AI 文档草稿待审 N 份」，数字 + 固定中性文案。
- **数据流**：主仓 `.local/doc-drafts/` 的 `change-record-draft.md` / `plan-index-draft.md` 存在性与 `gen-dev-board-intent.py` 的 `items` 数 → 通过受控结构化文件（类似 `intent.json` 的白名单 JSON）或构建期计数注入 → `automationSummary.docDraftsPending`。**草稿正文、计划文件名（含 `T-`）、最近未收口计划名绝不进公开载荷**。
- **价值/成本**：体现 C5 文档自动化闭环；需新增一路只读轻量数据源（404/超时 skipped、不置 stale，沿用 `intent` 辅助源护栏）。
- **门禁**：count 上限钳制、404/异常降级测试、禁用词 0。

### P2-5：自动补发 / 通知健康度（建议仅后台）

- **形态**：后台「自动补发健康度」展示 `scanned / retried / skipped / failed / successRate`；公开若需要仅 `notificationHealth: 'ok' | 'degraded'` 两态枚举。
- **数据流**：`AutoRetryResult`（`notification-auto-retry.ts:43`）→ 后台诊断卡片；`ids / error_msg / recipient` **绝不公开**。
- **取舍**：性价比最低、属内部运维通道，暴露故障率有信息面风险；默认只做后台，公开枚举留到后续拍板。

## 三、绝不公开清单与安全口径升级

**绝不上公开**：`T-`/`SEC-`/`FR-`/`BB-`/`IJPL-` 内部编号；分支名、commit、40 位 hash、路径；`reviewHints` 全字段；`fbStats` 7 个诊断数组；`bb_submissions` 金额/邮箱/收款/交易单号/正文；`items` 的 `issueRef/internalStatus/owner/buildNo/auditTrail/releaseTag/publishedVersion`；`sources/lastSync/lastSources/intent` 原始对象；`ci.jobsByRun/ci.jobs`；`.local/doc-drafts/` 正文与计划文件名；`fb_notifications` 的 `error_msg`/recipient/ids；未审核草稿内容；FR 详情与悬赏重复判定。

**已观察到的缺口与收口**：现有 `isSafePublicText` 的 `FORBIDDEN_PUBLIC_TEXT`（`dev-board-sync.ts:408`）与 `tests/dev-board.test.ts:153 FORBIDDEN_PUBLIC_GREP` **不自动拦 `FR-`/`BB-`/金额/邮箱**；而 `intent.json` 来源的 `topic`/`issueRef` 当前含 `FR-0065 / BB-0010 / FR-0066 / FR-0067`。本计划要求：
1. 两处禁用词表补齐 `FR-\d|BB-\d|IJPL-|@|¥|元|万元|订单号|收款|银行[卡号]`；
2. `reconcileDevBoardIntent` 投影到公开 `topic` 时对这些编号做脱敏或改中性措辞（如「待发版修复批次」），保持后台原文不变；
3. 新增 `automationSummary` 只允许 `number` 与固定枚举，`buildPublicBoard` 逐字段构造并经 `numberOrZero` / 白名单校验。

## 四、`PublicBoard` 契约增量

后端 `dev-board-sync.ts:308 PublicBoard` 与官网 `devBoard.ts:140 DevBoardPayload` / `normalizeDevBoard:611` 同步新增一个纯计数子对象（不 spread）：

```
automationSummary?: {
  reviewHintsPending: number;
  pendingReleaseCount?: number;
  autoTransitions30d?: number;
  docDraftsPending?: number;
  notificationHealth?: 'ok' | 'degraded';   // P2，默认省略
}
```

`fbSummary` 复用既有字段，仅前端补渲染；`reviewHints`、`lastSync`、`sources`、`ci.jobs`、`ci.jobsByRun`、`items` 全量、`fbStats` 诊断数组、`snapshot.intent`、`AutoRetryResult.ids`、`sys_audit_logs.detail` 必须保持后台专用。

## 五、统一门禁与验收清单

| 端 | 门禁 |
|---|---|
| `sql-visualizer-admin` | `npm run typecheck` / `typecheck:tests` / `lint` / `test` / `check:doc` 全绿；新增公开计数与脱敏用例；反向探针（泄漏 evidence/编号或未脱敏 intent topic）恰红、恢复回绿 |
| `mybatis-plus-sql-visualizer-docs` | `npm run build`（70 URL 异常 0 / geo 100/100）；中英 390/768/1440 六视口 `scrollWidth <= innerWidth`；截图目视确认 |
| 线上复验 | 公开载荷 `stale=false`、无 `reviewHints`/`FR-`/`BB-`/`T-`/`SEC-`/金额/邮箱/凭据、`Cache-Control` 正确；后台建议区与计数口径一致；KV 正常轮 `KV.put=1` |

## 六、边界红线

- 不自动对外发布任何内容（回帖、关单、公开建议、发版、上架）；
- 不自动改 `visible`、不自动扣悬赏预算、不自动改 `update/update.json`；
- 看板继续不读仓内 `CHANGELOG.md` / `docs/变更记录.md` / 开发计划，只读公开产物与受控意图清单；
- 所有新增建议与诊断字段只进 `buildAdminBoard`，公开载荷严格白名单隔离；
- 不新增付费 Cloudflare 资源，不突破单轮外部调用预算 ≤10 与 KV 写预算（正常轮 1 次）。

## 七、实施与上线复验读数（待回填）

- 实施 lane / commit：待回填
- 门禁与反向探针：待回填
- 部署 Worker / docs Pages：待回填
- 线上公开载荷与中英视口读数：待回填
