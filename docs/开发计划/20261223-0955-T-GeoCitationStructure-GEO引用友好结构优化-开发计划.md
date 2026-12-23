# T-GeoCitationStructure：GEO 引用友好结构优化（开发计划）

- **立项**：2026-12-23 09:55（UTC+8）
- **来源**：T-SitemapOptimization §十二 之后的 SEO/GEO 增量评估中，P1-2 是唯一会实质改动页面正文的一项，按用户要求单独立项、先做设计走查与改前/改后效果对比，确认后再实施。
- **状态**：**已实施并部署、生产复验通过、双端推送（2026-12-23；提交 `5fe8c8b` / `0297c9a` / `5a7b492` / `c8b0e81` / `8afdbed` / `e0b1c34`）**
- **范围**：核心可引用页（首批 2 页 × 中英 = 4 个文件试点，验收后扩到 5 页）：

| 页面 | 试点角色 | 现状 |
|------|----------|------|
| `/guide/faq`、`/en/guide/faq` | **A 类：问答页**（无首屏 GIF） | H1 后直接进 30+ 个 `##` 问答，首屏第一眼是问题列表，没有「一句话总览」；正文已有 `FAQPage` JSON-LD |
| `/features/wrapper-preview`、`/en/features/wrapper-preview` | **B 类：功能页**（H1 后即首屏 GIF） | H1 → `<GifPlayer>` →  introductory 段落 → `## 触发方式`；硬事实（不启动项目、15 方言、Alt+Shift+Q）散落在段落与表格中 |
| 后续扩展：`/guide/compatibility`、`/features/sql-log`、`/features/mcp` | 验收后第二批 | 同上口径 |

## 一、设计目标与约束

1. **答案先行（Answer-first）**：在核心页给 AI 答案引擎与急着找结论的读者一条可独立引用的「元信息带」，每条只放硬事实（版本、门槛、价格、能力数、触发方式、官方源），不复制正文长段。
2. **稳定锚点**：元信息带容器与每条事实带语义化 `id`（如 `#facts`、`#fact-ide`、`#fact-pricing`），便于深链引用与后续内容更新时保持 URL 稳定。
3. **正文零删改**：只插入元信息带，不改任何既有段落、GIF、表格、frontmatter 或 JSON-LD，避免破坏已验证的 sitemap / llms / 站内链接。
4. **视觉克制**：无底色、无边框、无标题，蓝点 + 小字挂在 H1 下，不遮挡侧栏、不把首屏 GIF 挤出视口；窄屏自动换行。
5. **中英同步**：同一页中英同时上，字段与锚点一一对应，不造成双语内容漂移。

## 二、设计走查决策（2026-12-23 10:12 用户拍板）

走查过四版真实页面截图（原灰底事实卡、方案 A 元信息带、方案 B 同容器、方案 C 右侧栏），原灰底块因「H1 左对齐 + 居中大 H2」版式对峙显得悬空突兀；最终定稿 **方案 A：H1 下紧凑元信息带**。

- **形态**：无底色、无边框、无标题，紧跟 H1 的一行小字（蓝点 + 硬事实短句，`flex-wrap` 自动换行），视觉上是 H1 的副标题带，不是独立块。
- **位置**：A 类问答页 H1 后；B 类功能页首屏 GIF 后（或 H1 后，按页面版式保持首屏动图零下推）。
- **留白修正（关键）**：主题 `.vitepress/theme/style.css` 有 `.vp-doc h1 + h2 { margin-top: 32px !important; }`，插入元信息带后相邻选择器失配，首个 H2 会退回 `100px !important` 造成大留白。必须补 `.vp-doc h1 + .geo-facts + h2 { margin-top: 32px !important; }`，使 FAQ 首问与 H1 间距保持改前原值。

## 三、元信息带内容草案（试点 2 页）

### `/guide/faq`（A 类，H1 后）
- `IntelliJ IDEA 2024.3+` `#fact-ide`
- `免费开源 · 无遥测` `#fact-pricing`
- `15 种方言` `#fact-dialects`
- `11 个只读 MCP 工具` `#fact-mcp`
- `Marketplace ID 33633` `#fact-marketplace`

### `/features/wrapper-preview`（B 类，首屏 GIF 后）
- `静态解析 Wrapper 链，无需启动项目/连库` `#fact-static`
- `gutter 图标 / Convert to SQL / Alt+Shift+Q` `#fact-trigger`
- `Lambda 与字符串版 Wrapper` `#fact-scope`
- `15 种方言分页` `#fact-dialects`

元信息带中的数值与 `.vitepress/config.mts` 的 `siteDescription`、各页正文保持一致；**不写任何正文里没有的断言**。

## 四、实现方式（定稿）

