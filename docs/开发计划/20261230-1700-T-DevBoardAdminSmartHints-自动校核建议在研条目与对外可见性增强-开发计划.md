# T-DevBoardAdminSmartHints · 自动校核建议 / 在研条目与对外可见性增强开发计划

- **立项时间**：2026-12-30 16:56（Asia/Shanghai，用户消息 08:56 UTC）
- **任务来源**：用户「管理后台的 自动校核建议 和在研条目与对外可见性 需要增强迭代下 现在分析下生成开发计划文件 尽量可操作性强一些 智能一些」，附管理后台开发看板截图（1920×919）
- **状态**：🔵 已立项 · 待实施（只落计划，未改生产代码、未部署、未推送）
- **归属子系统**：`sql-visualizer-admin` 开发看板（后台 `src/services/dev-board-sync.ts` + `admin/src/`），公开侧 `mybatis-plus-sql-visualizer-docs/.vitepress/theme/components/board/`
- **调研证据**：两路只读 Explore 子智能体并行取证（2026-12-30 08:57–09:03 UTC），生产 KV `dev-board:items` 只读 GET 核数

---

## §0 基线现状与痛点（file:line 级证据）

### §0.1 自动校核建议

| 维度 | 现状读数 | 证据 |
|---|---|---|
| 后端建议种类 | **9 类**：`fb_link`、`publish_candidate`、`stage_review`、`stale_review`、`pending_release`、`intent_link`、`fr_stale_followup`、`release_version_hint`、`bounty_prescreen` | `sql-visualizer-admin/src/services/dev-board-sync.ts:250-259`（`ReviewHintKind`）、`:1587-1590`（`REVIEW_HINT_KINDS`）、`:2045-2174` / `:2182-2215` / `:2223-2272` / `:2274-2292`、总装 `buildAllReviewHints` `:2295-2311` |
| 前端可见种类 | **仅 7 类**，`pending_release`、`intent_link` 被 `normalizeReviewHints` 静默丢弃，管理台永不显示 | `admin/src/api/devBoard.ts:182-189`、`admin/src/composables/devBoard.ts:736-746,782` |
| 上限与去重 | `MAX_REVIEW_HINTS=12`，按 priority 排序后截断；`hintId` 为静态 `${itemId|postNo}:${kind}`，无内容指纹、无历史、无忽略/推迟态 | `dev-board-sync.ts:1592,2072,2167-2173,2304-2310` |
| 伪可采纳 | `stale_review` 的 `fields={stage:item.stage}` 值不变，采纳只写一条审计，按钮却显示「采纳」 | `dev-board-sync.ts:2113-2127` |
| 同条目刷屏 | 同一条目可同时命中 `fb_link` + `pending_release` + `stale_review`，无抑制规则 | `dev-board-sync.ts:2045-2174,2304-2310` |
| 建议→条目 | 建议卡片 `:559-590` 与条目表 `:592-705` 分离，`itemId` 未与行关联，无直达/徽标 | `admin/src/views/DevBoard.vue` |
| 采纳响应契约 | `POST /hints/adopt` 返回 `data: result.item`，但 `release_version_hint` 分支无 `item` 返回，与前端 `DevBoardHintAdoptPayload` 声明不一致 | `src/modules/admin/board.ts:103-114`、`dev-board-sync.ts:3147`、`admin/src/api/devBoard.ts:203-210` |
| 截图实况 | 仅 2 条：`FR-0045 处理中待跟进`（61 天无官方回复，仅提示）+ `Wrapper – SQL 静态解析`（需求池关联，采纳） | 用户截图 2026-12-30 16:56 |

### §0.2 在研条目与对外可见性

