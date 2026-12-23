# T-SitemapOptimization：sitemap 格式与可检索性优化（开发计划）

- **立项**：2026-12-23 08:50（UTC+8）
- **来源**：用户提出 `https://sql-visualizer.jvtools.cn/sitemap.xml` 格式有问题、不方便被检索，要求先调研互联网大厂做法、吸收精华后产出开发计划。
- **状态**：**已按路线 A 实施、部署、生产复验通过并双端推送；§十 图片内容精简修订已实施（2026-12-23）**
- **范围**：本仓文档站 `sql-visualizer.jvtools.cn`；工具站 `jvtools.cn`、管理台不在本轮范围。

## 一、现状基线（2026-12-23 08:38–08:45 UTC+8 线上实测）

| 指标 | 读数 |
|------|------|
| HTTP / Content-Type | 200 / `application/xml`（`Content-Length: 22844`） |
| 文件形态 | **单行压缩 XML，1 行 / 22,844 字节** |
| `<url>` / `<loc>` / `<lastmod>` | 68 / 68 / 68，无重复 `<loc>` |
| `<xhtml:link>` | 136（每 URL 2 条：`zh-CN` + `en-US`），**`x-default` 0 条** |
| `<priority>` / `<changefreq>` | 0 / 0 |
| 根元素命名空间 | 声明 5 个：`sitemap/0.9`、`news`、`xhtml`、`image`、`video`；其中 `news` / `image` / `video` **实际条目 0** |
| URL 与页面一致性 | 68 条 `<loc>` ↔ 本地 68 个公开 `.md`（`srcExclude: ['docs/**','tmp/**','README.md']`）**完全一一对应**，零缺失、零多余 |
| URL 可达性 | 68 条 HEAD 请求 **68×200**，无 301/308/404 |
| 尾斜杠 | 6 条带 `/`（`/`、`/en/`、`/about/`、`/en/about/`、`/links/`、`/en/links/`），与页面 `<link rel="canonical">` **完全一致** |
| `<lastmod>` | 区间 `2026-11-01T00:55:05.000Z` ~ `2026-12-17T01:55:03.000Z`，全部 `.000Z` 伪毫秒；来自 git 文件提交时间 |

**根因定位**：`.vitepress/config.mts` 的 `sitemap` 只配了 `hostname`。VitePress 1.6.4 `generateSitemap()` 内部调用 `SitemapStream`（`@sitemaps/xml` 精简分发），默认输出就是单行压缩 + 4 个扩展 xmlns + 按「去 locale 后的相对路径」分组（导致中英交错）。线上实测 `vitepress.dev/sitemap.xml`（250KB）同样是单行 + 同款 4 个未用命名空间 + 无 `x-default`。**所以这不是配置漏写，是上游默认输出**，优化要在 VitePress 扩展点 + 构建后处理层做。

**另有一处语义不一致**：`.vitepress/config.mts` 的 `transformHead` 给每页 HTML 注入了 3 条 alternate（`zh-CN`、`en-US`、`x-default`），但 sitemap 只有 2 条 —— 同一组 hreflang 在两个通道声明不一致。

## 二、大厂做法对照（2026-12-23 线上样本实抓）

