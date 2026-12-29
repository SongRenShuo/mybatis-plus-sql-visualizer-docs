# T-DevBoardPendingRelease：开发看板新增「待发版」阶段与真实进展（docs 侧）

- **立项日**：2026-12-29 12:55（Asia/Shanghai）
- **触发**：用户「全部push 还有 当前在研 的内容帮我根据实际情况更新下」。取证后确认「当前在研」4 条规划中与 roadmap 一致无过时，真实新进展在主仓 `[Unreleased]`（FR-0065 / BB-0010 已合入 master CI 全绿）与需求池处理中（FR-0064 等 JetBrains 发版），而看板 5 档无「待发版」；用户拍板「加『待发版』档并填入真实进展」。

## 一、取证

| 项 | 证据 |
|---|---|
| 现状 | 生产 KV `dev-board:items` 9 条：规划中 4 / 已发布 4 / 暂停或延期 1；线上「当前在研」= 规划中 4 + 开发中 0 + 内测 Beta 0 |
| 主仓 `[Unreleased]` | `d2257c41f` FR-0065 回滚 SQL 带引号主键匹配、`5ca62fff6` BB-0010 MCP 默认参数调用失败；均已合入 master、CI 全绿（run 52449715634 / 52438376725）待发版 |
| 上游跟进 | IJPL-266173 已 Fixed（PR #4769），尚未进公开 build；FR-0064 保持「处理中」，发版后复验再关单 |
| 既有 4 条 | 与 `/about/roadmap`、生产 KV 逐条对齐，无虚假/过时；今天 11:02 测试可见开关翻动 `orm-second-wave` 已恢复 true |

## 二、契约（两仓一致）

- `StageWord` / `STAGES` / `DEV_STAGES` 插入 `'待发版'`（位于 `'内测 Beta'` 与 `'已发布'` 之间）。
- 新增 2 条真实条目：
  - `unreleased-fixes`「待发版修复批次（FR-0065 / BB-0010）」：回滚 SQL 带引号主键匹配、MCP 省略可选参数调用失败已合入 master，CI 全绿；窗口「待下一版发行」
  - `fr-0064-injection-followup`「注入文件失效 PluginException 跟进（FR-0064）」：IJPL-266173 已 Fixed（PR #4769），待 JetBrains 公开 build 后复验；窗口「待上游发版」
- 不输出金额/邮箱/内部备注；不触发 `inferReleaseTags` / `applyReleaseTransitions` 误迁移与虚假 `reviewHints`。

## 三、实现与门禁

- **docs `9cff26d`**：`devBoard.ts` 扩 `StageWord`/`STAGES`/i18n `stagePendingRelease` 与 `stageMeta`（violet 深浅色 token）、SSR 兜底补 2 条；`DevBoard.vue` 扩 `STAGE_ORDER` 与 `RELEASED_COL_IDX`（不再写死下标 3）、5 列网格；`about/roadmap.md` 与 `en/about/roadmap.md` 在「规划中」前新增「待发版 / 跟进中」小节（中英 1:1）。
- **门禁**：`npm run build` 全绿（70 URL 异常 0、geo fact-* 100/100）；puppeteer 12 组视口/主题 0 溢出、0 pageerror，统计行「待发版 2」，violet 色类与抽屉阶段说明正确，英文页无中文 UI 文案。
- **admin `580bac9` + `7b79e39`**：`DEV_STAGES` 与 `INITIAL_ITEMS` 同步，管理端阶段注释同步；`tests/dev-board.test.ts` +5 例，113 文件 / 1249 例五门禁全绿、反向 3 红 / 4 红恰红恢复全绿。

## 四、上线与线上复验

- 生产 KV `dev-board:items` 由 9 条扩为 11 条（追加 2 条待发版）；部署 Worker `2ae47fb8`、docs Pages `a8d0d692`。
- 调 `POST /api/v1/admin/dev-board/sync` 立即同步：`generatedAt 2026-12-29T05:09:56.218Z`、`stale=false`、11 条、待发版 2。
- 线上 ego 复验 `https://sql-visualizer.jvtools.cn/about/dev-board`：统计行「规划中 4 · 开发中 0 · 内测 Beta 0 · 待发版 2 · 已发布 1 · 暂停 1」，两条新条目可见，数据取自 2026-12-29 13:09，1440 / 390 溢出 0；两张线上截图已发用户。
- 未 push 本轮新提交（待用户明确指令）。