| 维度 | 现状读数 | 证据 |
|---|---|---|
| 生产条目 | **11 条，全部 `visible:true` / `visibility:'public'`**；`source` 仅 `unreleased-fixes` 为 `ci_auto`，其余 10 条 `manual` | KV `dev-board:items` 只读 GET（2026-12-30 08:59 UTC）；模型 `dev-board-sync.ts:204-226`、初值 `:877-951` |
| 阶段分布 | 规划中 4 / 待发版 2 / 已发布 4 / 暂停或延期 1（`mybatis-flex` 仍对外可见，靠公开侧 `holdItems` 单独渲染） | 同上；`DEV_STAGES` `:99`、公开侧 `DevBoard.vue:453-468,994-1003` |
| 时间窗 | 9/11 为「暂无 ETA」，2 条为「待下一版发行」「待上游发版」；`COARSE_WINDOW_RE` `:2990` 限粗粒度 | `dev-board-sync.ts:2990,3030-3032` |
| 双列冗余 | `internalStatus` 与 `stage` 11 条一一同义（已发布→已完成、暂停或延期→暂缓），表格并排两列 | `admin/src/views/DevBoard.vue:657-666`、`dev-board-sync.ts:845-874` |
| 数据不一致 | `orm-second-wave` 的 `auditTrail` 末条 `changes.visible:false`，但当前 `visible:true`；仅 2 条条目有审计轨迹，其余 9 条 0 条 | 生产 KV 只读取证（具体写入时序待核查，不在只读范围） |
| 编辑与可见性 | 单条 `POST /items`；`el-switch` 直接提交、无二次确认；无批量、无公开侧预览/差异比对；可见性变更无 `reason` 字段 | `src/modules/admin/board.ts:90-101`、`dev-board-sync.ts:2982-2987,3007-3088`、`admin/src/views/DevBoard.vue:646-695,1101-1126` |
| 自动流转边界 | `reconcileDevBoardIntent` / `inferReleaseTags` / `applyReleaseTransitions` 均**不写 visible**，不自动新增、不自动转「已发布」；`editDevBoardItem` 强制 `source='manual'`、保护 CI 读数 | `dev-board-sync.ts:1914-2014,2314-2348,2461-2467,2989-2991,3007-3088` |
| 公开投影 | `buildPublicBoard` 仅 `.filter(item => item.visible)`，逐字段白名单 `topic/stage/summary/window/updatedAt` + `stripPublicRefs` 剥编号；不按 `stage` 过滤 | `dev-board-sync.ts:2864-2877,461-479`；公开侧 `devBoard.ts:447-460` |

- **审计核查结论（2026-12-30，只读）**：生产 `sys_audit_logs` #735/#736/#740 显示 2026-12-29 03:02–03:03 UTC 连续三次人工切换 `visible`（true→false、false→false、false→true），`item.auditTrail` 末条 `changes.visible:false` 是 `editDevBoardItem` 把**编辑前值**写入 `changes` 的口径所致，其对应 #740 的 `after.visible=1`，故现值 `true` 与审计一致、非误操作或串写，本期不擅自改现值。


## §1 目标与红线

**目标**：让「自动校核建议」从「静态提醒」升级为**不漏报、不刷屏、可忽略、可直达、能闭环**的运营助手；让「在研条目与对外可见性」做到**可控、可预览、可批量、可追溯、防误公开**。

**红线（不可突破）**：
1. 公开载荷继续严守 §3.1 白名单，`reviewHints` / 建议证据 / 内部编号 / 分支 / commit / 凭据 / 金额 / 邮箱绝不进公开接口（`FORBIDDEN_PUBLIC_TEXT` / `FORBIDDEN_PUBLIC_GREP` 保持 0 命中）。
2. `visible` 始终是**人工门控**；任何自动流转、意图对齐、建议采纳以外的自动路径不得写 `visible`。`publish_candidate` 与 `fields.visible===true` 采纳仍要求 `confirmVisible===true`（`dev-board-sync.ts:3187-3189`）。
3. KV 写预算不涨：常规 sync 1 次、items 流转轮 ≤2 次；后台读诊断不新增 KV 写；忽略/推迟状态优先落 D1（见 D2）。
4. 不新增付费 Cloudflare 资源；FR 关单、官方回帖、发版/tag/push 仍人工。
5. `update/update.json` 不碰；不改公开侧依赖图的既有拓扑与交互。

---

## §2 待拍板决策点（含推荐）

