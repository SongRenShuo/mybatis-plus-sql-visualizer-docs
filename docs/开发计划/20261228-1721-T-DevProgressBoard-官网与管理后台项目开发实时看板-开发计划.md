---
search: false
title: T-DevProgressBoard 官网与管理后台项目开发实时看板开发计划
date: 2026-12-28
status: 已立项，待用户拍板与授权实施
---

# T-DevProgressBoard：官网与管理后台项目开发实时看板开发计划

> 立项时间：2026-12-28 17:21（UTC+8）。配套调研报告：[20261228-1721-项目开发实时看板大厂机制与双端可行性-调研报告.md](../调研报告/20261228-1721-项目开发实时看板大厂机制与双端可行性-调研报告.md)。
> 阶段：**只立项、零代码改动、未提交不推送**。UI 形态按仓库 `docs/LESSONS.md` L12：争议方案先给用户看形态，绿灯读数不构成方向依据。

## 一、目标与非目标

**目标**：官网公开侧与管理后台运营侧各有一块「项目开发实时看板」，回答三个问题——当前在开发什么、在发布什么版本、测试版（beta）到哪一步。数据以 GitHub/Gitee/Marketplace 发版事实与后台需求池状态为真源，自动刷新，不手工编进度。

**非目标（红线，明确不做）**：
- 不显示完成百分比、精确 ETA、内部负责人、甘特图；阶段只用词（规划中 / 开发中 / 内测 Beta / 已发布 / 暂停或延期 / 暂无 ETA）。
- 不暴露内部 `T-`/`SEC-` 编号、未完成分支或 lane 名、未发布版本号（`gradle.properties` 超前值、`[Unreleased]` 草稿）、本机路径/IP、凭据。
- **绝不修改插件主仓 `update/update.json`**（只有用户本人可改）；自动化对该文件只读。
- 不在官网仓新建 D1/KV 绑定或第二套数据管道；不新建官网 cron。
- 不涉及 push / tag / 发行 / 部署等对外动作，除非用户另行明确授权。

## 二、核实读数与源码锚点

