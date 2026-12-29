# T-CommunityAutomationBacklog：社区与需求池自动化候选立项与实施

- **立项日**：2026-12-29 13:34（Asia/Shanghai）
- **触发**：用户「还有 我看github的ci已经跑完了 官网也更新了 但是最终的效果怎么不一样」→ 查明采集时间差后，问「还有 我看下还有哪些功能或者内容可以做成自动化的」，并要求「处理中 FR 长期无进展提醒 展开说下，然后其他还能自动化的 先立项」；13:49 确认候选 0 属管理后台提醒可立项；13:51 用户「先把几个仓库全部推送下 然后派多个子智能体并行实施开发计划所有内容」。
- **状态**：**✅ 6 项已并行实施并上线复验**（候选 0 + C1~C5），本轮新提交待用户明确指令后 push。

## 一、现状取证

| 项 | 证据 |
|---|---|
| 已有 cron 自动化 | `src/index.ts` 已挂：下载量快照、看板 5 分钟同步（8 路源）、日志六表 180 天清理、日聚合、额度快照、推送缓冲冲刷、日报 digest、悬赏清理 |
| 需求池分布 | `fb_posts(is_deleted=0)`：status=1 待审核 9、status=2 处理中 2（FR-0064 / FR-0045）、status=5 已完成 22（其中 3 条缺 `release_version`：FR-0011/0014/0024）、status=6 未采纳 1 |
| 悬赏 | `bb_submissions` 7 条，5 条已发放 + 1 条无奖励 + 1 条其它；已建批次 `PAY-20261229-7D255BFD` 与 2 张脱敏凭证 |
| 推送重试 | `2f2abb7` 已做 502/503/504/520~526 瞬时 HTTP 重试（≤2 次 / ≤7s）；持久化失败的 `fb_notifications` 仍需人工点 retry |
| 看板自动链路 | `bad5662` / `8bd3cc6` 已落地 L1 真发布流转 + L2 后台建议 + 公开意图清单受控对齐；`visible` 首次公开仍人工 |

## 二、候选 0：处理中 FR 长期无进展提醒（展开说明）

**解决什么**：status=2「处理中」的 FR 单挂久了没动静，没人被提醒，容易变成「僵尸在研」（FR-0045 创建于 2026-10-29，FR-0064 待上游 JetBrains 发版）。

**数据流**：
```
fb_posts(status=2, is_deleted=0)
  + fb_status_logs / fb_comments（最近一次官方动作时间）
        │
        ▼  每日 cron（或并入 5 分钟看板同步的后台建议计算）
  计算 stale_days = now - max(updated_at, last_status_log, last_official_comment)
        │
        ├─ stale_days < 14  → 不产生建议
        └─ stale_days >= 14 → 后台 reviewHints 增一条「待跟进」建议
                                  │
                                  ▼ 管理员一键采纳（不自动改帖）
                        仅可写内部 issueRef / 不自动回帖 / 不自动改状态
```

**契约（建议态，绝不自动对外动作）**：
- 阈值：默认 14 天，可配 `maintenance.fr_stale_days`；只针对 `status=2` 且 `is_deleted=0`。
- 判定：取 `fb_posts.updated_at`、`fb_status_logs.created_at`、`fb_comments(is_official=1).created_at` 三者最大值，避免把「用户补充评论」误算成官方已跟进。
- 输出：`kind: 'fr_stale_followup'`，`id: '${postNo}:stale_followup'`，`fields: {}`（**不可自动采纳字段，仅提示**），`evidence: 'FR-xxxx 处理中已 N 天无官方状态/回复'`，`suggestion: '人工确认后补进展或催办'`。
- 去重：同一 FR 14 天内只出一次；官方一有状态日志或回复即自动消失。
- 上限：与现有 `MAX_REVIEW_HINTS ≤12` 一致，只进 `buildAdminBoard` 返回，公开载荷绝不含 `reviewHints` / FR 编号。

**红线**：不自动回帖、不自动改状态、不自动关单、不进公开载荷。