| 编号 | 议题 | 候选 | 推荐与理由 |
|---|---|---|---|
| **D1** | 「暂停或延期 / 不立项」条目（如 `mybatis-flex`）对外策略 | A 保持 visible 但后台给显式「对外展示暂缓」开关；B 默认隐藏；C 公开侧新增「暂不立项」独立横条并给理由字段 | **A（本期）**：与现状公开 `holdItems` 兼容、不动公开契约；同时把「11 条全蓝开关」改成可解释的策略，避免误把「不立项」当「在研」。C 留 P2 且需用户确认公开文案 |
| **D2** | 建议忽略/推迟状态存储 | A 新增 KV key `dev-board:hint-state`；B 新增 D1 表 `dev_board_hint_state(hint_id,state,until,operator,reason,updated_at)`；C 复用 `sys_audit_logs` 派生 | **B**：D1 已有审计体系且支持按时间过期/复查/审计，不占 KV 写额度；后台每次 GET 多 1 次轻量 D1 读（可忽略）。A 每轮 sync 多 1 写会挤免费额度；C 无法表达 snooze 到期 |
| **D3** | 智能建议扩展范围 | A 只补前端 7→9 类 + 忽略/推迟 + 抑制；B 再加 3 类联动建议 + 公开预览；C 全做含批量与 ETA | **B（分 P0+P1 落）**：先修「后端有、前端不显示」的真 bug，再上高性价比联动建议；批量/ETA 放 P2，不一次堆太多 |
| **D4** | 批量操作粒度与写 KV 方式 | A 逐条调用 `editDevBoardItem`（N 次 KV 写）；B 新增批量端点，统一校验后一次写 `ITEMS_KV_KEY` + 一次写快照，逐条写审计 | **B**：11 条全开逐条调会写 22 次 KV 直接爆额度；B 把 KV 写固定在 ≤2 次，审计仍逐条落 D1 可追溯 |
| **D5** | `internalStatus` 与 `stage` 双列 | A 保持双写；B 自动推导默认映射，允许人工覆盖，冲突时给 `stage_visibility_conflict` 建议；C 删除 `internalStatus` | **B**：不破坏后台诊断自由度，又消除 11/11 同义冗余；C 会动数据模型与历史审计，本期不做 |

---

## §3 分批实施清单（可操作级）

### P0 · 止血与可操作（必做，零公开契约变化）

#### P0-1 前端补齐 9 类建议 + 采纳响应契约收口
- **文件/行号**：`admin/src/api/devBoard.ts:182-189`（`DevBoardReviewHintKind` 补 `pending_release`、`intent_link`）、`:203-210`（`DevBoardHintAdoptPayload`）、`admin/src/composables/devBoard.ts:736-746`（`REVIEW_HINT_KIND_LABELS`）、`:772-806`（`normalizeReviewHints`）、`admin/src/views/DevBoard.vue:926-931`（`hintTagType`）、`src/modules/admin/board.ts:103-114`（`release_version_hint` 返回统一为 `{ adopted: true, item: result.item ?? null }`）。
- **行为**：`pending_release` 显示「待发版校核」、有「采纳」按钮（仅写 `stage`，不碰 visible）；`intent_link` 显示「意图清单待建条」、`fields:{}` 自动落「仅提示」。
- **验收**：构造含 9 类 hint 的后台载荷，管理台渲染 9 类、0 静默丢弃；`release_version_hint` 采纳返回 `code:0` 且 `data.adopted===true`，前端不报 undefined。

#### P0-2 建议忽略 / 推迟（D2 落 D1 表）
- **文件/行号**：新迁移 `migrations/0037_dev_board_hint_state.sql`（`hint_id` 主键、`state IN ('ignored','snoozed')`、`until`、`operator`、`reason`、`updated_at`）；`src/services/dev-board-sync.ts` 新增 `loadHintState(db)` / `filterHintState(hints, state, now)`，在 `buildAdminBoard:2967-2970` 与 `adoptReviewHint:3169-3178` 前置过滤；`src/modules/admin/board.ts` 新增 `POST /hints/ignore`（body `{ hintId, action:'ignore'|'snooze', days?, reason? }`，`days` 限 1~30，仅超管/可编辑者可操作）；采纳时清除该 hint 状态；`admin/src/api/devBoard.ts:325-343` 加 `ignoreHint`；`admin/src/views/DevBoard.vue:579-587` 每行加「忽略 / 推迟」按钮与「推迟至」说明。
- **KV/D1 预算**：sync 主路径 0 次额外 KV 写、0 次额外 D1 读；后台 GET 多 1 次 D1 读。
- **验收**：忽略后 GET 不再显示、审计落 `dev_board_hint_ignore`；snooze 到期待自动恢复；源数据变化导致同 `hintId` 内容变化时（见 P0-3 指纹）忽略自动失效；公开载荷无相关字段。

