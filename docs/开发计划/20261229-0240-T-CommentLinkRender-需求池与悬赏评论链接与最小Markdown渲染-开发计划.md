# T-CommentLinkRender：需求池与悬赏评论「链接可点 + 最小 Markdown」渲染（三仓）

- **立项日**：2026-12-29 02:40（Asia/Shanghai）
- **触发**：用户核对 FR-0064 两条官方回复发现只有编号没有链接；确认文档站评论纯文本渲染（`FeedbackDetail.vue:121/147`），且帖子正文的 `renderMd`（`FeedbackDetail.vue:613`）只认 `## 标题` + 换行，没有链接。用户拍板：做链接渲染 + 最小 Markdown，并把 **Bug 悬赏模块** 和 **工具站需求池** 一起做掉。
- **范围**：三个仓、五处渲染点 + 一套同语义的纯函数渲染器（各仓各带一份实现，不跨仓共享代码）。

## 一、现状（已核实，file:line 为立项时工作树）

| 仓 | 位置 | 现状 |
|---|---|---|
| docs | `.vitepress/theme/components/feedback/FeedbackDetail.vue:46` | 帖子正文走 `v-html="renderMd(post.description)"` |
| docs | 同文件 `:121` / `:147` | 评论 / 回复 `{{ c.content }}` / `{{ r.content }}` 纯文本插值 |
| docs | 同文件 `:613` | `renderMd` = 转义 `& < >` → 行首 `## ` 转 `<h3>` → `\n` 转 `<br>`（无链接、无 code、无加粗） |
| docs | `.vitepress/theme/components/bounty/BountyLookup.vue:135` | 悬赏沟通记录 `{{ c.content }}` 纯文本 |
| admin | `admin/src/components/posts/PostDetailDrawer.vue:106` / `:139` | 评论 / 回复 `{{ c.content }}` / `{{ r.content }}` 纯文本 |
| admin | `admin/src/components/bounty/BountyDetailDrawer.vue:223` | 悬赏沟通 `{{ cm.content }}` 纯文本 |
| jvtools-home | `feedback/index.html:2950` / `:2958` | 评论 / 回复 `{{ c.content }}` / `{{ r.content }}` 纯文本 |
| jvtools-home | 同文件 `:3120` | `renderDesc` 与 docs `renderMd` 同款（仅 `## ` + 换行） |

## 二、目标（v1 口径）

一套 **escape-first + 白名单替换** 的纯函数渲染器，三个仓语义一致：

- **必做**
  1. URL 自动链接：`http://` / `https://` 裸链接 → `<a href="…" target="_blank" rel="noopener noreferrer">…</a>`；尾随标点（`.,;:!?` 与 `）)` 等）不吞进链接。
  2. `[文本](https?://…)` Markdown 链接 → 同上（仅 http/https）。
  3. 行内 code：`` `x` `` → `<code>x</code>`（内部不再解析）。
  4. 围栏代码块：``` 起止行 → `<pre class="…"><code>…</code></pre>`（内部不解析链接/加粗/换行；保留原缩进）。
  5. `**加粗**` → `<strong>`。
  6. 已有 `## 标题`、`\n` → `<br>` 保留。
  7. 先转义 `& < > "`，全程不产生原始 HTML；href 只放行 `http` / `https`（拒绝 `javascript:` 等）。
- **渲染点（全部切到同一个渲染器）**
  - docs：`FeedbackDetail.vue` 帖子正文 + 评论 + 回复；`BountyLookup.vue` 悬赏沟通记录。
  - admin：`PostDetailDrawer.vue` 评论 + 回复；`BountyDetailDrawer.vue` 悬赏沟通记录。
  - jvtools-home：`feedback/index.html` 帖子正文（替换 `renderDesc`）+ 评论 + 回复。
- **样式**：评论/正文里的 `pre`/`code` 需要最小样式（等宽、浅底、可横向滚动、保留空白）；`a` 走现有链接色；长 URL `word-break: break-all` 防溢出。
- **不做**：不引第三方 Markdown 解析器（marked / markdown-it）与 sanitize 库；不支持图片、表格、原始 HTML、引用块；不改评论输入框与提交接口；不改帖子正文的数据存储。

## 三、任务拆分（三条 lane 并行，写集互斥）

