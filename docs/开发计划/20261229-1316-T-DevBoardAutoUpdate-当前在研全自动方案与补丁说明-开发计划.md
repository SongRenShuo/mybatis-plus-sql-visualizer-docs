# T-DevBoardAutoUpdate：当前在研尽量全自动（方案 A + C）

- **立项日**：2026-12-29 13:16（Asia/Shanghai）
- **触发**：用户「可以 还有我希望 当前在研 这块尽量全自动 你分析可行方案」→ 对比 A/B/C 三方案后拍板「A和C都做」。
- **硬边界**：
  - 主仓 `mybatis-plus-sql-visualizer` 原按既定规矩只给补丁说明，2026-12-29 13:21（UTC+8）用户明确授权「这次你可以一起调整」，故本轮同步落地主仓侧生成器（仍严守不碰 `update/update.json`、不派 CI、不 push）；
  - `visible` 首次公开、FR-0064 复验关单、`update/update.json`、Marketplace 上架仍人工；
  - 看板继续不读仓内 `CHANGELOG.md` / `docs/变更记录.md` / 开发计划，只读主仓生成的**公开意图清单产物**。

## 一、方案与分工

| 方案 | 内容 | 落地仓 |
|---|---|---|
| **A** | `RELEASE_TAG_RULES` 补 2 条 + `TOPIC_KEYWORDS` 同步；`buildReviewHints` 增 `pending_release` 建议（master 成功 CI 且无对应 Release → 建议标「待发版」） | admin |
| **C 消费侧** | `collectAll` 新增 `intent` 辅助源（404/超时不置 stale，调用 7→8、KV.put 仍 1）；`reconcileDevBoardIntent` 受控对齐已存在条目，绝不自动新增公开条目、绝不改 `visible`、绝不自动转「已发布」 | admin |
| **C 主仓侧** | CI/本地流程从 `CHANGELOG.md [Unreleased]` 生成 `dev-board/intent.json`（白名单字段） | 主仓（补丁说明见 §二） |

## 二、主仓侧补丁说明（待用户走车道落地）

### 2.1 公开意图清单契约

路径：`dev-board/intent.json`（主仓根目录新目录，不碰 `update/`、`CHANGELOG.md`）。

```json
{
  "version": 1,
  "generatedAt": "2026-12-29T05:20:00Z",
  "items": [
    {
      "id": "unreleased-fixes",
      "topic": "待发版修复批次（FR-0065 / BB-0010）",
      "stage": "待发版",
      "summary": "回滚 SQL 带引号主键匹配、MCP 省略可选参数调用失败已合入 master，CI 全绿",
      "window": "待下一版发行",
      "issueRef": "FR-0065, BB-0010"
    }
  ]
}
```

字段白名单（**只允许以下键，不得多出任何字段**）：`version`, `generatedAt`, `items[].id`, `items[].topic`, `items[].stage`（限 `规划中|开发中|内测 Beta|待发版`）, `items[].summary`, `items[].window`, `items[].issueRef`。严禁出现邮箱、金额、收款信息、交易单号、内部备注、账号 ID、IP。

### 2.2 生成器 `dev-support/gen-dev-board-intent.py`

建议实现（只读 + 可重复执行 + `--self-test` 自证 + 退出码 0 PASS / 1 FAIL / 2 环境错误，符合项目 `dev-support/` 风格）：

1. 读 `CHANGELOG.md` 的 `## [Unreleased]` 段（到下一个 `## [` 为止），逐条解析 `- ...` 行中的编号：`FR-\d{1,6}`、`BB-\d{1,4}`、`SEC-\d{2}`、`T-[A-Za-z0-9_-]+`；
2. 按编号归属生成受控条目：
   - `FR-0065` / `BB-0010`（或 `[Unreleased]` 任意新增修复）→ `id: 'unreleased-fixes'`、`stage: '待发版'`、`summary` 用条目首句 ≤72 字、`window: '待下一版发行'`、`issueRef` 为命中的编号逗号连接；
   - `FR-0064` / `IJPL-266173` 跟进类 → `id: 'fr-0064-injection-followup'`、`stage: '待发版'`、`window: '待上游发版'`；
3. 只输出到 `dev-board/intent.json`，覆盖写但保持字段顺序稳定；`[Unreleased]` 为空则输出 `{"version":1,"generatedAt":"...","items":[]}`；
4. `--self-test` 用临时夹具验证：解析正确、白名单字段、无敏感串、幂等、空段处理；
5. 不调用网络、不改 `update/update.json`、不改 `CHANGELOG.md`。

### 2.3 接入方式（推荐不扩 CI 写权限）

- **推荐**：在每次「提交即回填 `[Unreleased]`」或合并验收时，本地执行 `python dev-support/gen-dev-board-intent.py --self-test && python dev-support/gen-dev-board-intent.py`，把 `dev-board/intent.json` 随同批提交落 master；GitHub raw 立即生效，看板下一轮 cron（≤5 分钟）自动读取。
- **可选**：若要在 CI 自动落账，需给 release/gate workflow 加 `contents: write` 并提交生成文件；涉及 CI 权限扩张，须用户另行拍板。

### 2.4 与看板的联动语义

