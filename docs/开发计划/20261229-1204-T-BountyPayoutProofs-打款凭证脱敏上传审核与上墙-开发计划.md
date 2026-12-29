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

## 五、12:21 用户反馈迭代（右侧抽屉 + 金额展示）

用户反馈「奖励发放记录 点击一下直接跳需求池页面 这个不合理，可以改成复用需求池右侧的侧边页面」与「卡片缺失金额」，并问「没转公开帖的点击会怎样」。

- **没转公开帖的情况**：`publicCases` 只取 `fb_posts` 中 `source='bounty'` 未删未隐藏的公开帖，没 `post_no` 的 BB 记录不进列表，墙上不会出现，也就没有点不开的卡片；第二期若做「自愿公开」需另配悬赏详情视图。
- **docs `8dc200c`**：整卡移除 `<a :href>` 与 `caseHref`，改 `<div role="button" tabindex="0">`，仅 `/^FR-\d{1,6}$/` 可点；复用 `FeedbackDetailDrawer.vue`（`selectedPost` + `@close` + `@open-post`），URL 保持 `/about/bounty`，Esc/×/遮罩关闭并记录恢复 `wallScrollY`；凭证缩略图 `@click.stop.prevent` 优先打开大图不触发抽屉；i18n 改「右侧打开详情」口径。
- **金额展示**：契约新增 `rewardAmount: number | null`（分，仅已发放且 >0 有值）；仅 `paidStatus==='paid' && rewardAmount>0` 时用现有 `formatMoney` 在印章旁显示金额胶囊，`no_reward`/`none`/缺字段不渲染、不出现 ¥0.00。注：现有 `formatMoney` 整数元省略 `.00`（2000 分 → `¥20`），与站内其它金额展示同口径。
- **门禁与实测**：`npm run build` 全绿（70 URL 异常 0、geo fact-* 100/100）；`check-rich-text` 18/18；puppeteer 142 PASS / 0 FAIL（抽屉 URL 不变、Esc/×/遮罩关闭滚动 delta=0、键盘 Enter/Space、凭证点击不触发抽屉、金额契约 7 组、12 组视口 0 溢出、无 pageerror）。
- 本地 ego 夹具 v3（8787）注入真实 6 条 + `rewardAmount` + 两张脱敏凭证 + 抽屉详情 mock，桌面 1440 带金额/右侧抽屉/手机 390 三张截图已发用户。

## 六、12:31 批次模型与群聊通报凭证

用户说明实际是把多个 Bug 悬赏合并成一笔发放（同一个人），问「图怎么贴更合适」，随后拍板「改」并补「官方在群里通报已发放这段也亮」。

- **生产取证**：BB-0004~0008 核定金额 `488 + 378×4 = 2000 分 = ¥20.00`，`paid_at` 相隔 6~8 秒逐个登记，与 ¥20 红包及群聊通报图吻合。
- **契约扩展**（admin `f4f031b`）：`publicCases` 新增 `proofUrls: string[]`（同批全部已审核凭证，按 id ASC）与 `proofBatch: {totalAmount, itemCount} | null`（仅批次且 `itemCount >= 2`）；`proofUrl` 批次优先取最新已审核凭证；单条凭证向后兼容。
- **docs `0e26abc`**：票据卡在凭证小图旁加「同批 N 项合并发放 · ¥20」角标（中英文 i18n、跟随深浅色 token）；大图弹窗支持多图切换（左右按钮 + `1 / 2` 计数 + 左右方向键 + 点击图片前进），单图不显示切换控件；仍不新增 fetch、不拼接猜测 URL、凭证点击不触发右侧抽屉。
- **门禁与实测**：`npm run build` 全绿（70 URL 异常 0、geo fact-* 100/100）；`check-rich-text` 18/18；puppeteer 150 PASS / 0 FAIL（12 组视口 0 溢出、角标中英文与深浅色、同批 2 凭证 1/2 切换与方向键、抽屉/金额/键盘回归、旧后端兜底、外链拒绝）。
- **本地 ego 夹具 v4**：注入真实 5 条同批金额 + 双脱敏凭证，桌面 1440 批次角标、群聊通报凭证 2/2、手机 390 三张截图已发用户；ego 空间 `bounty payout wall preview` 保留 p2。

## 七、上线部署与线上复验（12:48 用户「可以 继续完成剩下的吧」）

- **迁移**：`wrangler d1 migrations apply sql-visualizer-admin --remote` 应用 0035、0036 ✅。
- **部署**：Worker `1ab028ca-be5a-41d2-ade7-2c1fb64a8d3a`；docs Pages `5bdc4f41`（`npm run build` 全绿，70 URL 异常 0，geo fact-* 100/100）。
- **生产回填**：创建批次 `PAY-20261229-7D255BFD`（BB-0004~0008，totalAmount 2000 分，itemCount 5）；上传两张脱敏 PNG 并审核通过（proof id 1/2）。
- **线上接口复验**：`GET /api/v1/bounty/stats`（经 `https://sql-visualizer.jvtools.cn/api/v1`）6 条，5 条 paid 共享 `proofUrl` 与 `proofUrls`（2 张）、`proofBatch={totalAmount:2000,itemCount:5}`，各自 `rewardAmount` 488/378×4；FR-0062 无金额无凭证；两张图片下载 200 `image/png`。
- **线上 ego 复验**（`https://sql-visualizer.jvtools.cn/about/bounty`）：5 张「同批 5 项合并发放 · ¥20」角标、各自金额 ¥4.88 / 4×¥3.78、凭证缩略图 720×1420 加载正常；凭证大图 `1 / 2` → `2 / 2` 群聊通报切换正常；票据卡点击打开右侧抽屉、URL 保持 `/about/bounty`、详情标题匹配；手机 390 溢出 0；三张线上截图已发用户。

## 八、后续

- 未 push（待用户明确指令）。