| lane | 仓 | 写集 | 交付 |
|---|---|---|---|
| A | `mybatis-plus-sql-visualizer-docs` | `.vitepress/theme/components/feedback/FeedbackDetail.vue`、`.vitepress/theme/components/bounty/BountyLookup.vue`、新增共用渲染器（如 `.vitepress/theme/components/feedback/richText.ts`） | 渲染器 + 3 处接入 + 样式 + 纯函数自测（node 直接跑，断言转义/链接/code/加粗/标题/换行/危险 scheme） |
| B | `sql-visualizer-admin` | `admin/src/components/posts/PostDetailDrawer.vue`、`admin/src/components/bounty/BountyDetailDrawer.vue`、新增 `admin/src/utils/richText.ts` + `tests/rich-text.test.ts` | 渲染器 + 2 处接入 + 样式 + vitest 用例（与 A 同断言表） |
| C | `jvtools-home` | `feedback/index.html`（替换 `renderDesc` 为共用渲染器、评论/回复改 `v-html`、样式、页面内置 `T(...)` 自测用例） | 渲染器 + 3 处接入 + 样式 + 自测 |

三仓断言表必须一致（同一组输入 → 同一组输出），保证语义不漂。

## 四、验收

1. 三仓各自测试/门禁全绿：admin `npm test` + `npm run typecheck` + `npm run lint`；jvtools-home `scripts/test-all.sh`（含 inline script 语法与 selftest）；docs `npm run build` 通过。
2. 反向验证：故意去掉 escape 或放行 `javascript:` → 对应用例恰红。
3. 部署：docs `npm run deploy`、admin `cd admin && npm run deploy`、jvtools-home `./scripts/deploy.sh`。
4. 线上复验：FR-0064 详情页用临时评论（含 URL、`[text](url)`、行内 code、代码块、加粗）验证三类渲染与 XSS 转义，复验后删除临时评论；工具站需求池页同法（有可删评论则删，没有则看已存在内容与 DOM 不回归）；管理后台抽屉渲染抽检。
5. 推送：三仓各自推 Gitee（docs 与 jvtools-home 同时推 GitHub）；计划册回填状态与部署读数。

## 五、风险

- 评论区 `white-space: pre-wrap` 与 `<br>` 叠加会双倍换行：接入 `v-html` 后需要把 `pre-wrap` 去掉或改用 `<br>` 单一口径（两仓实现时核对样式）。
- 链接在代码块内被二次处理：必须先把 code 段整体替换为占位符再处理其余文本。
- 管理后台 Element Plus 样式与 VitePress 样式变量不同，代码块底色需各仓自适。

## 六、实施记录（2026-12-29 02:35–02:50）

- 三 lane 并行（Alma Task developer）：docs `b3b4135`、admin `f5755a2`、jvtools-home `0af91a2`；每仓两条提交（立项 `f64e1ce` / `160d752` / `c26d30f` + 实施）。
- 门禁读数：docs `node scripts/check-rich-text.mjs` PASS 18 / FAIL 0（反向两组恰红：去转义 14/4、放行 javascript: 17/1；`npx vitepress build --ignoreDeadLinks` 14.01s EXIT=0）；admin `npm test` 108 文件 1183 例全绿 + `typecheck` / `typecheck:tests` / `lint` 全绿（反向两组恰红）；jvtools-home `scripts/test-all.sh` 49 页 1869 例 0 失败（反向两组恰红；内联脚本语法 313 blocks OK）。
- 部署：docs Pages `81a3dfbf`（首次 `npm run deploy` 因无 `CLOUDFLARE_API_TOKEN` 失败，改带 `.cf-token` 直跑 wrangler 成功）；admin Pages `5cbabcdd`；jvtools-home Pages `16cc7541`。
- 线上复验：docs 公开页 FR-0064 临时评论（id 152，复验后已删）渲染出 2 个 `<a target="_blank" rel="noopener noreferrer">`、`<code>`、`<strong>`、`<h3>`、`<pre class="rt-pre">`，`<script>` 元素 0；工具站 `jvtools.cn/feedback/` 含 `renderRichText`；管理台线上 chunk `draftReset-DSU3sJQs.js` 含 `rt-pre`。
- 推送：docs Gitee+GitHub `b3b4135`；admin Gitee `f5755a2`；jvtools-home Gitee `0af91a2`。