- 新增 `.vitepress/theme/components/GeoFacts.vue`（纯展示组件，接收 `facts: { id, text }[]`，根元素 `id="facts"`、`class="geo-facts"`，每条事实 `<span :id="fact.id">` 带蓝点），样式在 `<style scoped>` 或用 `.vp-doc .geo-facts` 写在 `.vitepress/theme/style.css`，并补 `.vp-doc h1 + .geo-facts + h2 { margin-top: 32px !important; }`。
- 试点 4 个 md 插入 `<GeoFacts ... />`（A 类 H1 后，B 类 GIF 后），中英文案一一对应。
- 构建期轻量断言：试点页 HTML 中 `#facts` 与全部 `fact-*` 锚点存在、无重复。
- 视觉走查：本地 `npm run dev` + 桌面 1440 / 平板 1024 / 手机 390 三档截图，对比改前/改后首屏与滚动位置，确认无布局位移、无动图下推（B 类）。

## 五、验收标准

| 项 | 读数 |
|----|------|
| 试点页 | 4 个（faq / wrapper-preview × 中英），正文既有段落/GIF/表格改动 0 |
| 事实卡锚点 | 每页 `#facts` + 4~5 个 `fact-*`，全站锚点无重复 |
| 首屏影响 | A 类 FAQ 首个 H2 与 H1 间距维持改前 **32px**（不再退回 100px）；B 类 Wrapper 首屏 GIF 位置 y 坐标与改前**完全一致** |
| 门禁 | `npm run build` 退出码 0；sitemap 68 URL / 204 `xhtml:link` / 92 image / 0 异常；llms.txt 67 条 / 8 分组不变 |
| 视觉 | 1440 / 1024 / 390 三档走查通过，无横向滚动、无文字溢出 |

## 六、风险与边界

- 元信息带与正文可能有轻微信息重复，刻意控制在「硬事实」范围，不写营销形容词。
- 不新增 `FAQPage` / `HowTo` 富摘要（FAQ 页已有 4 处 `FAQPage`、2 处 `HowTo` 为历史既有，本轮不增不删）；不加 `aggregateRating` 等虚构评分。
- commit / push / 部署一律等用户明确指示。

## 七、实施记录（2026-12-23）

- **改动文件**：新增 `.vitepress/theme/components/GeoFacts.vue`、`scripts/check-geo-facts.mjs`；改 `.vitepress/theme/style.css`（补 `.vp-doc h1 + .geo-facts + h2 { margin-top: 32px !important; }`）、4 个试点 md、`package.json`（build / deploy 在 `format-llms-txt.mjs` 后接入 `check-geo-facts.mjs`）。既有正文 / GIF / 表格 / frontmatter / JSON-LD 零改动。
- **构建读数**（`npm run build` 退出码 0）：sitemap 68 URL / 204 `xhtml:link` / 92 image / 0 异常（838 行 / 51,533 B）；llms.txt 67 条 / 8 分组不变；`check-geo-facts` 71 HTML / 1,341 id / 同页重复 0 / 4 试点页命中 4 / `fact-*` 18/18 / PASS；Pagefind 68 pages / 10,218 words。
- **视觉读数**（puppeteer-core + Chrome，1440×900 / 390×844）：`/guide/faq` 首个 H2 `margin-top` 两档均 **32px**（未退回 100px）；1440 下 `#facts` 单行 5 条、高 19px、无背景无边框、12px 字 + 5px `#2e6ae0` 蓝点；390 下换 3 行、无横向滚动；`/features/wrapper-preview` 首屏 GIF y 坐标 1440=152px、390=128px，与改前**完全一致（delta 0）**；英文两页同样无溢出。
- **后续**：试点 4 页的 commit / push / 部署已并入 §八 扩面批次统一交付。

## 八、受控扩面实施记录（2026-12-23，用户拍板）

按「单一数据源 + 受控扩面到 24 个核心可引用页」定稿实施，**不铺满 68 页**，首页 `/`、`/en/`、`/about/*`、`/links/*`、feedback/bounty 等应用页均不覆盖。

