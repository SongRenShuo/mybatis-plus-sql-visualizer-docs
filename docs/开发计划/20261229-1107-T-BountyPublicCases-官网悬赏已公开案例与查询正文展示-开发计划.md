# T-BountyPublicCases：官网悬赏「已公开案例」与查询弹窗正文展示（docs 侧）

- **立项日**：2026-12-29 11:07（Asia/Shanghai）
- **触发**：2026-12-29 02:00（UTC）用户询问「bug 悬赏模块没有公开展示帖子内容，是不是应该展示下更合理」；02:56（UTC）拍板「先做 1 + 那个 lookup 补丁」，即方案 1（列已转需求池的公开 FR 帖，零新增公开接口）+ `/lookup` 正文返回与展示。
- **配套仓**：`sql-visualizer-admin` 同编号后端补丁（commit `3af3d18`），两仓接口契约一致。

## 一、取证（立项时）

| 项 | 证据 |
|---|---|
| 官网悬赏页现状 | `.vitepress/theme/components/bounty/BountyPage.vue` 只有统计条、奖励标准、四阶段流程看板、提交/查询两个弹窗；无案例展示 |
| 后端公开路由 | `sql-visualizer-admin/src/modules/bounty/routes.ts` 仅 `/policy`、`/submissions`(POST)、`/lookup`(POST)、`/comments`(POST)、`/stats`；无公开列表/详情 GET |
| `/lookup` 白名单 | 按「编号+邮箱」鉴权，返回 `title`/状态/审核备注/时间线/附件名/沟通记录，不含 `description`/`reproduceSteps` 等正文字段 |
| 数据资产 | 生产 D1 只读核查：`bb_submissions` 共 7 条、`is_sensitive=0`、6 条带 `post_no`；`fb_posts` 中 `source='bounty' AND is_deleted=0` 共 6 条（FR-0056~0060、FR-0062），均 `is_hidden=0`、`status=5`、`site='plugin'`，标题与正文已在公开需求池可见 |
| 隐私边界 | `bb_submissions` 含 `reporter_email`/`internal_note`/`paid_ref`/`ip`/`fingerprint`/`is_sensitive`；一期开发计划明确不做公开悬赏列表，第二期再引入「自愿公开」字段 |

## 二、范围与契约

**做**
1. `BountyPage.vue` 复用 `loadStats()` 已有 `GET /api/v1/bounty/stats` 响应的 `data.publicCases`，新增「已公开案例」区块；不新增 fetch、不新增公开悬赏详情接口。
   - 后端白名单字段：`postNo, title, category, status, statusLabel, createdAt, releaseVersion`，最多 12 条，`created_at DESC`，按站点隔离，排除隐藏/软删/关联敏感悬赏。
   - 每条展示编号 + 标题 + 分类/状态/发布版本微标，点击跳 `${prefix}/about/feedback?postNo=<no>`（zh `/about/...`、en `/en/about/...`）。
   - `publicCases` 为空或旧后端缺字段时整块隐藏，不渲染空壳。
2. `BountyLookup.vue` 的 `LookupResult` 补 `description / reproduceSteps / expectedBehavior / actualBehavior`，结果卡新增「报告内容」区块，按「问题描述 / 复现步骤 / 预期行为 / 实际行为」顺序仅展示非空字段；统一走 escape-first `renderRichText`，复用 `.comment-content` 富文本样式。
3. `bounty/i18n.ts` 补齐中英文 `cases.title` / `cases.subtitle`、`lookup.reportContent` 及 4 个字段名。

**不做**
- 不改 `is_public` 自愿公开字段与提交表单（保持第二期待拍板）；
- 不公开金额、邮箱、发放单号、内部备注、附件 key、IP/UA；
- 不接第三方 Markdown 库，不渲染原始 HTML。

## 三、落地与验收

- **提交**：`61d0d10`（master，本地提交，未 merge / push / 部署）。
- **门禁**：`npm run build` 全绿（35.62s，Pagefind 70 页 / 10700 词，sitemap 70 URL 异常 0，geo fact-* 锚点 100/100 PASS）；`node scripts/check-rich-text.mjs` 18/18 PASS。
- **视口实测**（puppeteer-core + Edge，拦截 `/api/v1/bounty/*` 注入契约夹具）：zh/en 首屏（6 条 publicCases）1440/390 与深色模式 0 溢出；查询结果弹窗含代码块与转义 HTML 0 溢出；空 `publicCases` + 旧后端 lookup 0 溢出；`caseHref` 中英前缀正确；`<img src=x onerror=...>` 被转义、无 `<img>` 节点；无 pageerror。

## 四、后续（待拍板）

- 自愿公开：`is_public`（默认 0，提交勾选 + 管理员审核）与白名单公开列表；
- 打赏贴图墙：与 `/about/support` 现有「不设鸣谢名单」口径相关，静态赞赏码无付款回调，若做只能走自愿投稿 + 审核，另行立项。
