# T-BountyPayoutProofs：打款凭证脱敏上传、审核与卡墙上墙（docs 侧）

- **立项日**：2026-12-29 12:04（Asia/Shanghai）
- **触发**：用户手上有 12 月 14 日微信红包打款截图与群聊反馈截图，问「怎么回填」；拍板走方案 A（截图脱敏后人工上传 + 审核，卡片展示凭证小图），并要求「群友的昵称和头像都要打码」、随后纠正「打码太多了」，最终口径为**只打头像 + 昵称 / @提及，金额与发放文案保留**。
- **前置**：T-BountyPayoutWall（admin `51a69b8` / `8a7263a`，docs `4d06de3` / `b3fc808`）。

## 一、脱敏口径与样图

- 两张原始截图（红包详情页、群聊反馈页）均为 720×1600；生产 D1 核查 5 条已发放均发生在 `2026-12-14 14:12–14:13 CST`（`paid_method='wechat'`），与截图时间吻合。
- 打码规则：所有群友头像用不透明浅灰圆角块、所有昵称与 @提及用邻底色不透明块（彻底防还原）；**保留金额「1个红包共20.00元 / ¥20.00 已发放」「Bug悬赏兑现」、时间、插件 logo、表情包、群名、聊天正文与插件截图**。
- 裁掉系统状态栏与底部手势条后为 720×1420 PNG；经大图目视复查修掉两处昵称尾巴与半句残留，最终样图无个人信息残留。

## 二、契约（零新增 fetch）

`GET /api/v1/bounty/stats` 的 `data.publicCases` 每项新增 `proofUrl: string | null`（形如 `/api/v1/feedback/files/feed/...`，仅指向后端已审核通过的脱敏图）；旧后端或缺字段按 `null` 兜底。前端仅接受站内相对路径，拒绝外链/协议相对，绝不拼接猜测 URL。

## 三、实现

- `.vitepress/theme/components/bounty/BountyPage.vue`：`PublicCase` 补 `proofUrl`；票据虚线下方左侧新增 64×96 贴花缩略图（`object-fit: cover`、细描边轻投影、跟随 `--ui-*`），`@click.stop.prevent` 打开 `UiModal` 大图（`max-width: min(90vw,720px,100%)`、`max-height: 85vh`、`object-fit: contain`，Esc / 点遮罩 / 关闭按钮可关、关闭后焦点回缩略图）；整卡 `<a>` 跳转不受影响；`proofUrl` 为空时不渲染任何空图框。
- `.vitepress/theme/components/bounty/i18n.ts`：补齐中英文 `cases.proof.title/view/close/alt/note` 与 `cases.aria.proof`。

## 四、门禁与本地 ego 验收

- **提交**：`dc68e19`（master，本地提交，未 merge / push / 部署线上）。
- **门禁**：`npm run build` 全绿（18.97s，Pagefind 70 页 / 10700 词，sitemap 70 URL 异常 0，geo fact-* 100/100 PASS）；`node scripts/check-rich-text.mjs` 18/18 PASS。
- **Puppeteer-core + Edge 本地 dist**：168/168 PASS，0 FAIL、0 pageerror；中英 × 390/768/1440 × 浅深 24 组 0 横向溢出；缩略图 64×96 位于虚线下方不遮挡标题/印章；大图 1440 500.44×749.70 / 390 343×513.52（85vh / 90vw 边界内）；鼠标/Enter 打开、Esc/遮罩/按钮关闭均不触发整卡跳转；旧后端缺字段、显式 null、空 publicCases、非法外链 4 类兜底无图框无报错；仅 `/bounty/policy` + `/bounty/stats` 两次 API 请求。
- **本地 ego 目视**：本地 stats 夹具注入两张最终脱敏图 URL（`/api/v1/feedback/files/feed/2026-12-14/{redpacket,chat}.png`），桌面 1440 浅色/大图弹窗、手机 390 截图已发用户确认；ego 空间 `bounty payout wall preview` 保留 p2。

## 五、后续

- 用户确认后上线部署 Worker（含 0035 迁移）与 docs Pages，后台上传两张脱敏样图并人工审核，线上复验后再考虑 push。