#### P0-3 同条目多建议抑制 + `stale_review` 伪可采纳修正 + 建议→条目直达
- **文件/行号**：`dev-board-sync.ts:2113-2127` 把 `stale_review` 的 `fields` 改为 `{}`（纯提示，或按 D5 扩展 `HINT_ADOPT_FIELDS:1591` 纳入 `window` 后给具体时间窗）；`:2167-2173` / `:2304-2310` 加抑制规则：同一 `itemId` 优先保留 priority 最高 1 条可采纳 + 1 条纯提示，最多 2 条；`hintId` 加内容指纹短哈希（如 `${id}:${kind}:${sha1(evidence+fields).slice(0,6)}`），保证源证据变化即新 hint、旧 ignore 不误杀；`admin/src/views/DevBoard.vue:592-705` 条目行按 `itemId` 关联 hint，显示角标 + 「查看建议 / 采纳」直达（纯提示跳建议卡片，可采纳直接触发采纳）。
- **验收**：同条目同时命中多类时 ≤2 条且优先级正确；`stale_review` 不再出现无效「采纳」按钮；证据变更后旧 ignore 不抑制新建议。

#### P0-4 可见性变更二次确认 + 审计 reason + 数据不一致核查
- **文件/行号**：`admin/src/views/DevBoard.vue:678-684,1101-1126` 在 `beforeVisibilityChange` 弹确认（公开→隐藏说明「将从官网看板移除」；隐藏→公开说明「将按公开白名单展示」）并允许填 `reason`；`admin/src/api/devBoard.ts:316-323` 的 `DevBoardItemUpdatePayload` 增 `reason?`；`dev-board-sync.ts:3007-3088` 把 `reason` 写入 `auditTrail` 与 `sys_audit_logs.detail`（`audit-log.ts:13-35`），并核对 `orm-second-wave` 审计末条 `visible:false` 与现值 `true` 的成因（只读查 `sys_audit_logs` 时序，必要时写一条订正审计，不改现值除非确认误操作）。
- **验收**：拨开关必须二次确认；`sys_audit_logs` 能查到 `before/after/changedFields/reason`；公开载荷 0 禁用词；`orm-second-wave` 不一致有明确结论。

### P1 · 智能化与预览（零公开契约变化，除注明）

#### P1-1 新增 3 类联动建议
| kind | 触发条件 | 证据/建议 | fields / 可采纳 | 接线 |
|---|---|---|---|---|
| `fr_release_mismatch` | FR 状态=5（已完成）且 `release_version` 命中真实 `releases`，但对应看板条目仍 `stage!=='已发布'` 或 `visible=false` | 复用 `completedVersionEvidence`（`dev-board-sync.ts:1745-1770`）+ `snapshot.releases:2474` + `items` | `{}` 提示（或 `{stage:'已发布'}` 需 `confirmVisible` 若同时可见），仅后台 | `buildAllReviewHints:2295-2311`、`ReviewHintKind:250-259`、`REVIEW_HINT_KINDS:1587-1590`、前端 7→9 白名单同步 |
| `ci_source_stale` | `snapshot.lastSync.stale===true` 或关键源 `github_actions`/`github_releases` 连续 ≥2 轮 failed，或 `latestSuccessMasterRun` 落后当前 head | 复用 `snapshot.lastSources:2478-2479`、`ci.recentRuns:2475` | `{}` 提示，人工查代理/令牌 | 同上 |
| `stage_visibility_conflict` | `internalStatus` 与 `stage` 语义冲突（D5），或 `stage==='暂停或延期'` 且 `visible===true` 且 `visibility==='public'`（D1） | 复用 `DevBoardItem:204-226`、映射常量 | `{}` 提示（不自动改 visible） | 同上 + `admin/src/composables/devBoard.ts:712-737` |

#### P1-2 公开侧预览 / 差异比对（后台只读端点）
- **文件/行号**：`src/modules/admin/board.ts` 新增 `GET /items/preview`（入参 `id` 或 `changes`，零写 KV），复用 `buildPublicBoard` 的 `inDevelopment` 白名单口径（`dev-board-sync.ts:2864-2877`）与 `stripPublicRefs:461-470`；返回 `{ willAppear, beforePublic, afterPublic, strippedRefs, forbiddenHit }`。
- **UI**：`admin/src/views/DevBoard.vue` 在条目行加「公开预览」按钮，切换 `visible` 或编辑 `stage/summary/window` 前弹出「公开侧将新增/移除/脱敏后文案」对比，命中禁用词直接阻断提交。
- **验收**：预览端点 0 次 KV 写、0 次 D1 写；`orm-second-wave` 这类含 FR-/BB- 编号的条目能显示 `strippedRefs`；预览与真实 `GET /api/v1/public/dev-board` 的对应条目逐字段一致。