**实施级契约（已拍板，待开工）**：
- 计算位置：`buildAdminBoard` 内调用新增 `buildFrStaleHints(items, fbStats, nowIso, staleDays = 14)`；`buildPublicBoard` 白名单重建挡在公开载荷外，与现有 `reviewHints` 同口径。
- 阈值：`maintenance.fr_stale_days` 默认 14 天（可配）；只算 `status=2 AND is_deleted=0`，取 `fb_posts.updated_at`、`fb_status_logs.created_at`、`fb_comments(is_official=1).created_at` 三者最大值；用户评论不计入官方动作。
- 输出：`ReviewHint` 增 `kind: 'fr_stale_followup'`、`id: '${postNo}:stale_followup'`、`fields: {}`（不可自动采纳，走 `adoptReviewHint` 时按空字段拒绝或仅提示）、`evidence: 'FR-xxxx 处理中已 N 天无官方状态/回复'`、`suggestion: '人工确认后补进展或催办'`；与现有建议合计 ≤12，按 `stale_days DESC` 截断。
- 去重/消失：同一 FR 14 天内只出一次；`status≠2` 或出现新官方状态日志/官方评论即自动消失。

**门禁与验收清单**：
- admin 五门禁（`npm test` / `typecheck` / `typecheck:tests` / `lint` / `check:doc`）+ 反向验证（移除 `buildFrStaleHints` 调用确认新用例恰红，恢复全绿）。
- 测试夹具：status=2 第 13/14/15 天、status=5 超 30 天、用户评论不算官方动作、官方评论刷新、隐藏帖排除、≤12 上限、公开载荷无 `reviewHints` / `FR-xxxx` 泄漏。
- 线上验收：后台建议区能实显 FR-0045（10 月创建）等超期单，无建议时隐藏；公开 `GET /api/v1/public/dev-board` 不含建议字段；`POST /api/v1/admin/dev-board/sync` 后 `stale=false`；ego 截图复验后台 1440/390 0 溢出。

## 三、其余 5 项候选（立项口径）

| 编号 | 候选 | 触发 / 契约 | 红线 | 成本 / 收益 |
|---|---|---|---|---|
| C1 | **已完成 FR 发布版本号回填建议** | 真发布后，从 release notes / `fb_status_logs` / 官方评论匹配 `FR-\d+`，对 `status=5` 且 `release_version` 为空的单推 `kind: 'release_version_hint'`（`fields: { releaseVersion }`），管理员一键采纳并写审计 | 不自动填版本号、不自动回帖/关单；无证据不推（当前 3 条历史单仍留空） | 低 / 高，零新源 |
| C2 | **悬赏新单预筛建议** | 新 BB 提交时用既有 `content_hash` 查重复，并校验复现步骤/环境信息完整度；推 `kind: 'bounty_prescreen'`（疑似重复 / 建议补复现），仅后台可见 | 不自动判重复、不自动拒收、不自动扣预算 | 低 / 高，省初审 |
| C3 | **推送失败记录限时自动补发** | 每日 cron 扫 `fb_notifications(status=0, created_at 近 2h)`，仅当错误属于瞬时类（502/503/504/520~526/超时）时调既有 retry 一次，写审计 | 业务错误（999/400/429）不重试；最多 1 次；同一 id 不重复补发 | 低 / 中，减少人工点 retry |
| C4 | **悬赏转公开帖自动关联 + 徽标** | 管理员执行「转为需求池 Bug 帖」时自动写 `bb_submissions.post_no`、在公开帖列表/详情带「Bug 悬赏」徽标，并让悬赏查询弹窗与需求池详情互跳 | 不自动转帖（仍人工审核敏感/隐私）；不公开金额/邮箱/单号 | 中 / 中，兑现一期计划「第二期」互跳 |
| C5 | **文档草稿自动生成** | 发行批从 `CHANGELOG.md [Unreleased]` 生成 `docs/变更记录.md` 表格草稿与 `docs/索引/开发计划.md` 登记条目，人工审阅后提交 | 不自动写 `update.json`、不自动发版、不自动 push；生成物只作草稿 | 中 / 中，需定模板口径 |

## 四、统一门禁（每项实施时必过）