| 站点 | 结构 | 格式 / 排序 | `<lastmod>` | hreflang | 可吸收的精华 |
|------|------|-------------|-------------|----------|--------------|
| [Cloudflare](https://www.cloudflare.com/sitemap.xml) | `sitemapindex` 按内容类型分 8 个文件；`sitemap-pages.xml` 5.2MB / 8,142 URL | 多行缩进、易 diff | 全量 ISO 毫秒；带 `changefreq` / `priority` | 全量 `xhtml:link`，含 `x-default` 7,784 条 | **多行缩进 + `x-default` 与页面一致**；分级优先级仅作参考（Google 忽略） |
| [MDN](https://developer.mozilla.org/sitemap.xml) | `sitemapindex` 按语言分 9 个 `.xml.gz` | 压缩上传；`en-us` 子文件仅 `<loc>` | 索引为 `YYYY-MM-DD`，子文件多无 `lastmod` | 用分语言文件隔离，不在 URL 内写 alternate | **日期精度够用**、大规模才需 gzip 分语言；反面：`en-us` 子文件出现重复 `<loc>`（`/blog/` 两次），**别抄** |
| [Atlassian](https://www.atlassian.com/sitemap.xml) | `sitemapindex` 按内容类型分 8 个（products / solutions / resources / templates / customers / company / locales…） | 多行缩进、按栏目聚合 | ISO 秒级 `...Z` | 无 | **按栏目分组 + 可读缩进**，人工核对成本低 |
| [Shopify](https://www.shopify.com/sitemap.xml) | 单 `urlset` 46KB | 多行缩进、按路径字母序 | 主体仅 `<loc>` | 按需声明 `xhtml` / `video` | **精简合法**；但放弃 `lastmod` 会丢增量抓取提示，我们不跟 |
| [Astro Docs](https://docs.astro.build/sitemap-index.xml) | `sitemap-index.xml` → `sitemap-0.xml` | 框架默认索引 | — | — | 索引是构建器标配，**非规模必需** |
| [VitePress 官网](https://vitepress.dev/sitemap.xml) | 单 `urlset` 250KB | 单行压缩 + 同款 4 个未用 xmlns | ISO `.000Z` | 多语言但无 `x-default` | 印证本仓格式是 VitePress 默认，**不是个别误配** |

## 三、官方规范锚点（防止「为了像大厂而过度设计」）

- [Google：Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)（经本地代理实读）：单文件上限 **50 MB（未压缩）/ 50,000 URL**；gzip 可选；**Google 忽略 `<priority>` 与 `<changefreq>`**；`<lastmod>` 仅在「一致且可验证准确」时才被采用，须用 W3C Datetime。
- [sitemaps.org 协议](https://www.sitemaps.org/protocol.html)：UTF-8；`<urlset>` + 每 `<url>` 一个 `<loc>` 为必需，其余标签全部可选；值须实体转义。
- hreflang 口径：HTML head 与 sitemap 两通道的 alternate 集合应一致，`x-default` 作兜底语言；本仓 HTML 已有 `x-default`，sitemap 需补齐。

**结论**：68 条 URL / 22.8 KB 远低于任何上限，此刻**不需要** sitemap index 或 gzip。真正该修的是「语义一致性 + 可读性 + 可验证性」。

## 四、问题清单与需求分级

### P0 — 真实影响检索 / 信号一致性

| # | 问题 | 证据 | 优化目标 |
|---|------|------|----------|
| P0-1 | sitemap 缺 `x-default` | 136 条 `xhtml:link` 中 0 条 `x-default`；HTML head 每条都带 | 补齐 `x-default` 指向中文版，做到 sitemap 与 HTML 两通道 alternate 集合一致（每 URL 3 条，`zh-CN` / `en-US` / `x-default`） |
| P0-2 | `<lastmod>` 伪毫秒 + 动态页失真 | 全量 `.000Z`；`/about/changelog` 内容由 `/api/changelog` 运行时拉 Marketplace 数据，但 md 自 2026-11-23 未动，`lastmod` 永远停在 11-23 | 统一 W3C 日期 `YYYY-MM-DD`（或秒级无毫秒）；对 `about/changelog` / `en/about/changelog` 按数据快照时间给出合理 `lastmod`，避免过期信号误导增量抓取 |
| P0-3 | 无构建期一致性断言 | 当前靠线上 curl 人工发现 | 脚本自动保证 loc ↔ 公开 md 路由 ↔ HTML canonical ↔ hreflang 四者一致 |
| P0-4 | **sitemap 条目内容单薄**：只有 URL / lastmod / 2 条 hreflang，全站 73 张演示 GIF（`public/demo/*.gif`）+ 大量 `<GifPlayer src alt>` 没有进入图片检索通道 | 根元素虽声明 `xmlns:image` 却 0 条 `<image:image>`；Google 图片 sitemap 规范支持 `<image:loc>` / `<image:title>` / `<image:caption>` | 从各页源码抽取 `<GifPlayer src="..." alt="...">`、`<img src alt>`、`![alt](src)`，按页补充 `<image:image>`（绝对 URL + 单个精简 `<image:title>`，仅收站内 `.gif` 主演示动图、去重、每页上限 8 条，见 §十修订），启用 `xmlns:image` 扩展 |

### P1 — 可读性 / 可维护性（「不方便被检索」的人工审查面）

| # | 问题 | 优化目标 |
|---|------|----------|
| P1-1 | 单行 22,844 字节，git diff 一行全红全绿 | 改为多行缩进，每 `<url>` 独立成块，与 Cloudflare / Atlassian / Shopify 一致 |
| P1-2 | 声明 `news` / `image` / `video` 三个未用命名空间 | 移除 `news` / `video` 两个未用命名空间；`image` 因 P0-4 已启用而保留，只留 `sitemap/0.9` + `xhtml` + `image` |
| P1-3 | 中英交错、栏目不聚合（VitePress 按去 locale 路径分组的副作用） | 稳定排序：先中文全站、后英文全站，各自按 `/` `/about/` `/features/` `/guide/` `/links/` 栏目 + 路径字母序 |
| P1-4 | 每次改动后无量化校验读数 | 新增 `scripts/check-sitemap.mjs`，输出条数 / 语言分布 / 图片条目数 / lastmod 区间 / 异常清单，退出码接入构建 |

### P2 — 可选增强（本期不做）

- **P2-1 按语言拆 sitemap index（根 `sitemap.xml` 改 `sitemapindex` → `zh.xml` + `en.xml`）并 gzip**：当前 68 条无必要，留作页面 > 1,000 或需向站长平台单独提交语言地图时的演进项。

### 明确不做

- 不加 `<priority>` / `<changefreq>`：Google 明确忽略，硬加只会制造假精确。
- 不抄 MDN 的重复 `<loc>`、不抄 Shopify 的零 `lastmod`。
- 不改 `cleanUrls` 与尾斜杠策略：现状 6 条带 `/` 与 HTML canonical 完全一致，CF Pages 已正确处理非斜杠写法。

## 五、实施方案（两条路线，推荐 A）

### 路线 A（推荐，最小侵入，复用 VitePress 扩展点）

1. **`.vitepress/config.mts` — `sitemap.transformItems`**（VitePress 1.6.4 已开放此钩子，item 结构 `SitemapItem { url, lastmod?, links?: { lang, url }[], img?: { url, title?, caption? }[] }`）：
   - 给每条 `links` 追加 `{ lang: 'x-default', url: <对应中文版 URL> }`（与 `transformHead` 同源口径，`/` 与 `/en/` 互为对应）；
   - 把 `lastmod` 归一为 `YYYY-MM-DD`（取 ISO 串前 10 位），去掉 `.000Z`；
   - `about/changelog` 与 `en/about/changelog` 改用 `.vitepress/data/` 或现有版本快照的生成时间作为 `lastmod`（使动态页信号与实际数据同步）；
   - **内容补充（按 §十精简口径）**：按 item.url 反查对应 `.md` 源码，抽取 `<GifPlayer src="..." alt="...">`、`<img src="..." alt="...">`、`![alt](src)` 中的站内 `.gif` 主演示动图（排除非 GIF、外链与 query/hash 去重），存在 `public/` 下才收录，转成绝对 URL 写入 `item.img`（仅 `url` + 单个 ≤60 字 `title`，取 alt 第一分句，去重、每页上限 8 条）；
   - 按「zh → en，栏目 → 路径」稳定排序后返回。
2. **新增 `scripts/format-sitemap.mjs`**（构建期后置，幂等）：
   - 读 `.vitepress/dist/sitemap.xml`，格式化为多行缩进（每 `<url>` 一块、每个 `<image:image>` 独立成块）；
   - 移除未使用的 `news` / `video` xmlns 声明，**保留 `image` 命名空间**（P0-4 已启用）；
   - 校验 XML 合法性与实体转义，原子写回。
3. **新增 `scripts/check-sitemap.mjs`**（构建门禁）：
   - `<loc>` 集合 ↔ 公开 md 路由集合相等（无漏 / 无多 / 无重复）；
   - 每条 `<loc>` 与对应 `.vitepress/dist/**/*.html` 的 `<link rel="canonical">` 逐字相等；
   - 每条 `<url>` 的 `xhtml:link` 集合 == 对应 HTML 的 `rel="alternate"` 集合（含 `x-default`）；
   - `<lastmod>` 存在且为合法 W3C 日期、不晚于构建日；
   - 所有 `<image:loc>` 为本域绝对 URL 且对应 `public/` 资源存在、每页 ≤ 20 条、无重复；
   - 根元素仅 `sitemap/0.9` + `xhtml` + `image` 三个命名空间，无 `news` / `video`；
   - 打印量化摘要，任一断言失败退出码 1。
4. **`package.json`**：`build` 与 `deploy` 脚本在 `vitepress build` 之后追加 `node scripts/format-sitemap.mjs && node scripts/check-sitemap.mjs`。
5. **`transformHead` 不动**（HTML 侧已是正确的 x-default 源）。

### 路线 B（备选，完全自控）

不配 `sitemap.hostname`，在构建末尾由脚本扫 `.vitepress/dist/**/*.html` 全量生成 sitemap.xml。优点：格式 / 排序 / 命名空间完全自控；缺点：要自建 HTML 解析与 cleanUrls 路由对齐逻辑，维护成本高。**仅在路线 A 受 `SitemapStream` 输出限制时采用。**

## 六、任务拆解与验收标准

| 任务 | 改动文件 | 验收读数 |
|------|----------|----------|
| T1 `x-default` + `lastmod` 归一 + 动态页时间 + 排序 + 图片内容补充 | `.vitepress/config.mts` | 68 `<url>` 各 3 条 `xhtml:link`；`x-default` 68 条；`lastmod` 无 `.000Z`；`changelog` 页 lastmod 与数据快照一致；`<image:image>` 覆盖含演示 GIF 的页面，每页 ≤ 20 条 |
| T2 多行格式化 + 精简命名空间 | `scripts/format-sitemap.mjs`（新） | 单行 → 多行；`news`/`video` xmlns 0、`image` xmlns 1；重跑一次产物字节完全一致（幂等） |
| T3 构建期一致性门禁 | `scripts/check-sitemap.mjs`（新）、`package.json` | 68 ↔ 68 路由集合相等；0 条 canonical 不符；0 条 hreflang 不符；0 重复；图片 URL 全指向现存 `public/` 资源；`npm run build` 退出码 0 |
| T4 生产复验（部署后） | 线上 `sitemap.xml` | HTTP 200 / `application/xml`；68 条 URL 全 200；URL 集合与优化前完全一致；Google Search Console / Bing / 百度站长无需重提（robots.txt 已有 Sitemap 行，历史已提交） |

**目标产物读数**：68 `<url>`、68 `<loc>`、68 `<lastmod>`、204 `<xhtml:link>`（68×3）、≥ 1 条 `<image:image>`（实际按构建产出读数）、0 `priority` / 0 `changefreq`、0 `news`/`video` 命名空间、多行可读、68 条 URL 与现状集合逐字相同。

## 七、风险与边界

- `lastmod` 宁可粗（日期）不造假（毫秒）；动态页若无法拿到可靠的数据更新时间，宁可沿用 `YYYY-MM-DD` 快照日也不要高频伪造实时时间。
- 格式化脚本必须排在 `vitepress build` 之后；幂等，且不得改动 URL 集合与 canonical。
- 不改 `cleanUrls`、不改尾斜杠、不增删公开页面。
- 图片扩展只收站内 `public/` 实际存在的 `.gif` 主演示动图，不重复写 `<image:caption>`，title 取 alt 第一分句且 ≤60 字，每页上限 8 条以控制文件体积（§十修订）。
- 部署、commit、push 按用户既有硬红线，必须明确确认后再做。

## 八、决策记录（2026-12-23 08:55 用户拍板）

1. 实施路线：**路线 A**（`transformItems` + 构建后格式化/校验脚本）。
2. `lastmod` 精度：**`YYYY-MM-DD`**。
3. 内容补充：**纳入 `<image:image>` 图片扩展**（由 P2 提升为 P0-4）。
4. P2-1 按语言拆 sitemap index + gzip：**暂不做**。

## 九、实施记录（2026-12-23）

- **改动文件（4 个）**：`.vitepress/config.mts`（仅 `sitemap` 段 + 辅助函数）、`scripts/format-sitemap.mjs`（新）、`scripts/check-sitemap.mjs`（新）、`package.json`（`build` / `deploy` 末尾接入格式化与门禁）。
- **changelog 页 `lastmod` 依据**：取 `.vitepress/data/facts.json` 的 `syncedAt`（`generate-changelog.mjs` 成功拉取 Marketplace 后同步重写，随数据更新前移且不晚于构建日；缺失时兜底 `changelog.json` mtime）。当前产物两页均为 `2026-12-20`，与磁盘快照一致。
- **构建与门禁读数**（`npm run build` 退出码 0；`node scripts/check-sitemap.mjs` 全部断言通过）：

| 指标 | 优化前（线上基线） | 优化后（本地产物） |
|------|--------------------|--------------------|
| URL 总数 | 68 | **68**（zh 34 / en 34，集合逐字相同） |
| `xhtml:link` | 136（无 `x-default`） | **204**（`x-default` 68） |
| `<image:image>` | 0 | **182**（40 页含图，138 条 GIF / 66 张不同 GIF，单页 ≤20） |
| `<lastmod>` | `.000Z` 伪毫秒 | `YYYY-MM-DD`，区间 `2026-11-01 ~ 2026-12-20` |
| 文件形态 | 1 行 / 22,844 B | **1,371 行 / 114,273 B**（多行缩进） |
| 命名空间 | 5 个（3 个未用） | 3 个（`sitemap/0.9` + `xhtml` + `image`） |
| 异常清单 | — | **0 条**（canonical 0 / hreflang 0 / lastmod 0 / image 0） |

- **幂等校验**：连跑两次 `node scripts/format-sitemap.mjs`，SHA-256 一致 `1958a9ed…4db230`。
- **部署与生产复验（2026-12-23 09:18–09:20 UTC+8，用户明确授权）**：
  - 提交 `2f83c2f`（4 个代码/脚本文件 + 计划 + 索引）；`npm run deploy` 首跑构建/门禁全过，wrangler 因非交互环境缺 `CLOUDFLARE_API_TOKEN` 退出，读取 gitignored `.cf-token` 注入后重跑成功（Pages 部署 `89f9bce4`，上传 112 文件）。
  - 部署刷新的 `.vitepress/data/` 4 个快照单独提交 `f0be288`（版本 2026.12.21，下载 2181）。
  - 线上 `https://sql-visualizer.jvtools.cn/sitemap.xml`：200 / `application/xml` / 1371 行 / 114,273 B，与 `.vitepress/dist/sitemap.xml` **逐字节一致**；68 URL / 68 lastmod / 204 `xhtml:link`（`x-default` 68）/ 182 `image:image` / 0 `priority` / 0 `changefreq` / 仅 3 命名空间；lastmod `2026-11-01 ~ 2026-12-23` 全日期格式。
  - 可达性：68 条页面 URL **68×200**；88 条去重 `<image:loc>` **88×200**；`robots.txt` 保留 Sitemap 行；抽查 `/features/mcp` 页面 canonical + 3 条 alternate 与 sitemap 一致。
  - 推送：Gitee `origin/master` 与 GitHub `github/master` 均快进到 `f0be288`，三端 HEAD 一致，工作区干净。

## 十、图片内容精简修订（2026-12-23 09:24 用户确认）

- **触发**：首版上线后用户反馈「可读性还是这么差」并附截图。截图为去标签、折叠换行的纯文本视图；定位到两重原因——① 该视图剥离 XML 标签与缩进；② 首版 `<image:image>` 182 条把 `<image:caption>` 与 `<image:title>` 写成**同一段 alt 重复两遍**（合计 47,780 B，占全文件 41.8%，114 条 >60 字、最长 165 字），且混入 44 张非 GIF（二维码 / logo / 静态图），文件从 22.8KB 膨胀到 114.3KB（5×）。
- **修订口径**（本计划 §四 P0-4、§五路线 A、§七同步更新）：
  1. 只收 `public/` 下实际存在的 `.gif` 主演示动图，二维码 / 图标 / 静态图不进；
  2. 每个 `<image:image>` 只写 `<image:loc>` + 一个 `<image:title>`，删除重复 `<image:caption>`；
  3. `title` 取 alt 第一分句（按 `；;。` 切分）并截到 ≤60 字（按解码后文本计）；
  4. 单页图片上限 20 → 8；
  5. `scripts/check-sitemap.mjs` 同步加四条断言（仅 `.gif`、无 `image:caption`、解码后 title ≤60 字、每页 ≤8），并修正 `textOf` 先解 XML 实体再量长度。
- **修订后读数**（`npm run build` 门禁全绿，format 幂等 SHA `f4932d4f…e941`）：68 URL / 204 `xhtml:link` / **92 `image:image`**（28 页含图）/ **838 行 / 51,533 B**（较首版 114,273 B 减 54.9%，较原始 22,844 B 增 125.6%）/ 0 异常。
- **部署与复验（2026-12-23 09:27 UTC+8，提交 `6f3d658`）**：Pages `2b154b5a`；线上 `sitemap.xml` 200 / 838 行 / 51,533 B，与本地产物逐字节一致；68 URL / 204 `xhtml:link`（`x-default` 68）/ 92 `image:image`（0 `caption`、83 `title` 全 ≤60 字、全 `.gif`、单页 ≤8）；68 页面 + 43 去重图片全 200；Gitee / GitHub 双端快进至 `6f3d658`，三端 HEAD 一致、工作区干净。

## 十一、对标 hub.gm.cn 与 robots.txt GEO 补充（2026-12-23 09:31 用户确认）

- **样本实测**（`https://hub.gm.cn/sitemap.xml`，2026-12-23 09:30 UTC+8）：4,147 B / 153 行 / 26 条 URL，仅声明 `xmlns=".../sitemap/0.9"`；26 条全带 `changefreq`（hourly 2 / daily 3 / weekly 21）与 `priority`（1.0×1、0.9×1、0.8×24）；20 条动态 `/t/N` 带秒级 UTC `lastmod`，6 个静态入口不带；无 hreflang、无图片扩展；排序为首页 → roadmap → 分类入口 → 动态内容倒序。
- **吸取的精华**：`robots.txt` 显式点名放行 AI 搜索/知识库爬虫（`GPTBot` / `OAI-SearchBot` / `ChatGPT-User` / `PerplexityBot` / `Perplexity-User` / `ClaudeBot` / `Claude-SearchBot` / `Claude-User` / `Google-Extended` / `Bytespider` / `Baiduspider`），并在注释里挂 `llms.txt` / `llms-full.txt`。我方这两份 llms 资产已由 `vitepress-plugin-llms` 生成（16.4K / 592.6K），此前 `public/robots.txt` 只有 4 行、未声明 GEO 入口。本轮在 `public/robots.txt` 补齐上述声明，保留原有 `User-agent: * / Allow: /` 与 `Sitemap:` 行。
- **priority / changefreq 评估结论：暂不加**。
  1. Google 官方已实读明确忽略这两个字段，仅采信一致且可验证准确的 `lastmod`，因此对主搜索与 AI 检索零收益；
  2. 样本自身分层很弱（26 条中 24 条 `priority=0.8`、21 条 `changefreq=weekly`），属于「填了但没真区分」，不值得照搬；
  3. 若后续因国内站长平台或第三方 SEO 体检工具读数需要补，建议真分层而非一刀切：首页 1.0 / 核心指南 0.9 / 功能页 0.8 / 关于与法务 0.5；`changefreq` 仅 `about/changelog` 用 `daily`、其余 `monthly`，并同步进 `scripts/check-sitemap.mjs` 断言。
- **不吸取的**：`/?category=qa` 等带查询参数的筛选页（静态文档站无可索引筛选视图，浪费抓取预算）、秒级 `lastmod`（我方已按 Google 规范日期化）、26 条体量小（站点本身小，非格式更优）。

## 十二、llms.txt / llms-full.txt 迭代优化（2026-12-23 09:31 用户确认）

- **现状基线**：`vitepress-plugin-llms` 1.13.5 生成 `llms.txt`（67 条 / 16,783 B / 73 行）与 `llms-full.txt`（67 页正文 / 606,807 B / 6,805 行）；`robots.txt` 已声明 GEO 入口。`.md` 链接实测 200 `text/markdown`（插件把 67 份 md 副本写入 dist），不是死链。
- **痛点**：① 67 条扁平目录、中英混排按标题字母序，核心入口（Quick Start / Wrapper 预览 / 日志还原 / MCP）排在中间；② 链接为相对路径 `/guide/faq.md`，不利于 AI 抓取器直接解析；③ 缺机器可读项目坐标（Marketplace 插件 ID 33633、当前版本、免费开源无遥测、MCP/全文入口）。
- **改动**：
  1. `.vitepress/config.mts` 的 `llmstxt()` 增加 `domain: 'https://sql-visualizer.jvtools.cn'`，使 `llms.txt` 与 `llms-full.txt` 内链全部绝对化；
  2. 新增 `scripts/format-llms-txt.mjs`（构建期后置、幂等）：头部补「项目坐标」6 行（插件 ID / Marketplace URL / 版本读 `.vitepress/data/plugin-version.json` / 11 个只读 MCP 工具 / `llms-full.txt` / `sitemap.xml`），把 67 条目录重排为「中文文档 / English Documentation」×「核心入口 / 功能详解 / 使用指南 / 关于与社区」共 8 组（组内核心页优先、其余按路径字母序）；断言条目无重复、无遗漏、分组全覆盖、每条链接在 dist 有对应 `.md` 产物；
  3. `package.json` 的 `build` / `deploy` 在 `check-sitemap.mjs` 之后追加 `node scripts/format-llms-txt.mjs`。
- **读数**：67 条链接一条不丢、无重复、全绝对 URL、8 个主题分组，连跑两次 SHA-256 一致 `affb4a8b…46f23c`。
- **部署与复验（2026-12-23 09:38 UTC+8）**：提交 `21a6506`（robots.txt GEO + §十一）、`8f8e5a2`（llms 优化 + §十二）、`448dcf1`（修 deploy 链漏接 format-llms-txt——首轮生产复验发现线上 llms.txt 仍是扁平目录，补接后重部署 Pages `bc744a84`）。线上复验：`robots.txt` 12 个 User-agent 组含 11 个 AI 爬虫显式放行 + Sitemap 行；`llms.txt` 107 行 / 19,830 B，与本地产物逐字节一致，8 个主题分组、67 条绝对链接；`llms-full.txt` 内 `url:` 已绝对化；`sitemap.xml` 838 行 / 51,533 B 不变。