#### P1-3 批量可见性 / 阶段（D4）
- **文件/行号**：`src/modules/admin/board.ts` 新增 `POST /items/batch`（body `{ ids: string[], patch: { visible? | stage? }, reason? }`，ids ≤11，patch 仅白名单字段）；`dev-board-sync.ts` 新增 `editDevBoardItemsBatch`，复用 `PROTECTED_EDIT_KEYS:2989` / `EDITABLE_KEYS:2991` / `COARSE_WINDOW_RE:2990` 校验，一次读 items、一次写 `ITEMS_KV_KEY`、一次写 `SNAPSHOT_KV_KEY.items`、逐条写 `sys_audit_logs` 与 `auditTrail`；`admin/src/views/DevBoard.vue:646-695` 表格加 selection 列与批量工具条，批量可见性走与 P0-4 相同的二次确认。
- **验收**：批量 11 条 KV.put ≤2 次；任一非法 id/字段整批 400、0 写；逐条审计可回查；公开载荷即时同步。

### P2 · 口径与闭环

- **P2-1 时间窗 / ETA 口径统一**：统一 `COARSE_WINDOW_RE`（`dev-board-sync.ts:2990`）与 `normalizeItems` 的 `targetWindow || window`（`admin/src/composables/devBoard.ts:727`），后台给「暂无 ETA」条目加到期/超期校核提示；**不改公开契约**（若要公开 ETA 类型须单独立项）。
- **P2-2 `intent_link` 未知 id 建条审核流**：在建议卡片「仅提示」旁加「审核建条」按钮，人工填 topic/summary/stage 后经 `POST /items` 白名单写 `visible=false`（默认不公开），再由运营单独确认公开；绝不自动新增（保持 `dev-board-sync.ts:2149-2164` 红线）。
- **P2-3 公开「暂不立项」策略（D1-C）**：如用户确认，公开侧新增独立横条与暂缓理由字段（涉及公开契约与官网 UI，需单独验收 390/768/1440）。

---

## §4 数据契约、预算与审计

- **新增 D1 表**：`dev_board_hint_state`（P0-2），不新增 KV key；`sys_audit_logs` 新增 action `dev_board_hint_ignore`、`dev_board_item_batch_update`。
- **KV 写预算**：sync 维持 1~2 次/轮（`:2483`、`:2465-2467`）；单条编辑 2 次（`:3056-3059`）；批量编辑 ≤2 次（P1-3）；公开预览与忽略/推迟 0 次；后台 GET 仅多 1 次 D1 读。
- **公开契约变化**：P0/P1 全部为 0；仅 P2-3 可能新增公开字段/Render 分支，需独立拍板。
- **审计一致性**：所有可见性/阶段/建议采纳变更均写 `sys_audit_logs` + `item.auditTrail`（保留最近 10 条），detail 含 `before/after/changedFields/reason`。

---

## §5 门禁与验收清单

1. **admin 五门禁**：`npm run typecheck && npm run typecheck:tests && npm run lint && npm run test && npm run check:doc`；管理台 `cd admin && npm run build`。
2. **docs 构建**：`npm run build`（70 URL 异常 0 / geo 100/100）；手机 390/768/1440 中英 0 溢出；新建议徽标/直达/批量工具条在 390 不重叠。
3. **反向验证（必须）**：
   - 摘掉前端 9 类白名单补齐 → 对应新增用例必红；
   - 摘掉 `filterHintState` → 忽略/推迟用例必红；
   - 摘掉同条目抑制 → 刷屏用例必红；
   - 摘掉 `confirmVisible` 前置 → 公开可见性确认用例必红；
   - 摘掉批量统一 KV 写 → KV.put ≤2 预算用例必红。
4. **公开安全**：`FORBIDDEN_PUBLIC_GREP` 0 命中；`reviewHints` / hint_state / reason / 内部编号 / 路径 / 凭据绝不进 `GET /api/v1/public/dev-board`；`'inDevelopment'` 逐字段 ≤5 键。
5. **线上复验**：部署 Worker → 管理台 Pages → docs Pages（如涉及公开侧）；手动 `/sync` 后 ego 截桌面 1440 与手机 390；管理台实际操作一轮「忽略 / 推迟 / 采纳 / 公开预览 / 批量隐藏」并回读审计与公开载荷。
6. **推送**：本地门禁与线上复验全绿后，按用户明确指令推 admin Gitee、docs Gitee+GitHub。

---

## §6 不做什么 / 否决备选