- admin：`npm test`（含新用例 + 反向恰红验证）、`npm run typecheck`、`npm run typecheck:tests`、`npm run lint`、`npm run check:doc`；
- docs（涉及 C4/C5）：`npm run build`（sitemap / geo 全绿）、中英 390/768/1440 0 溢出、puppeteer 交互断言；
- 反向验证：临时移除新逻辑确认新增用例恰红，恢复全绿；
- 部署后手动 `POST /api/v1/admin/dev-board/sync` 复验 `stale=false`、公开载荷无 `reviewHints` / `FR-xxxx` / 内部字段泄漏。

## 五、验收清单（每项拍板实施后逐条勾）

1. 触发条件与去重在真实数据上可复算，误报为 0；
2. 后台建议区无建议时隐藏、有建议时一键采纳、刷新后状态正确；
3. 公开接口白名单不含建议、邮箱、金额、单号、内部备注；
4. `visible` 首次公开、FR 关单、`update/update.json`、Marketplace 上架仍人工；
5. 门禁全绿 + 反向恰红 + 线上 ego 截图复验；
6. 计划文档回填实测读数并本地提交，push 待用户明确指令。

## 六、边界红线（全项适用）

- 不自动对外发布任何内容（回帖、关单、公开建议、发版、上架）；
- 不自动改 `visible`、不自动扣悬赏预算、不自动改 `update/update.json`；
- 看板继续不读仓内 `CHANGELOG.md` / `docs/变更记录.md` / 开发计划，只读公开产物与意图清单；
- 所有新增建议只进 `buildAdminBoard`，公开载荷严格白名单隔离。

## 七、实施与上线复验读数（13:51–14:23）

三路并行（每仓一条 lane，写集互斥）：

| 仓 | commit | 内容 | 门禁 |
|---|---|---|---|
| admin | `94aad689` / `e4070282` / `6672cb25` / `9f85123` / `677b016a` / `727a7a4b` / `bf03bad` | 候选 0（`buildFrStaleHints` + `inProgressActivity` + `maintenance.fr_stale_days`）、C1（`buildReleaseVersionHints` + `adoptReleaseVersionHint`）、C2（`buildBountyPrescreenHints`）、C3（`notification-auto-retry` 每日限时补发）、C4（`promote` 原子回写 `post_no` + 公开白名单 `hasBounty`/`bountyNo`）、误报修复 | 116 文件 / 1277 例五门禁全绿，逐项反向恰红恢复 |
| docs | `3b13bf6` | C4 前端 `BountyBadge.vue`、需求池列表/详情徽标、悬赏查询弹窗关联 FR 改右侧抽屉、`?no=BB-\d{1,4}` 深链 | `npm run build` 全绿（70 URL 异常 0 / geo 100/100）、`check-rich-text` 18/18、ego 本地与线上 1440/390 0 溢出 |
| 主仓 | `03f0d499` | C5 `dev-support/gen-doc-drafts.py`（只读幂等、`--self-test` 6 组、7 类敏感串拦截、草稿仅 `.local/doc-drafts/`） | 自测 6 组全绿、既有 check 脚本全绿 |

**线上复验与误报修复**：
- Worker `5cc6552c` → 部署后发现 `pending_release` 给 4 条「规划中」方向误报（master CI 成功即推「待发版」）；收紧为仅 `开发中 / 内测 Beta` 才推，补「规划中不误报」断言与反向恰红，提交 `bf03bad` 并重部署 Worker `eb9ec9d3`；docs Pages `480d9643`。
- 最终线上 `POST /api/v1/admin/dev-board/sync`：`stale=false`、`calls=8`、`sources.intent=ok`；后台 `reviewHints` 仅 1 条真实提醒 `FR-0045 处理中已 60 天无官方状态/回复`（FR-0064 因 12/29 刚补官方回复不误报）；公开载荷 `reviewHints` 不存在，`stale=false`。
- 公开需求池 6 条悬赏关联帖均带 `hasBounty=true` 与 `bountyNo`（BB-0004~0009），无金额/邮箱/单号字段；线上 ego 复验 6 枚「Bug 悬赏BB-xxxx」徽标、href `/about/bounty?no=BB-xxxx`、1440/390 0 溢出，截图已发用户。
- 本轮新提交均本地提交，**未 push**（待用户明确指令）。