- **单一数据源**：新增 `.vitepress/data/geo-facts.mjs`，顶部集中定义 `IDE` / `FREE` / `DIALECTS` / `MCP` / `MARKETPLACE` 等共享常量（含英文对应值），导出 `GEO_FACTS`（24 路由 → 每页 3~5 条 `{ id, text }`，共 **100 条 fact-***，每页 id 唯一）；12 组 × 中英 = 24 页，全部断言可在对应页正文找到依据。试点 4 页文案与锚点 id 原样保留。
- **组件改造**：`.vitepress/theme/components/GeoFacts.vue` 改用 `useRoute()`（SSR 安全）按 `route.data.relativePath` 优先、兼容 `route.path` 尾斜杠查 `GEO_FACTS`，无映射时 `v-if` 渲染空（不产生 `#facts` 节点）；`facts` prop 兼容忽略；视觉与锚点结构及 `<style scoped>` 不变。
- **24 个 md**：试点 4 页移除本地 `facts` 数组、改 `<GeoFacts />`；其余 20 页仅加 `<script setup>` 导入组件 + `<GeoFacts />` 一行。A 类（6 组 guide × 中英）紧跟 H1；B 类（6 组 features × 中英）有首屏 GIF 的紧跟首屏 GIF 块后、介绍段落前（sql-log 两段连排 GIF 均零下推），无首屏 GIF 的紧跟 H1。既有段落、GIF、表格、frontmatter、JSON-LD 零改动。
- **门禁改造**：`scripts/check-geo-facts.mjs` 从单一数据源导入 `GEO_FACTS` 作为期望集，逐页断言 `#facts` 与 `fact-*` 数量/id/文本一致、同页 id 无重复、非映射页无 `#facts` / `fact-*` 锚点。
- **构建读数**（`npm run build` 退出码 **0**）：sitemap 68 URL（zh 34 / en 34）/ 204 `xhtml:link`（x-default 68）/ 92 image / 0 异常（838 行 / 51,533 B）；llms.txt 67 条 / 8 分组不变，llms-full.txt 67 文件；Pagefind 68 pages / 10,222 words；`check-geo-facts` **71 HTML / 1,443 id / 同页重复 0 / 映射页 24 个全命中 / `fact-*` 100/100 / PASS**。
- **视觉读数**（puppeteer-core + Chrome，`vitepress preview --port 4173`，1440×900 与 390×844 两档，24 个映射页 + 5 个非映射页全扫）：错误 **0**；`#facts` 背景 `rgba(0,0,0,0)`、边框 `0px`、字号 12px、蓝点 `rgb(46,106,224)` 5×5px；映射页两档均无横向滚动；非映射页 0 个 `#facts`。`/guide/compatibility` 与 `/guide/faq`（中英）H1 紧接 H2 的首个 H2 `margin-top` 两档均 **32px**；H1 与首个 H2 之间有介绍段落的页面维持改前原值 100px（`.vp-doc h1 + h2` 本就未命中，未引入新留白）。首屏 GIF 页（wrapper-preview / sql-log / xml-preview 中英）GIF y 坐标 1440=152px、移除 `#facts` 前后 **delta 0**；抽查 `/guide/getting-started`、`/features/mcp`、`/en/features/dialect-support` 事实数分别为 4/4/4，无灰底无边框无溢出。
- **部署与生产复验（2026-12-23 10:43 UTC+8，用户明确授权）**：
  - 提交 `c8b0e81`（29 文件：单一数据源、组件、24 md、门禁、两份文档）；首跑 `npm run deploy` 因本地 `vitepress preview` 占住 `.vitepress/dist/guide` 触发 Windows `ENOTEMPTY`，停掉预览后重跑成功（Pages `42c5578f`，上传 164 文件）。
  - 线上 `sitemap.xml`（838 行 / 51,533 B）、`llms.txt`（107 行 / 19,830 B）、`robots.txt`（708 B）与本地产物逐字节一致。
  - 24 映射页线上逐页复核：`fact-*` 共 **100/100**、24/24 页数量与配置一致、id 无重复、每页 `og:title` 存在、`og:url == canonical`、ld+json 4~5 块，异常 0；68 页面 URL **68×200**；43 去重图片 URL **43×200**。
  - 推送：Gitee `origin/master` 与 GitHub `github/master` 均快进至 `c8b0e81`，三端 HEAD 一致，工作区干净；本地 preview 进程已停止。

## 九、顶部留白同类问题全站修正（2026-12-23 10:46 用户反馈）

- **现象**：用户指出 `/guide/getting-started` 等页面「H1 → 副标题/元信息带 → 首个 H2」之间留白过大。全站扫描发现多数页面首个 H2 的 `margin-top` 为 **100px**，只有 FAQ / compatibility 两页因 `.vp-doc h1 + .geo-facts + h2` 补丁为 32px。
- **根因**：主题 `.vp-doc h2 { margin-top: 100px !important }` 本意是区块间大呼吸，配 `.vp-doc h1 + h2 { margin-top: 32px !important }` 让页首首个 H2 紧跟标题；但只要 H1 与首个 H2 之间插入了介绍段落、`<GeoFacts />` 或 `<GifPlayer>`，相邻选择器 `h1 + h2` 就失配，首个 H2 退回 100px。
- **修正**：`.vitepress/theme/style.css` 把 `.vp-doc h1 + h2` 与 `.vp-doc h1 + .geo-facts + h2` 两条合并为通用规则 `.vp-doc h2:first-of-type { margin-top: 32px !important; }`，一次覆盖所有「H1 与首个 H2 之间有任意元素」的情况，无需逐页打补丁。
- **验证**（`npm run build` 退出码 0，全站 68 页 puppeteer 扫描）：58 个含 H2 的页面首个 H2 `margin-top` **全部为 32px**，异常 0，横向溢出 0；`/guide/getting-started` 的 H1→H2 视觉间距由 172px 降到 104px（含副标题 + 4 条元信息带 + 32px 上边距），截图已发用户。sitemap / llms / geo-facts 门禁全绿不变。
- **部署与生产复验（2026-12-23 10:50 UTC+8）**：提交 `e0b1c34`；Pages `4ae07ba8`（上传 109 文件）；线上 `sitemap.xml` / `llms.txt` / `robots.txt` 与本地产物逐字节一致；线上抽查 11 个代表页（含 getting-started / faq / compatibility / configuration / offline / wrapper-preview / mcp / sql-log / xml-preview / dialect-support / about/roadmap）首个 H2 `margin-top` 全为 **32px**、横向溢出 0；Gitee / GitHub 双端快进至 `e0b1c34`，三端 HEAD 一致。