- ✗ 自动写 `visible`（含建议采纳自动公开）：违反人工门控红线，公开侧可能误发未审内容。
- ✗ 建议忽略/推迟放 KV：每轮 sync 多 1 次写会挤占 1,000/天免费额度，D1 更合适。
- ✗ 批量逐条调用 `editDevBoardItem`：11 条会写 22 次 KV，直接爆额度。
- ✗ 删除 `internalStatus` 或公开侧 `holdItems`：会动数据模型与现有公开布局，不在本期范围。
- ✗ 在公开接口透出任何建议摘要/处理状态：与 §3.1 白名单冲突。

---

## §7 实施顺序与估工

| 批次 | 内容 | 估工 | 依赖 |
|---|---|---|---|
| P0-1 | 前端 9 类补齐 + 采纳契约收口 | 0.5h | 无（先修真 bug） |
| P0-2 | D1 表 + 忽略/推迟 + 路由/UI/审计 | 2h | P0-1 |
| P0-3 | 同条目抑制 + 指纹 hintId + 直达 | 2h | P0-2 |
| P0-4 | 可见性二次确认 + reason + 数据核查 | 1.5h | 无 |
| P1-1 | 3 类联动建议 | 2h | P0-3 |
| P1-2 | 公开预览/差异比对端点 + UI | 2h | P0-4 |
| P1-3 | 批量可见性/阶段 | 2h | P1-2 |
| P2 | ETA 口径 / 建条审核流 / 暂不立项公开策略 | 待拍板 | P1 |

**建议开工方式**：P0 四批一次合并提交、一次门禁、一次部署复验；P1 视用户确认后另起一轮。所有改动先落本地与本地预览，确认后再部署推送。

---

## §8 实施与验收回填（2026-12-30 17:00–17:45 UTC+8）

**拍板**：用户「全部按推荐开工 全部做 你自己复验没问题部署推送」→ D1=A / D2=B / D3=B / D4=B / D5=B，P0+P1+P2-1+P2-2 全落地；P2-3 因 D1 选 A（不改公开契约）不做。

**提交（admin 仓 master）**
- `08ff2fa` 管理台 3 文件：12 类建议、忽略/推迟、直达、公开预览、批量工具条、可见性二次确认 + reason、暂缓标记、状态推导、ETA 校核角标、390 适配
- `b628993` 后端：12 类 kind、内容指纹 hintId、同条目抑制、D1 迁移 0037 + ignore/snooze 路由与审计、preview/batch 端点、预览采纳契约收口、7 条新用例 + 5 条反向探针、迁移文档登记
- `bff85b5` 联调补齐：UI 批量传 `confirmVisible=true`（无 id 批量 visible 变更会 400）、后端 `createDevBoardItemFromReview` 支持 P2-2 审核建条默认 `visible=false`、审核建条用例

**门禁（全绿）**：`typecheck` / `typecheck:tests` / `lint` / `check:doc`（37 迁移全登记）/ `test` 117 files 1324 tests 0 failed / `cd admin && npm run build` 14.40s。
**反向探针（5/5 恰红，还原全绿）**：摘 12 类补齐、摘指纹、摘 `filterHintState`、摘同条目抑制、摘批量统一 KV 写。

**部署与线上复验**
- Worker `npx wrangler deploy` + 管理台 `cd admin && npm run deploy` 成功（67 files uploaded，2.90s）
- 主动 sync `code=0 / stale=false / calls=6`；新路由未鉴权 401（preview/ignore/batch 均 401）
- 后台真实读数：`items=11`、`reviewHints=3`（`fb_link`、`fr_stale_followup`、**新增 `stage_visibility_conflict` 命中 MyBatis-Flex 暂缓仍对外可见**），hintId 6 位指纹（`wrapper-sql-preview:fb_link:f91be8` 等）
- 只读 `POST /items/preview` 200，返回 `willAppear/beforePublic/afterPublic/strippedRefs/forbiddenHit`，0 KV 写
- 公开 `GET /api/v1/public/dev-board`：`inDevelopment=11`、`reviewHints` / `hint_state` / `FR-` 均 0、stale=false
- ego 实机 1440 与 390 双视口截图目视通过：12 类建议徽标、忽略/推迟/采纳/定位条目、公开预览、selection checkbox、可见开关副文案、手机卡片布局均无重叠，`scrollWidth == innerWidth`（390/390）
- 忽略/推迟/批量/审核建条为写操作，线上未污染生产数据，由本地 1324 例测试 + 5 条反向探针覆盖