| 维度 | 读数 / 锚点 |
| --- | --- |
| 官网运行形态 | VitePress 静态站；`.vitepress/config.mts:72` 域名 `sql-visualizer.jvtools.cn`；nav `:557-564`、中文 `/about/` 侧栏 `:601-613`、英文 `:653-661` / `:698-709`；`srcExclude` `:301` 排除 `docs/**` |
| 官网已有实时通道 | `functions/api/v1/[[path]].ts:5,7-74` 全方法透传到 `sql-visualizer-admin.3064597532.workers.dev/api/v1`；`functions/api/changelog.js:20,38-49` `max-age=300` + 边缘缓存；`functions/api/plugin-info.js:7-43` `max-age=600`；无 `wrangler.toml`、无 D1/KV/cron |
| 官网现有路线图 | `about/roadmap.md` 82 行静态手写（规划中 10 + 已完成 20/4 分组）；`about/changelog.md` 与 `en/about/changelog.md` 各 14 行 + `<ChangelogList />` |
| 官网版本管线 | `package.json:8-9` → `scripts/sync-plugin-version.mjs:7-26,58-95` + `scripts/generate-changelog.mjs:24-31,102-166`（Marketplace API，直连→代理 `127.0.0.1:7890` 降级）；不读插件仓 `update/update.json` / `CHANGELOG.md` |
| 后台架构 | `wrangler.toml:1-38`（Worker `sql-visualizer-admin`、5 条 cron `:18`、D1 `DB`、KV `KV`、R2、secret `ADMIN_TOKEN_SECRET`）；`src/index.ts:24-83` fetch、`:130-275` scheduled |
| 在研/发布表 | `fb_posts`（`0001_init.sql:11`，`0029:9`、`0034:25`）：`status` 1/2/5/6、`release_version`、`updated_at`、`site`；`fb_status_logs`（`0001:103`）：`from_status/to_status/reason/operator/created_at`，`reason='Shipped in vX'`；`sys_audit_logs`（`0001:168`） |
| 发布与版本辅助表 | `dl_snapshots`（`0021:26`、`0032`）+ KV `dl:rel:marketplace:<version>`（`services/download-stats.ts:54,64-79`）；生产 `fb_posts` 已完成 21 条中 18 条有 `release_version`（`docs/MEMORY.md:35`） |
| 外部采集现成代码 | `services/download-stats.ts:152,180,196,228`（Marketplace + GitHub Releases 用 `GITHUB_TOKEN`）；`modules/feedback/routes.ts:1312,1327,1346,1434`（IDEA/Gitee/Marketplace + 12h KV 基线缓存，`constants.ts:303-311`） |
| 后台 UI 可复用 | `admin/src/router/index.ts:7-65`；`layouts/AdminLayout.vue:237-253,259-274`；`components/StatusTag.vue:1-14` + `api/mappings.ts:33-91`；`FeedbackOverview.vue`；`PostDetailDrawer.vue:235` / `BountyDetailDrawer.vue:189` 的 `el-timeline`；`styles/tokens.css:1-45` 暗色变量 |
| 插件仓信号源 | tag 正式 `YYYY.M.D` / 内测 `YYYY.M.D-beta.N`（`docs/MEMORY.md:44`，实测 130 个，最新 `2026.12.28` 与 `2026.12.28-beta.2`）；`.github/workflows/build-plugin.yml:1131,1142` 按 `-` 判 `--prerelease`、`:873` gate 全绿、`:1171,1188` MCP Registry OIDC；`push-test.yml:31-33,45-95`；`nightly-full.yml:34-38`；`update/update.json:2` beta.2、`update/preview.update.json:2` 2026.12.28、`update/plugins.xml:9` beta.2、`gradle.properties:3` 2026.12.28 |
| API 通路实测 | 代理 `127.0.0.1:7890` / `10.10.0.24:7890` 通；PAT 从 `.local/github-token.json` 只读；`GET /rate_limit` HTTP 200，limit 5000 / remaining 4994；`GET /repos/.../releases?per_page=3` HTTP 200、3 条（1 stable + 2 beta），余 4993；请求均带 `--max-time 20 --connect-timeout 8` |

**关键缺口**：管理后台目前无 beta/渠道表和 `update.json` 接入（`feedback/constants.ts:277` 的 `VERSION_SHAPE_RE` 刻意排除 `-dev/-beta/-RC1`）；官网 `roadmap.md` 静态手写；因此必须补一条自动采集 + 白名单聚合链路，而不能用现有 `/feedback/version-options` 直接充当看板数据源。

## 三、总体架构与数据契约

单一真源在管理后台 D1/KV；官网仅消费公开聚合接口。链路：

```
插件主仓 GitHub/Gitee/Marketplace + update.json(只读)
        │  Worker cron (每 5 min，超时/429 退避)
        ▼
后台 D1 dev_board_releases / dev_board_state + KV 快照(stale 标记)
        │  结合现有 fb_posts(status=2/5)、fb_status_logs、dl_snapshots
        ▼
GET /api/v1/public/dev-board  ──官网 functions/api/v1 透传──▶  DevBoard.vue
GET /api/v1/admin/dev-board   ──ADMIN_TOKEN_SECRET──▶  admin/src/views/DevBoard.vue
```

### 3.1 公开载荷白名单（`public/dev-board`，无鉴权，TTL 300s）

