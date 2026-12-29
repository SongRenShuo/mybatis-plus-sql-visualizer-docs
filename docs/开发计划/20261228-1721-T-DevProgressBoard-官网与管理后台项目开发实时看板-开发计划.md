---
search: false
title: T-DevProgressBoard 官网与管理后台项目开发实时看板开发计划
date: 2026-12-28
status: 已拍板，实施中（2026-12-28 18:04 用户令开工、测试、部署复验并推送远端）
---

# T-DevProgressBoard：官网与管理后台项目开发实时看板开发计划

> 立项时间：2026-12-28 17:21（UTC+8）；拍板与开工授权：2026-12-28 18:04（UTC+8）。配套调研报告：[20261228-1721-项目开发实时看板大厂机制与双端可行性-调研报告.md](../调研报告/20261228-1721-项目开发实时看板大厂机制与双端可行性-调研报告.md)；效果预览 `tmp/preview-dev-board/index.html`（静态示意，含官网公开侧 CI 面板与运行中动效、管理后台运营视图）。
> 阶段：**已按 L12 完成 HTML 形态预览与截图确认，进入实施**。用户已明确授权测试、部署复验与 push 远端。

## 一、目标与非目标

**目标**：官网公开侧（`/about/dev-board`）与管理后台运营侧（`/dev-board`）各有一块「项目开发实时看板」，回答三个问题——当前在开发什么、在发布什么版本、测试版（beta）到哪一步，并展示 GitHub Actions 的 CI 状态与运行期进度。数据以 GitHub/Gitee/Marketplace 发版事实、GitHub Actions runs/jobs/steps 与经审核的在研清单为真源，自动刷新，不手工编进度。

**自动化边界（已拍板）**：发布流、CI 读数、渠道版本 **100% 自动**；「当前正在开发什么」采用**人工审核 + 自动校核与发版流转**（后台维护阶段/可见性/时间窗并写审计，cron 自动补事实字段，关联 tag 真发布后自动把阶段流转为「已发布」）。CI 运行中动效由官方 API `jobs[].steps[]` 自绘，不搬运 GitHub 前端图片或 iframe。