- 新版本真发布后，release notes 命中 `RELEASE_TAG_RULES` → `inferReleaseTags` 写内部 `releaseTag` → `applyReleaseTransitions` 自动转「已发布」；`[Unreleased]` 清空后生成器输出空 `items`，看板不删除既有条目，只停止对齐。
- `intent.json` 404 / 解析失败视为辅助源跳过，不影响 `stale`，既有公开数据不动。

## 三、落地与门禁（均已实施）

- **admin `bad5662`**（A + C 消费侧）：
  - A1：`RELEASE_TAG_RULES` 补 `unreleased-fixes`、`fr-0064-injection-followup`；`TOPIC_KEYWORDS` 同步。
  - A2：`buildReviewHints` 增第 5 可选参数 `ciRuns`，最新 master CI 成功且无对应 Release 时输出 `pending_release` 建议（`fields: { stage: '待发版' }`），`adoptReviewHint` 同步传 `snapshot.ci.recentRuns`，`visible` 二次确认门不变。
  - C1：`INTENT_JSON_URL` + `parseDevBoardIntent` 严格白名单解析；`collectAll` 增第 8 路 `intent` 辅助源，失败一律 `skipped`，不置 stale、不影响既有 7 路判定，调用 7→8、正常轮 KV.put 仍 1。
  - C2：`reconcileDevBoardIntent` 仅对齐已存在条目 `stage/summary/window/issueRef`，不改 `visible`、不新增条目、不自动转「已发布」；终态条目跳过回写；管线顺序 reconcile → inferReleaseTags → applyReleaseTransitions（真发布优先）；未知 id 输出 `intent_link` 后台诊断建议（不可自动采纳）。
  - 门禁：`npm test` 113 文件 / 1261 例（+12）；`typecheck` / `typecheck:tests` / `lint` / `check:doc` 全绿。反向验证 A1 2 红 / A2 3 红 / C1 4 红 / C2 1 红，恢复全绿。
- **主仓 `8bd3cc6`**（C 主仓侧，用户 13:21 授权一起调整）：
  - 新增 `dev-support/gen-dev-board-intent.py`（只读 + 幂等 + `--self-test` + 退出码 0/1/2）与 `dev-board/intent.json`（`unreleased-fixes` 一条，字段严格白名单）。
  - 自测 6 组夹具全绿（含 7 类敏感串拦截、空段、幂等、未知编号不误生成）；环境错误路径退出码 2；既有 `check-changelog-entry-length.py --strict` 134 条 0 超限、`check-lesson-py-stdout.py`、`check-change-notes.py` 全绿；`CHANGELOG.md` / `update/update.json` 未动。
  - 口径更新（13:38 用户拍板纳入）：主仓 `884dcc5` 与 admin `b5f38f0` 已把受控编号组扩为 `FR-0065 / BB-0010 / FR-0066 / FR-0067`，`topic` 由命中编号动态汇总、`summary` 由命中条目加粗短标题拼接（≤72 字、剥编号与哈希、正文/标题敏感串全拦截），`RELEASE_TAG_RULES` / `TOPIC_KEYWORDS` 同步补 `fr-0066`/`fr-0067`，`reconcileDevBoardIntent` 对齐字段补 `topic`；admin 五门禁 1261 例全绿、反向 1 例恰红，主仓自测 6 组全绿与既有门禁全绿；生产 KV `unreleased-fixes` 已同步 4 条编号，Worker `5c2e5831` 已部署。
- **上线复验**：部署 Worker `9f4fdd32`；手动 `POST /api/v1/admin/dev-board/sync` 得 `calls=8`、`stale=false`、`sources.intent=skipped(HTTP 404)`（主仓未 push 前预期）、`reviewHints=[]`；公开载荷无 `intent` / `reviewHints` 泄漏，阶段分布仍为规划中 4 / 待发版 2 / 已发布 4 / 暂停 1。
- 三仓新提交均本地提交，**未 push**（待用户明确指令）。

## 四、未实施 / 待用户拍板

- CI 自动写回权限扩张：未拍板，默认不启用（推荐随 `[Unreleased]` 提交即回填时本地跑生成器并落账 `dev-board/intent.json`）；
- `visible` 首次公开、FR 关单、`update/update.json`、Marketplace 上架：维持人工。

## 五、CI 状态时间差说明（13:16 用户截图）

用户截图显示官网仍「CI RUNNING 22/26」，而 GitHub 上已跑完。取证：GitHub 最新 run `52453713428`（推送测试 · master @ `b84b3c34`）于 `2026-12-29T05:16:31Z`（13:16:31 CST）`completed/success`，而看板快照 `generatedAt 05:15:12Z`（13:15:12 CST）早 1 分 19 秒，当时仍 `in_progress`；cron 每 5 分钟一轮 + 边缘缓存 TTL 运行中 10s / 空闲 60s，属采集时间差而非渲染差异。调 `POST /api/v1/admin/dev-board/sync` 后立即生成 `05:17:45Z` 快照，`ci.state=success`，页面 15s 轮询后切到「LAST PASS 10 分 53 秒 · 自动检查 success · PASS · 依赖图 18 个作业全绿」，与 GitHub 一致；截图已发用户。