```json
{
  "generatedAt": "2026-12-28T09:20:00Z",
  "stale": false,
  "latestStable": { "version": "2026.12.28", "publishedAt": "...", "channel": "stable", "ideCompat": "243-263", "notes": ["..."], "marketplaceUrl": "..." },
  "latestBeta":   { "version": "2026.12.28-beta.2", "publishedAt": "...", "channel": "beta", "notes": ["..."], "releaseUrl": "..." },
  "inDevelopment": [ { "topic": "...", "stage": "开发中", "summary": "...", "window": "暂无 ETA", "updatedAt": "..." } ],
  "recentReleases": [ { "version": "...", "channel": "stable|beta", "publishedAt": "...", "summary": "..." } ],
  "ciSummary": { "state": "success|failure|in_progress", "checkedAt": "..." }
}
```

`stage` 枚举：`规划中 | 开发中 | 内测 Beta | 已发布 | 暂停或延期`；`window` 只允许粗粒度时间窗或「暂无 ETA」。**载荷禁止出现**：内部任务号、分支名、未发布版本号、负责人、漏洞细节、IP/路径、token。

### 3.2 后台载荷（`admin/dev-board`，需鉴权）

在公开载荷之上增加：`internalStatus`、`owner`、`targetWindow`、`health`（on_track/at_risk/off_track）、`buildNo`、`issueRef`、`visibility`、`verifiedAt`、`source`（`ci_auto` / `manual`）、`auditTrail`。人工字段与 CI 自动字段分列，禁止人工覆盖 `ci_auto` 读数。

### 3.3 数据落库（仅在实施期 eval，需同步 `docs/数据表结构-说明文档.md` 并过 `check:doc`）

- `0035_dev_board.sql`（若确认需要持久化）：`dev_board_releases`（`version` 唯一、`channel`、`prerelease`、`published_at`、`source`、`notes`、`asset_url`、`verified_at`）、`dev_board_items`（`topic`、`public_stage`、`internal_status`、`summary`、`window`、`visibility`、`owner`、`issue_ref`、`source`、`updated_reason`）。字段满足 `docs/文档命名规范-说明文档.md` 的 D1 表结构门禁口径。
- 若 MVP 采用 KV 快照 + 现有 `fb_posts`/`fb_status_logs` 聚合，则 **0035 迁移可推迟到 P1**，进一步缩小首期改动面（推荐）。

## 四、分期与实施清单

### P0 — MVP（两仓联动，最小可上线）

| 编号 | 仓 / 落点 | 内容 |
| --- | --- | --- |
| P0-1 | admin `wrangler.toml:18`、`src/index.ts:130-275` | 新增 cron 分支 `syncDevBoard`（复用 5 分钟槽或独立分支）：拉 GitHub Releases（`GITHUB_TOKEN`）、Gitee Releases、Marketplace updates 与只读 `update.json`/`plugins.xml`；超时 `AbortSignal.timeout(8000)`、429 退避、失败保留上次快照并 `stale=true` |
| P0-2 | admin `src/modules/admin/board.ts` + `modules/admin/index.ts:70-88` | 只读聚合：`GET /public/dev-board`（白名单 + `Cache-Control: max-age=300` + CORS，`/api/v1` 已透传）与 `GET /admin/dev-board`（`ADMIN_TOKEN_SECRET` 鉴权）；拼接 `fb_posts` status=2/5、`fb_status_logs`、发布快照、CI 汇总 |
| P0-3 | admin `admin/src/views/DevBoard.vue`、`router/index.ts`、`AdminLayout.vue:237-253,259-274` | 后台看板页：版本双轨卡（正式 / 内测）+ 在研表 + 状态时间线 + 采集状态/ staleness + 审计入口；复用 `StatusTag`/`el-timeline`/`FeedbackOverview`/`LoadErrorRow` |
| P0-4 | docs `about/dev-board.md`、`en/about/dev-board.md`、`.vitepress/config.mts:557-564,601-613,653-661,698-709` | 官网公开页（中英成对）：顶部免责「路线图仅供参考，不构成承诺」+ 三卡摘要 + 发布流时间轴 + 在研卡片；复用 `components/kanban/` 与 `ChangelogList.vue` 视觉语义；`about/roadmap.md` 顶部加一行跳转，静态内容不动 |
| P0-5 | docs `components/board/DevBoard.vue` + composable | 首屏 SSR 取静态快照兜底，客户端拉 `/api/v1/public/dev-board` 刷新；失败/超时显示 `stale` 提示与上次采样时刻 |