**非目标（红线，明确不做）**：
- 不显示完成百分比、精确 ETA、内部负责人、甘特图；阶段只用词（规划中 / 开发中 / 内测 Beta / 已发布 / 暂停或延期 / 暂无 ETA）。
- 不暴露内部 `T-`/`SEC-` 编号、未完成分支或 lane 名、未发布版本号（`gradle.properties` 超前值、`[Unreleased]` 草稿）、本机路径/IP、凭据。
- **绝不修改插件主仓 `update/update.json`**（只有用户本人可改）；自动化对该文件只读。
- 不在官网仓新建 D1/KV 绑定或第二套数据管道；不新建官网 cron。
- 公开侧 CI 不展示分支名、commit、内部任务号、step 原始命令与凭据；`cancelled`（并发组被新 push 顶掉的旧轮）单列为「已由新提交取代」，不标红为失败；页面明示「CI 通过只代表自动检查通过，实际 IDE 行为以真机验收为准」。
- 不 iframe 嵌入 GitHub Actions 页面、不外链 `badge.svg`（`X-Frame-Options: deny`、`frame-ancestors 'none'`、`Cache-Control: max-age=300, private`，且国内网络不稳）；运行期动效由后台代理官方 API 后自绘。
- 除 2026-12-28 18:04 用户明确授权的本次实施、测试、部署复验与 push 外，不涉及 tag / 发行等其它不可逆动作。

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
| API 通路实测 | 代理 `127.0.0.1:7890` / `10.10.0.24:7890` 通；PAT 从 `.local/github-token.json` 只读；`GET /rate_limit` HTTP 200，limit 5000 / remaining 4994~5000；`GET /repos/.../releases?per_page=3` HTTP 200、3 条（1 stable + 2 beta）；请求均带 `--max-time 20 --connect-timeout 8`。**未认证直连同一出口已被 GitHub 限流**，故公开侧绝不直调 GitHub，必须后台持 secret 代理 |
| GitHub Actions 实测（18:00 补证） | `/actions/runs?per_page=5` HTTP 200，共 1227 条 run，可读 `name/status/conclusion/created_at/html_url`（如 `52259092110` release success、`52261739670` 推送测试 success、`52254090361` cancelled）；`/actions/runs/52259092110/jobs?per_page=100` HTTP 200，18 个 job（5 分片 405~691s、`test (fast)` 524s、`agenttest` 189s、`build` 325s）；`jobs[].steps[]` 可读（agenttest 13 步，每步 `number/name/status/conclusion`）；`badge.svg` 200 但 `X-Frame-Options: deny` + `frame-ancestors 'none'`，不可 iframe 嵌入 |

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
  "ci": {
    "state": "success|failure|in_progress",
    "checkedAt": "...",
    "recentRuns": [ { "name": "插件 CI（release）", "conclusion": "success|failure|superseded", "durationSec": 672, "createdAt": "...", "releaseVersion": "2026.12.28" } ],
    "liveRun": { "name": "插件 CI（gate）", "doneJobs": 8, "totalJobs": 18, "currentStep": { "name": "agent 子项目测试", "done": 3, "total": 13 }, "elapsedSec": 252, "pollingSec": 15 }
  }
}
```

`stage` 枚举：`规划中 | 开发中 | 内测 Beta | 已发布 | 暂停或延期`；`window` 只允许粗粒度时间窗或「暂无 ETA」。CI 收敛口径：对外只保留 `success / failure / superseded / in_progress` 四态，`cancelled` → `superseded`（文案「已由新提交取代」），`liveRun.currentStep.name` 只取白名单化的中文步骤摘要，不含命令或内部路径。**载荷禁止出现**：内部任务号、分支名、commit、未发布版本号、负责人、漏洞细节、IP/路径、token。

**运行期提频**：cron 基础周期 5 分钟；当快照中 `ci.state=in_progress` 时，公开页前端按 15 秒轮询 `/api/v1/public/dev-board`（命中后台 KV 缓存，不每次打 GitHub），run 结束后回落 5 分钟。

### 3.2 后台载荷（`admin/dev-board`，需鉴权）

在公开载荷之上增加：`internalStatus`、`owner`、`targetWindow`、`health`（on_track/at_risk/off_track）、`buildNo`、`issueRef`、`visibility`、`verifiedAt`、`source`（`ci_auto` / `manual`）、`auditTrail`。人工字段与 CI 自动字段分列，禁止人工覆盖 `ci_auto` 读数。

### 3.3 数据落库（仅在实施期 eval，需同步 `docs/数据表结构-说明文档.md` 并过 `check:doc`）

- `0035_dev_board.sql`（若确认需要持久化）：`dev_board_releases`（`version` 唯一、`channel`、`prerelease`、`published_at`、`source`、`notes`、`asset_url`、`verified_at`）、`dev_board_items`（`topic`、`public_stage`、`internal_status`、`summary`、`window`、`visibility`、`owner`、`issue_ref`、`source`、`updated_reason`）。字段满足 `docs/文档命名规范-说明文档.md` 的 D1 表结构门禁口径。
- 若 MVP 采用 KV 快照 + 现有 `fb_posts`/`fb_status_logs` 聚合，则 **0035 迁移可推迟到 P1**，进一步缩小首期改动面（推荐）。

## 四、分期与实施清单

### P0 — MVP（两仓联动，最小可上线）

| 编号 | 仓 / 落点 | 内容 |
| --- | --- | --- |
| P0-1 | admin `wrangler.toml:18`、`src/index.ts:130-275`、`src/services/dev-board-sync.ts` | 新增 cron 分支 `syncDevBoard`（5 分钟周期）：拉 GitHub Releases、Actions `runs` + `jobs`（含 `steps`）、Gitee Releases、Marketplace updates 与只读 `update.json`/`plugins.xml`；用 Worker secret 持 PAT，超时 8s、429 退避、失败保留上次快照并 `stale=true`；单轮 ≤10 次调用 |
| P0-2 | admin `src/modules/admin/board.ts` + `modules/admin/index.ts:70-88` | 只读聚合：`GET /public/dev-board`（白名单 + `Cache-Control: max-age=300` + CORS）与 `GET /admin/dev-board`（`ADMIN_TOKEN_SECRET` 鉴权）；拼接发布快照、CI 收敛汇总与 `liveRun`、审核过的在研清单、`fb_posts` status=2/5 统计、`fb_status_logs`；CI `cancelled` → `superseded` |
| P0-3 | admin `admin/src/views/DevBoard.vue`、`router/index.ts`、`AdminLayout.vue:237-253,259-274` | 后台看板页：四 KPI + 五路采集来源与 `stale` 状态 + CI 作业明细表（分片耗时、公开侧收敛口径）+ 在研条目与可见性开关 + 发布同步时间线；复用 `StatusTag`/`el-timeline`/`FeedbackOverview`/`LoadErrorRow` |
| P0-4 | docs `about/dev-board.md`、`en/about/dev-board.md`、`.vitepress/config.mts:557-564,601-613,653-661,698-709` | 官网公开页（中英成对，URL `/about/dev-board`）：免责条 + 三卡 + 「构建与检查（CI）」（汇总徽章、最近运行、`cancelled` 单列、运行中步骤自绘动效、CI≠真机验收说明）+ 发布流时间轴 + 在研阶段词卡片；`about/roadmap.md` 顶部加跳转，静态内容不动 |
| P0-5 | docs `components/board/DevBoard.vue` + composable | 首屏 SSR 静态快照兜底，客户端拉 `/api/v1/public/dev-board` 刷新；`ci.state=in_progress` 时 15s 提频轮询，结束后回落 5min；失败/超时显示 `stale` 提示与上次采样时刻，不吞失败 |

**P0 口径**：发布流、CI 读数、渠道版本全自动；「在研」按已拍板 **A 方案**只取经审核的路线图主题（`about/roadmap.md` 既有 10 项作为初始白名单，后台维护 visible 开关），**不自动同步 `fb_posts` 原始标题**；关联版本真发布后自动把阶段流转为「已发布」。P1 再做后台审核勾选少量需求条目与 RSS。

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
6. **安全验收**：公开接口响应全文 grep `token|signature|private_key|SEC-|T-|10\.10\.|F:\\` 命中 0；无 iframe / 外链 `badge.svg`；`update/update.json` git diff 为空。
7. **CI 验收**：`/public/dev-board` 的 `ci.recentRuns` 与 GitHub `52259092110`（18/18 success）对齐；`cancelled` 收敛为 `superseded`；`jobs[].steps[]` 自绘运行中动效（后台代理，不在前端直调 GitHub）；`ci.state=in_progress` 时前端轮询 15s、完成后回落 300s；页面含「CI 通过≠真机验收」文案。

## 六、已拍板结论（2026-12-28 17:29 / 18:04）

1. 公开侧「在研」→ **A**：仅展示经审核的路线图主题；P1 再评估勾选少量需求条目。
2. 订阅 → P0 不做，**P1 只加 RSS**（扩展 `functions/feed.xml.js`），不做邮件/推送订阅。
3. 官网 URL → **`/about/dev-board`**（中英成对）。
4. `about/roadmap.md` → **保留静态能力全景，顶部加跳转**，不合并。
5. CI 看板 → **并入 P0**；GitHub Actions 页面不可 iframe，运行中动效由官方 API `jobs[].steps[]` 自绘 + 15s 提频；`cancelled` 归为「已由新提交取代」。
6. 自动化边界 → 发布流/CI/渠道版本 100% 自动，在研清单「人工审核 + 自动校核与发版流转」。

## 七、执行与授权

2026-12-28 18:04 用户明确授权：三条独立 lane 并行实施 → 各车道门禁与反向验证 → 复核合流 → 部署 Worker / 管理台 Pages / 文档站 Pages → 生产复验 → 本地提交并 push 两仓远端（官网仓 Gitee + GitHub，后台仓 Gitee）。插件主仓 `update/update.json` 全程只读、不改不推。

### 实施记录（2026-12-28 18:07–18:3x）

- **三条 lane（仓外独立 worktree）**：后台 Worker `lane/devboard-worker` 提交 `2d67b42`（`src/services/dev-board-sync.ts` 1216 行 + `modules/admin/board.ts` + `tests/dev-board.test.ts` 15 项，反向探针精确 2 红）；管理台 UI `lane/devboard-ui` 提交 `48a9c6d`；官网公开页 `lane/devboard-docs` 提交 `6390c9a`。均以 `--no-ff` 合流到各自 master（admin `35b37cf` / `22d8834`，docs `8d40f59`），lane 工作树与分支随后清理。
- **主控复核抓到并修掉的两处集成缺陷**：① `ea267f2` 后台前端 `visibility`/`targetWindow` 与 Worker `visible`/`window` 字段映射不一致（否则可见性开关静默失效），并让 `isVisibleItem` 兼容后端 `visibility:'public'` 字符串；② `d80a736` Cloudflare Workers 的 `globalThis.fetch` 直接赋值后调用触发 `Illegal invocation`，改为 `globalThis.fetch.bind(globalThis)`，并输出每路采集失败明细便于排障。两处均为「本地 mock 测试全绿、真机才暴露」的典型。
- **合流后门禁**：admin `typecheck` / `typecheck:tests` / `lint` / `test`（107 文件 1164 例全绿）/ `check:doc`（34 迁移全登记）+ `admin npm run build`（2481 modules）；docs `npm run build` 全绿（70 URL / `xhtml:link` 210 / image 92 / 异常 0 / `fact-*` 100/100）。构建同步数据 `0109084`（版本徽章 `2026.12.28`、下载事实卡 2347）。
- **生产部署（反代先行）**：admin Pages `0dd2a755.sql-visualizer-admin.pages.dev` → admin Worker `78876e7f-8483-4007-be90-1ced296a313a`（5 条 cron 表达式不变）→ docs Pages `0acd2db5.sql-visualizer-docs.pages.dev`。
- **生产复验**：`/api/health` 200；`/api/v1/public/dev-board` 经官网透传 200，公开载荷严格 7 键白名单、禁用词 0 命中；`/api/v1/admin/dev-board` 未授权 401；中英 `/about/dev-board` 与 admin Pages `/dev-board` 均 200。首次 cron 暴露 `Illegal invocation` 并已修复重部署；10:40 轮仅 `gitee_releases` 超时触发降级（保留上次成功快照并标 `stale=true`），10:45 轮恢复 `stale=false`、真实 8 条发布 / 8 条 CI run / 8 项在研，降级机制按设计生效。
- **手机端兼容与独立页重构（18:40 用户追加令）**：三条补充 lane 全绿——官网手机/平板 `980a543`、管理台手机/平板 `4f13661`（窄屏三张多列表格卡片化、顶栏三按钮单行、复用 `useIsMobile()`）、官网独立全宽页 `241b663`（对照 `about/bounty.md` 的 `layout: page` + `sidebar: false` 与 `BountyPage.vue` / `BountyStats.vue` / `UiButton`，加眉标与 hero、唯一 h1、四卡统计带、CI/发布流双栏与在研三栏）。合流 `66e644f` / `833d141` 后两仓门禁全绿（docs 70 URL 异常 0 / geo 100/100；admin 107 文件 1164 例 + typecheck/lint/check:doc/build）。重新部署 admin Pages `1e6c07a3`、docs Pages `da4d4416`。线上 Edge + puppeteer 实测：官网 1440 与 390 视口均 `scrollWidth == innerWidth`、`h1Count=1`、`hasSidebar=false`、`staleHint=false`，桌面与手机截图目视确认真实数据渲染；管理台 390/768（含暗色模式）本地实测 0 溢出、开关可点。
- **v2 版式回退与动态内容增强（19:12 用户拍板「按推荐一次性做完」）**：三条 lane 并行——后端 `e79d54a`（重写 `sanitizeNotes` 解析 Release HTML `<li>`、去实体与标题残片；公开白名单增 `fbSummary` 纯聚合数字；后台增 `lastSync` 且失败轮保留本轮每路 `sources.detail`，反向探针 6 项有效）、官网 `735354a`（回退上一版紧凑左对齐骨架、保留 `sidebar: false` 与手机端适配；补顶部实时同步条 10s 相对时间刷新、CI 进度条/步骤计数/秒表/近 5 次色点、版本双轨日期与真实要点、`fbSummary` 需求池联动、在研「随版本发布」角标、发布+CI 可筛选统一时间轴）、后台 `0ea9248`（五卡每路状态/时刻/失败明细、stale 告警含 `lastSync.error`、立即同步回显 `calls/stale/采样时刻`，保持 4f13661 手机端卡片化）。合流后门禁全绿（admin 107 文件 1170 例 + typecheck/typecheck:tests/lint/check:doc/build；docs 70 URL 异常 0 / geo 100/100）；部署 admin Pages `5551208b`、docs Pages `ab5df36a`、Worker `d3abff73`（首次代理抖动失败，单独重部署显式判码成功）。线上复验：公开载荷 8 键含 `fbSummary`、`stale=false`、摘要「本版变更/`<ul>`/`<li>`」与禁用词 0 命中，1440/390 视口 0 溢出、唯一 h1、无侧栏、需求池联动与真实动态读数全部渲染；已知细节：60 字硬截断偶尔落在英文词中间，留作后续文案优化。
- **词边界截断与 roadmap 真实进度刷新（19:33 用户追令）**：后端 `d97652f` 新增 `truncateNote(text, 72)`（按句末/分句中文标点、空格、英文词边界收尾并补「…」，超长连续英文回退中性文案），`sanitizeNotes` 与 `recentReleases[].summary` 均改用，反向探针 2 项恰红、门禁 1173/1173 全绿；线上「…多 databas」已修为完整「多 databaseId 变体弹选择框」。只读子智能体核对线上 `/about/roadmap` 发现实际为「规划中 5 行 + 已完成 4 分组 37 条」，MPJ fill 已于 2026-11-13 落地、MyBatis-Flex 已决策不接、控制台日志捕获吸收仍「已立项未开工」却被看板兜底写成已发布；据此 `72b0e6b` 中英 1:1 更新 roadmap（规划中 4 项＋新增控制台日志捕获吸收「已立项未开工」＋单列「暂缓/不立项」＋修订 L36/L74 并补 2026.12.28 真实能力），并清零看板兜底 3 处错误已发布文案；`c371194` 同步后端 `INITIAL_ITEMS` 与生产 KV `dev-board:items`（9 条：规划中 4 / 已发布 4 / 暂停或延期 1）。部署 Worker `62c5c855`、docs Pages `94dd293d`。线上复验：公开载荷 `stale=false`、摘要与白名单对齐、禁用词 0，中英 roadmap 与看板 1440/390 全 0 溢出、唯一 h1。
- **版本发布流样式优化（19:56 用户选方案 A）**：用户说明新版本已发但 IDEA 市场尚未审核通过，FR-0063 状态先不动；先出「方案 A 紧凑变更日志表 / 方案 B 按日期分组时间轴」两版 HTML 样稿与桌面/手机四图供选，拍板 A 后 `196080b` 落地（仅改 `DevBoard.vue` / `devBoard.ts`，其余区块、轮询、stale、契约零改动）：三列「时间 / 版本 / 变更要点」、CI 事件移出发布流（筛按钮与 `timelineEvents` 合并逻辑删除）、最新正式版带「最新」标 + 2px 主色条 + 浅蓝底、同批重复 `summary` 收敛为「与 <version> 同批变更要点」（中英双语，4 条收敛 / 5 条要点）、手机端隐藏表头单列。合流 `de8b0f6`，`npm run build` 全绿（70 URL 异常 0 / geo 100/100），中英 390/768/1440 六视口 0 溢出；部署 docs Pages `4021c1f9`，线上复验 `同批变更要点` 4 命中、筛选按钮 0、CI 混入 0、1440/390 0 溢出。
- **「数据陈旧」报障根因与修复（20:23 用户报障）**：cron 实为每 5 分钟正常运行（`last-sources` 的 `checkedAt` 持续更新），但 `gitee_releases` 从 Cloudflare 出口偶发 8s 超时，而 `syncDevBoard` 把除 `update_json` 外的四路都判为关键源，导致 Gitee 单点超时就把整页标 `stale=true`（连续多轮保留了 12:10 的成功快照）。`0d96eaf` 将 `gitee_releases` 降为辅助源（与 `update_json` 同级，失败仍写 `sources` / `dev-board:last-sources` 供后台诊断，但不置整轮 stale，也不进公开载荷），并补「Gitee 超时不标 stale」与「关键源 GitHub Releases 失败仍 stale=true」两条测试；反向探针临时移除辅助源集合中的 `gitee_releases` 恰 1 红，恢复后 107 文件 1174 例 + 五门禁全绿。部署 Worker `822e157c`，20:33 轮 7 次调用五路全绿、公开载荷 `stale=false`，线上 1440 视口 `staleHint=false`、同步条「上次采样 3 分钟前」、0 溢出；admin Gitee 已推 `0d96eaf`。
- **v4 仪表盘样式落地（20:36 用户给两张原型图，20:46「可以，先上线部署一下看看」）**：先做本地 HTML 样稿连续迭代 v1→v4（24px 网格底纸、34px 标题+绿色「实时」、36px 等宽版本号、1px 细线/6px 小圆角、绿/橙/蓝三色分工、8px 耗时条与灰蓝「已被取代」、双轨 STABLE/BETA 合流 SVG + 手机三行轨道列表、四列在研看板 + 暂不立项横条、去抒情/答辩式文案），`0428cb5` 落地（仅改 `DevBoard.vue` / `devBoard.ts`，跟随 VitePress 明暗、无重复顶栏、`ci.liveRun` 驱动空闲/运行中双态、要点按逗号切 ≤22 字短句、保留 15s/300s 轮询与 `stale` 告警）。合流 `c91e23f`，`npm run build` 全绿（70 URL 异常 0 / geo 100/100），中英 390/768/1440 六视口 0 溢出；部署 docs Pages `fca5d77e`（Production/master/source `c91e23f`）。复验发现自定义域 `sql-visualizer.jvtools.cn` 短时仍命中旧 CSS `style.BvamIs4e.css`，新部署预览域已是 `style.Dzh9cIdt.css`，21:05 边缘缓存传播后复验切到 `style.Dzh9cIdt.css`，线上深/浅 1440 与 390 实图确认与原型一致、0 溢出、唯一 h1、无侧栏、`stale=false`。
- **v8 定稿：不贴原型、正序刻度带与全元素详情抽屉（21:18–21:41 用户评审后拍板）**：先出评审意见（浅色对比度、手机流水线断字与 29px 大数字、双轨图留白、四列比例、三卡要点重复），连续迭代样稿 v5→v8（用户明确「可以不贴原型」后改在研比例为 `2fr/.75fr/.75fr/1.15fr`，发布流升级为「合流曲线 + 全 8 版本刻度带 + 选中详情」三层，刻度带按时间正序左早右晚、最新在右高亮，所有元素单击/双击打开 380px 弱遮罩详情抽屉，带类型 pill、SAMPLED 采样时刻 + 接口来源行、组内上下切换与左右方向键、Esc/遮罩/关闭）。`d82f547` 落地（仅改 `DevBoard.vue` / `devBoard.ts`，全部真实接口字段驱动，不写死样稿数据），合流 `e80cb05`，`npm run build` 全绿（70 URL 异常 0 / geo 100/100），中英 390/768/1440 六视口 0 溢出、刻度正序与抽屉上下切换实测生效；部署 docs Pages `79dd1fed`（CSS `style.DiuGzbU7.css`）。
- **CI 时间格式化与详情增强（2026-12-29 02:47 用户手机截图报障，02:51 确认 v9 样稿）**：根因＝`openRunDetail` 用 `formatSample(run.createdAt)` 输出绝对 ISO 串 `2026-12-28 17:00 UTC+8`，且 `points: []` 为空。`adbf2ca` 修复：新增/复用短事件时间格式（「昨天 17:00」/「12-28 17:00 · N 天前」），所有事件时间统一短格式而 `SAMPLED` 保留绝对 UTC+8 采样时刻；CI 运行抽屉结论中文化并按真实 `durationSec` 生成 1–2 条解读（「检查通过，关联版本 2026.12.28」「比上一次成功运行快 4 分 59 秒」，`superseded` 解释并发组取代非失败）；构建与检查卡补运行中详情（`7/25` 作业、当前步骤 `6/11`、已用时按秒递增、15s 提频）；流水线区加真实汇总条（最近 6 次成功 5/已被取代 1/平均 12 分 28 秒/运行中进度）。合流 `9b8873b`，`npm run build` 全绿（70 URL 异常 0 / geo 100/100），中英 390/768/1440 六视口 0 溢出；部署 docs Pages `ca2e0748`（CSS `style.CKlh8SYK.css`）。
- **构建流水线改由真实 CI 步骤驱动（2026-12-29 03:00 用户手机截图报障「自动检查怎么还有发布」）**：根因＝后端 `summarizeSteps` 只输出 `done/total/currentStep` 未输出逐步骤序列，前端写死 release 的 5 步「源码/JDK/缓存/测试/发布」，导致 push-test 类「自动检查」也显示「发布构建产物」。双 lane 并行修复：后端 `67ad4f4` 新增 `DevBoardStep { name, state: done|in_progress|waiting }` 并加到 `DevBoardCiJob` / `DevBoardLiveRun` / `PublicLiveRun`，`summarizeSteps` 输出 ≤8 项白名单中文步骤（`publicStepLabel` 调整 publish/release/upload 优先于 build/test，避免误映射），公开载荷逐字段重建、禁用词 0；前端 `c189245` 删除写死 5 步与槽位规则，`buildPipelineSteps` 完全由 `ci.liveRun.steps` 驱动，空/缺失时隐藏步骤条（无空壳），手机两字短名 + 横向滚动容器。合流 admin `b366d72` / docs `e6b4c5f`；主树门禁 admin 108 文件 1186 例 + typecheck/typecheck:tests/lint/check:doc 全绿、docs build 70 URL 异常 0 / geo 100/100；反向探针后端 3 项恰红、恢复回绿。部署 Worker `77b435f3`、docs Pages `31aed537`（CSS `style.R6635W9_.css`）；线上注入真实自动检查 steps 夹具复验 8 步「源码/JDK/缓存/测试/测试/检查/检查/构建」0 出现「发布」、390 0 溢出。
- **手机补全 v10（2026-12-29 03:31 用户手机截图「构建流水线和版本发布流少了一些内容」）**：根因＝手机刻度带仍横滚且默认停在最早 3 个、最新 12.28 被裁在右；空闲态按真实步骤契约隐藏步骤条但只列 3 条运行记录且无状态说明。`859d105` 修复（合流 `cb514f1`）：手机刻度带改 `4×2` 网格（8/8 版本全部视口内、时间正序左→右/上→下、最新右下绿色高亮，0 横滚，桌面单行与 SVG 不变）；空闲态加明确状态行「当前无运行中流水线 · 最近检查 <短格式时间> · <结论>」（不画假步骤）；运行记录 3→5 条且汇总统计分母仍为全部 `recentRuns`。门禁 build 全绿、中英 390/768/1440 六视口 0 溢出；线上复验 `8/8` 刻度全可见、默认选中 `12.28`、5 条运行条、空闲态状态行存在、0 溢出；部署 docs Pages `59a3a624`（CSS `style.BnJQdXx4.css`），并同步 12.28 正式版 changelog / facts 数据 `779e1fe`。
- **Cloudflare KV 免费额度提醒与零成本降载（2026-12-29 04:36 CST 邮件，08:00 CST 重置）**：邮件为账户 Workers KV 免费套餐每日操作达 50% 的预警（超限返回 429、Worker 操作失败，不会自动扣费，付费需手动升级 $5/月；用户明确不考虑付费）。审计发现 `syncDevBoard` 每 5 分钟一轮写 4 个 KV key（1152 次/天），且公开接口先 `loadSnapshot(KV)` 再 `cache.match`（缓存命中仍白读一次 KV）。`4313c5c` 零成本降载（合流 admin `66d2e61`）：去掉 `ITEMS_KV_KEY` 每轮无条件写，把 `lastSync`/`lastSources` 合并进 `SNAPSHOT_KV_KEY` 一次写入（正常轮写 4→1，-75%，items 流转轮 ≤2）；公开接口改为**先查 `caches.default` 命中直接返回**、未命中才读 KV，TTL 运行中 10s / 空闲 60s（15s 轮询仍实时），429 读写失败回落上次快照并标 `stale=true`。主树五门禁 108 文件 1192 例全绿，反向探针 A 写预算 2 红 / B TTL 3 红、恢复全绿；部署 Worker `8a5d3555`，线上 `Cache-Control: max-age=60`、CORS 保留、`stale=false`、08:20 cron 正常写入。
- **复刻 GitHub Actions CI 面板 + 关于侧栏去重 + 管理后台图形化（2026-12-29 08:31–08:40 用户连续三条指令：「构建流水线的图形化信息怎么没了 对标github的ci面板的」「我需要 GitHub Actions 这种的 我们可以直接复用或者直接复刻一样的吗」「关于里的这三个板块可以去掉了 因为顶部有」「管理后台的开发面板缺少图形化相关信息」）**：
  - **复用边界判定**：✗ 直接 iframe 嵌入 GitHub Actions 页面——已实测 `X-Frame-Options: deny` + `frame-ancestors 'none'`；✗ badge.svg 作主面板——静态、国内网络不稳且有 CSP 限制；GitHub 不提供可嵌入的 run 详情 UI。✓ 采用**数据模型 + 视觉复刻**：自绘状态圆标、jobs 列表、可展开步骤时间线、耗时条、结论堆叠条，不搬 GitHub logo / Octicons 整套图标 / 原版文案（"All checks have passed" 等）。
  - **零新增采集成本的关键发现**：`collectAll` 已调用 `actions/runs?per_page=8` 与 `actions/runs/{id}/jobs?per_page=100`（最新 1~2 个 run，含每 job 的 `steps[]`、`durationSec`、`stepDone/stepTotal`、`publicConclusion`），只是公开白名单未输出 jobs。因此无需增加外部 API 调用（仍 ≤10 次/轮），也不增加 KV 写（仍正常轮 1 次）。
  - **公开契约（前后端 lane 对齐）**：`PublicCiJob { name, state: done|in_progress|waiting|failure, durationSec, stepDone, stepTotal, steps: DevBoardStep[] }`；`ci.liveRun.jobs?: PublicCiJob[]`（≤8 jobs × ≤12 steps）、`ci.recentRuns[0].jobs?: PublicCiJob[]`（仅最近一条完成 run 携带，空闲态也有真实 jobs 图形）；无数据时字段省略、不输出空壳；禁用词 0（run/job id、分支、commit、runner/labels、命令/路径、`T-`/`SEC-`、凭据一律不进公开载荷）；`ci.liveRun.steps[]` 保留向后兼容。
  - **v11 样稿**（`tmp/preview-dev-board/prototype-v3.html` → `v11-mobile-390.png` / `v11-desktop-1440.png`）：5 条运行记录状态圆标 + 耗时条、结论堆叠条、双轨合流 SVG 手机 `min-width:620px` 横滚恢复可见、刻度带 4×2 8/8 全可见，390/1440 均 0 溢出。
  - **关于侧栏去重**：中英 `'/about/'` / `'/en/about/'` sidebar 各删「开发实时看板 / 需求反馈池 / Bug 悬赏」（`Dev Board / Feedback Pool / Bug Bounty`）三项，顶部 nav 中英各项保留不动。
  - **三路 lane 落地与实测**：`lane/gh-jobs-api`（`ff448bf`）后端 `buildPublicBoard` 逐字段白名单输出 `PublicCiJob`，admin 主树 108 文件 1196 例全绿、禁用词 0、`sync.calls=7`、`KV.put=1`、反向探针 4 恰红；`lane/gh-jobs-ui`（`af2be5a`）官网复刻 jobs 列表/步骤时间线/结论堆叠条/运行记录圆标 + 关于侧栏中英各删 3 项 + 手机 SVG 620px 横滚恢复，build 70 URL 异常 0 / geo 100/100，中英 390/768/1440 六视口 0 溢出；`lane/gh-jobs-admin`（`20a5c23`）管理台补「图形总览 / 明细表」切换、结论堆叠条、运行记录与 jobs 图形列表、可展开步骤，保留说明/公开侧口径与 panel-note，根五门禁 + `vue-tsc` build（修 `finiteDuration` 兼容字符串入参 `08cf93a`）全绿。合流 admin `16a1bc4` / docs `cd023fe`；部署 Worker `0efca6c9`、docs Pages `84903247`、管理台 Pages `2112b8a5`。线上复验：公开 `ci.recentRuns[0].jobs` 8 项真实白名单 jobs、禁用词 0；官网 8 jobs + 8 圆标 + 8 耗时条、展开 5 步、5 运行条、SVG block、刻度 8/8、侧栏 6 项且 nav 保留；管理台线上真实 25+ jobs 图形化正常、0 溢出。
- **默认收敛 + 作业时间（2026-12-29 09:00 用户两张截图：「构建流水线默认不用显示那么多个，并且缺少当时的时间信息」）**：根因＝jobs 全量铺开（管理台 25 项、官网 8 项）且 `PublicCiJob` / `DevBoardCiJob` 未透出 `startedAt`，图形行只有步数与耗时。三路 lane 并行：`lane/job-time-api`（`81a6989`）复用采集已解析的 `isoOf(job.started_at)` 透出 `startedAt`，公开 `toPublicCiJobs` 逐字段白名单、无则省略键，零新增外部调用、`KV.put=1`、禁用词 0，1198 例全绿、反向探针 5 恰红；`lane/job-collapse-docs`（`3d3891e`）官网 jobs/runs 默认各 3 条 +「展开全部 N 个作业 / 收起」中英按钮，行内显示 `startedAt` 短格式（缺失回落 `ci.checkedAt` 并标「采样 / sampled」），汇总分母仍按全量运行计算，build 全绿、中英六视口 0 溢出；`lane/job-collapse-admin`（`b345799`）管理台同样默认 3 条 + 展开，行内补 `今天 HH:mm` / `MM-DD HH:mm`，根五门禁 + `vue-tsc` build 全绿。合流 admin `f1a13b3` / docs `ee6d0d9`；部署 Worker `cd58535a`、docs Pages `c92d1c5d`（CSS `style.BDCLXApZ.css`）、管理台 Pages `ebf04db5`。线上复验：09:13 cron 新快照 `recentJobs=8/liveJobs=8` 全带 `startedAt`，官网默认 3 jobs + 3 runs、真实时间「今天 09:01 / Today 09:01」（采样回落 0）、展开全部 8/5、中英 390/1440 0 溢出；管理台默认 3 runs + 3 jobs（可展开 7 运行 / 32 作业）、行内「今天 09:01」、堆叠条 3 段、0 溢出。
- **白名单标签辨识度 + GitHub Actions 式依赖图与 Matrix 展开（2026-12-29 09:18 用户「辨识度不够 需要继续优化」+ 依赖图截图「为什么复刻不了这种的」「记得他点击还能展开的 多个job」「等最后一起部署」）**：
  - **标签细化**：根因＝`publicJobName` 仅 7 档、`publicStepLabel` 仅 9 条规则，真实 18 job / 32 step 大量折叠成「检查作业 / 自动测试 / 自动检查」。`f1d7fab`（合流 admin `a1d3709`）按 run `52420159520` 真实样本细化：job 分出「测试分片 N / 快速测试 / 兼容验证 2024.3|2025.3|2026.3 / 市场兼容门禁 202x.x / 官方兼容验证 / 汇总门禁 / 发布构建产物 / 市场索引同步」，step 分出「初始化运行环境 / 配置下载环境 / 准备测试样例 / 测试分片 N / agent 逐例断言 / 失败诊断输出 / 上传测试报告 / 清理缓存 | 清理环境 / 作业完成 / 变更说明校验 / 产物自检 / 上传编译产物 | 插件包 / 下载编译产物 / 准备验证工具 | IDE / 兼容验证 / 市场兼容门禁 / 官方兼容验证 / 汇总门禁结论」等，严格白名单幂等、只输出固定中文标签与纯数字分片号；去重标签数 18 job 6→18、13 step 7→13、32 step 全集 9→32；禁用词 0、1201 例全绿、反向探针 3 恰红。
  - **依赖图数据与拓扑**：核实 GitHub jobs API **不返回 `needs`**，但拓扑定义在 `.github/workflows/build-plugin.yml`（build → verifyplugin/marketplace/verify/gate/publish；test → gate/publish；agenttest → gate；gate → publish/registry）。`6e0ee92` 内置白名单 `needs` 拓扑常量（零新增外部 API、每轮 `KV.put=1`），输出 `ci.graph = { nodes, edges }`：9 固定节点 / 15 聚合边、Matrix 分组 `matrix-test` / `matrix-verify` / `matrix-marketplace`（count 与组内 `jobs[]` 白名单明细完整）、状态聚合 `failure > in_progress > waiting > done > skipped`、`MAX_PUBLIC_JOBS` 8→24 覆盖 18 job、无 jobs 省略字段、禁用词 0；1204 例全绿、反向探针（删边/移出分片）3 恰红。
  - **双端自绘复刻 + Matrix 点击展开**：官网 `06bd618`（合流 `0345173`）与管理台 `a348d86` 按 `edges` 最长路径分层自绘 SVG 圆角卡片 + 贝塞尔灰连线 + 状态圆标 + 右上耗时 + 右下缩放控件（− / 100% / +），手机端横滚容器不缩字、0 页面溢出；Matrix 节点点击展开组内多个 job（状态圆标 + 白名单名 + `startedAt` 短格式 + 耗时条 + 可展开步骤 + 详情入口），单节点也可点开详情；中英双语、不搬 GitHub logo/Octicons/原版文案；既有默认 3 条收敛、结论堆叠条、明细表切换、刻度带 4×2 与详情抽屉均不回退。
  - **统一部署与线上实测**：三路 lane 门禁全绿后一次性统一部署 Worker `1c446684`、docs Pages `9c72b24d`（CSS `style.DKn4NtdX.css`）、管理台 Pages `76ae3e04`。线上公开 `ci.graph` 9 节点 / 15 边、禁用词 0、`stale=false`；官网与管理台均实测 9 节点 / 15 连线、点击 `Matrix：测试分片` 展开 5 个真实 job（「测试分片 1/5/2/4 + 快速测试」，运行中轮次真实分片数）、中英 390/768/1440 与后台 0 溢出、缩放控件与 Matrix 展开目视确认。注：标签细化那条 lane 合流时 Worker `0a86b1e1` 曾抢先部署一次，其余改动按用户「等最后一起部署」统一上线。
- **ego 实测 GitHub CI 后重构交互与步骤原文（2026-12-29 09:54 用户「和github的交互体验 ui差距也有点大，你可以用ego浏览器实际看下我们仓库的github的ci」）**：
  - **ego 实测发现的差距**：GitHub run `52420159520` 的交互是「左侧 Summary / All jobs（可筛选） / Run details + 右侧主区」；点 Matrix「Show all jobs」展开左侧全部 18 job（不是图下堆表），点 job 后右侧主区切到步骤竖排时间线（`›` + 圆标 + 中文步骤原文，如「检出目标分支 / 安装 JDK 17 / 配置 CI 下载环境 / 配置 Gradle 缓存 / 准备测试 demo / 测试腿 1 / 失败诊断输出」）；节点卡片只有状态圆标 + 名称 + 短耗时，无状态文字/实心按钮，浅灰底 1px 细线 + 右下 Fit/−/+。
  - **三路 lane 落地**：`7048534` 后端 `publicStepLabel` 改「精确白名单集合 + 精确原文映射表 + 受限动态标签」，彻底移除正则通用放行；保留 GitHub 中文步骤原文主体、仅剥离含命令/路径/产物串的括号注释，长度 ≤18 字、幂等，真实 32 步保留原文主体 13/32→32/32（去重 32/32），禁用词 0，1204 例全绿、反向探针 8 恰红。`801e515`（合流官网 `6ca183c`）与 `363788f`（合流后台 `1debd24`）把依赖图区改为 `graph → jobs → steps` 三视图切换：Matrix 点在原容器内切换为 All jobs 列表（返回按钮 + 完成数 + 四档状态筛选 + `›` 圆标行），点作业切到步骤竖排时间线（点 `›` 展开三态与说明，后台另展开诊断字段/公开侧口径/runId），可逐级返回；节点去噪为「N jobs completed + 小字纯文字展开」+ 右上短耗时，去掉「N 节点 · M 连线」实现提示，顶部 meta 改「触发 · 采样 · 状态 · 总耗时 · 作业数」，缩放加 Fit；视觉紧凑浅灰 1px 细线、无实心胶囊与灰色大条，跟随明暗；手机 390 同款视图切换 + 图区横滚。
  - **统一部署与线上实测**：一次性部署 Worker `d1651739`、docs Pages `3b84a06f`（CSS `style.dZ0C8-FY.css`）、管理台 Pages `4e41b075`。公开载荷 `ci.graph` 9 节点/15 边、步骤原文「初始化运行环境 / 检出目标分支 / 安装 JDK 17 / 配置 CI 下载环境 / 配置 Gradle 缓存 / 准备测试 demo / 测试分片 1 / 失败诊断输出 / 播种 verifier-cli / 确认验证 IDE」、禁用词 0、`stale=false`；官网中英 390/1440 与后台 1440/390 实测 `graph(9 节点/15 边) → jobs(5 行) → steps(8 步原文) → 返回 jobs → 返回 graph` 全链路 0 溢出，三视图截图目视与 ego GitHub 截图对齐。
- **在研条目可见开关修复 + 1+2 层自动化（2026-12-29 10:48 用户截图「点击可见报错了，在研条目能不能也尽量自动化」，11:05 拍板「按照你的建议来」）**：
  - **可见开关 400「缺少条目 id」根因**：后台接口同时返回 `inDevelopment`（公开白名单投影，不含 `id`）与 `items`（完整条目，含 `id`），前端 `normalizeItems` 优先取 `inDevelopment`，导致 `onToggleVisibility` 始终带不上 `id`，后端 `editDevBoardItem` 校验 `if(!id)` 返回 400。`5980244`（合流 admin `c1acad2`）改为后台载荷优先 `items`、仅公开载荷回落 `inDevelopment`，补 3 个用例与反向探针 1 恰红；109 文件 1207 例 + `vue-tsc` 全绿，管理台 Pages `041a43cc` 上线并推 Gitee `c1acad2`。线上实测带 id 的 `POST /items` 返回 `code:0`。
  - **L1 全自动（后端 `268a9ec`）**：新增保守白名单关键词表 `RELEASE_TAG_RULES` 与 `inferReleaseTags()`，仅对 `stage≠'已发布' && !releaseTag` 条目匹配真实 stable release notes，命中只写内部 `releaseTag` + `auditTrail(release_tag_inferred, operator=system)`，**不碰 visible/stage**；`syncDevBoard` 管线改为 `inferReleaseTags → applyReleaseTransitions`，真发布后自动流转「已发布」并标 `ci_auto`；`aggregateFbStats` 增 `inProgressSignals`（只落 FR 编号与白名单关键词）；新增 `buildReviewHints()` 产出 `fb_link / stale_review / stage_review / publish_candidate` 四类后台建议（≤12 条），**仅 `buildAdminBoard` 返回，`buildPublicBoard` 逐字段白名单绝不含**。
  - **L2 半自动（后台 `6458b36`）**：`POST /api/v1/admin/dev-board/hints/adopt` 按 `hintId/itemId/kind` 重算权威 fields（忽略客户端伪造），仅放行 `issueRef/stage/visible`；`publish_candidate` 或 `visible:true` 必须 `confirmVisible=true` 二次确认（人工审核门），复用 `editDevBoardItem` 校验/审计写 `sys_audit_logs(dev_board_hint_adopt)`。管理台在「在研条目与对外可见性」上方加「自动校核建议」区（无 hints 整块隐藏，采纳公开建议弹二次确认，手机 390 三行重排 0 溢出）。
  - **门禁与线上实测**：合流主树 111 文件 1229 例 + `vue-tsc` 全绿，反向探针 A 禁用自动匹配 / B 放开 confirmVisible 门各 1 恰红、恢复 51/51 绿；部署 Worker `75ee00bd`、管理台 Pages `dca31e7b`。线上公开 `stale=false`、`hasReviewHints=false`、`FR-xxxx` 0、禁用词 0；后台 `reviewHints=0`（9 条全 visible、updatedAt 距今 <14 天、无未关联 fb 信号，保守口径不造建议）、`items=9`、`withReleaseTag=3`；管理台 1440/390 建议区隐藏、9 行在研表、0 溢出。
