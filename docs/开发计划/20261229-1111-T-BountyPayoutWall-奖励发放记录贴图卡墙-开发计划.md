# T-BountyPayoutWall：奖励发放记录贴图卡墙（Bug 反馈奖励发放展示，docs 侧）

- **立项日**：2026-12-29 11:11（Asia/Shanghai）
- **触发**：2026-12-29 03:09（UTC）用户纠正「打赏贴图墙」指的是 **Bug 反馈的奖励发放展示墙**（非赞助鸣谢墙），03:11（UTC）拍板按推荐做「奖励发放记录贴图卡墙」，并要求改完后先用本地 ego 看效果。
- **前置**：T-BountyPublicCases（admin `3af3d18` / `51a69b8`，docs `61d0d10` / `503ae9b`）。

## 一、取证

- 生产 D1 只读核查：`fb_posts` 中 `source='bounty' AND is_deleted=0` 共 6 条；关联 `bb_submissions` 中 5 条 `status=4`（已发放，`paid_at` 月份均 `2026-12`，对应 BB-0004~0008 / FR-0056~0060），1 条 `status=8`（已通过·本轮无奖励，BB-0009 / FR-0062）。`bb_submissions` 敏感计数 0。
- 一期开发计划明确不做公开悬赏列表/致谢墙（隐私与漏洞细节），公开白名单至今不含 `reward_amount` / `paid_ref` / `paid_method` / `paid_by` / `reporter_email` / `internal_note`。
- 判定：**不做转账截图墙**（截图必然泄露收款人昵称、账号、交易单号、金额，且易引发金额对拍）；做自绘票据/勋章贴图卡墙，说服力不减、隐私增量 0。

## 二、契约（零新增接口）

`GET /api/v1/bounty/stats` 的 `data.publicCases` 每项在 T-BountyPublicCases 的 7 字段基础上新增：
- `paidStatus`: `'paid' | 'no_reward' | 'none'`（已发放 / 已通过·本轮无奖励 / 其它；多条关联按 `paid > no_reward > none` 聚合，不产生重复行）
- `paidMonth`: `string | null`（仅 `paid` 且有 `paid_at` 时为 `YYYY-MM`，否则 `null`）

前端缺字段按 `paidStatus='none'`、`paidMonth=null` 兜底。

## 三、实现

- `.vitepress/theme/components/bounty/BountyPage.vue`：把「已公开案例」区块升级为「奖励发放记录」票据卡墙，仍复用 `loadStats()` 已请求的 `/bounty/stats`（零新增 fetch）；纯 CSS/SVG 自绘票根（等宽编号条、虚线撕口、半圆缺口、票根图标），右下角 -3° 斜盖印章区分三态，`paid && paidMonth` 显示「YYYY-MM 发放」；全量跟随 `--ui-*` 与 VitePress 深浅色；整卡 `<a>` 可点击跳 `${prefix}/about/feedback?postNo=`，键盘可达；不展示金额/收款人/单号/邮箱/内部备注。
- `.vitepress/theme/components/bounty/i18n.ts`：补齐中英文区块标题/副标题、三态印章、发放月份格式、需求帖状态本地化与链接 aria 文案（英文页不混中文，仅后端帖子标题保留原文）。

## 四、门禁与本地 ego 验收

- **提交**：`4d06de3`（master，本地提交，未 merge / push / 部署线上）。
- **门禁**：`npm run build` 全绿（Pagefind 70 页 / 10700 词，sitemap 70 URL 异常 0，geo fact-* 100/100 PASS）；`node scripts/check-rich-text.mjs` 18/18 PASS；`git diff --check` 无告警。
- **Puppeteer-core + Edge 本地 dist**：123 PASS / 0 FAIL、无 pageerror；中英 × 390/768/1440 × 浅深 24 组 0 横向溢出（网格 1/2/3 列）；三态印章 5×已发放 + 1×无奖励、5 条显示 2026-12 发放；点击跳 `/about/feedback?postNo=FR-0062`（en 带 `/en`）；键盘 Tab focus-visible 2px；仅 `/bounty/policy` + `/bounty/stats` 两次请求；空 `publicCases` 隐藏区块；旧后端缺字段全兜底「已公开」。
- **本地 ego 目视**：起 `FEEDBACK_API_TARGET=http://127.0.0.1:8787 npx vitepress dev --host 127.0.0.1 --port 5173`，用生产 D1 真实 6 条 + 新契约构造本地 stats 夹具，桌面 1440 浅/深与手机 390 三张截图已发用户确认；ego 空间 `bounty payout wall preview` 保留 p2 供用户查看。

## 五、后续

- 用户确认视觉效果后再部署 Worker + docs Pages 并线上复验；push 仍需用户明确指令。
- 「自愿晒单投稿」未做，若日后需要单独立项，绝不默认贴转账截图。