**P0 口径**：发布流全由 CI/API 自动驱动；「在研」默认只取经审核的路线图主题（`about/roadmap.md` 既有 10 项作为初始白名单），**不直接暴露 `fb_posts` 原始标题**，待拍板后再决定是否开放需求池条目同步。

### P1 — 运营增强

- 后台阶段/可见性开关、粗粒度时间窗与「暂停或延期」说明编辑，写入 `sys_audit_logs`；`0035_dev_board.sql` 持久化（同步 `docs/数据表结构-说明文档.md` + `check:doc` 门禁）。
- `fb_posts.status` 变更事件进入看板时间线（只公开阶段词，不公开内部理由/操作人）。
- IDE 兼容区间、`functions/feed.xml.js` 扩展发布流 RSS（若用户确认开放订阅）。
- 后台侧健康度 `on_track / at_risk / off_track`（仅后台）。

### P2 — 可选后置

- GitHub Actions webhook 秒级推送（需改插件仓 secret，主仓零改动原则解除后另行立项）。
- Beta 冒烟清单进度映射（读取 `docs/验收文档/` 冒烟清单状态，需设计一个公开安全的摘要口径）。
- 明确不做百分比、甘特图与 ETA 倒计时。

## 五、门禁与可量化验收

1. **后台仓门禁**：`npm run typecheck`、`npm run lint`、`npm run test`、`npm run check:doc` 全绿；新增聚合端点与 cron 分支的定向单测 + 反向探针（伪造上游 429/超时必须产出 `stale:true` 且不覆盖上次成功快照；公开载荷白名单外字段必须 0 出现）。
2. **官网仓门禁**：`npm run build` 全绿（含 `check-sitemap.mjs`、`format-llms-txt.mjs`、`check-geo-facts.mjs`），中英新增页 200、无死链、sitemap/lastmod 正确。
3. **接口验收**：`/api/v1/public/dev-board` 200 且仅含 §3.1 白名单键；`/api/v1/admin/dev-board` 未带令牌 401；cron 单轮上游请求 ≤10 次，5 分钟轮询 ≤2880 次/天 < PAT 5000/h 额度。
4. **真实读数对齐**：公开页 `latestStable.version` = GitHub Release `2026.12.28`（prerelease=false）、`latestBeta.version` = `2026.12.28-beta.2`（prerelease=true），与 `update/update.json`（beta.2）一致；后台在研数量 = `fb_posts.status=2` 实际条数。
5. **降级验收**：断开外网/模拟 429 时页面仍渲染上次成功快照并显示 `stale` 与采样时刻；静态兜底非空。
6. **安全验收**：公开接口响应全文 grep `token|signature|private_key|SEC-|T-|10\.10\.|F:\\` 命中 0；`update/update.json` git diff 为空。

## 六、待用户拍板（拍板后开工）

1. 公开侧「在研」展示口径：**A（推荐）**仅展示经审核的路线图主题；**B** 同步 `fb_posts.status=2` 审核通过的标题与一句话摘要。
2. 是否开放发布流 RSS/订阅入口（P1）。
3. 官网 URL：`/about/dev-board`（推荐）还是 `/about/progress`。
4. 是否维持 `about/roadmap.md` 静态能力全景不动、只加顶部跳转（推荐），还是把「规划中」表并入实时看板。

## 七、执行边界

本计划只落文档并登记 `docs/MEMORY.md` 索引；不动任何生产代码、配置、secret、远端；不部署、不 push。实施时按后台 → 官网顺序，两仓分别本地提交，推送与部署等用户单独授权。
