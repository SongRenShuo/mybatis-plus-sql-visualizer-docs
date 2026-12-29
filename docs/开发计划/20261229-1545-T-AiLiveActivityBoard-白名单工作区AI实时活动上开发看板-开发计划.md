# T-AiLiveActivityBoard：白名单工作区 AI 实时活动上开发看板

- **立项日**：2026-12-29 15:45（Asia/Shanghai）
- **触发**：用户 2026-12-29 15:44「这不是我想要的 我想要的是目前的功能基础上 新增下我的ai正在干什么 例如alma 但是只能在我规定的几个工作区内的才能上报」；15:45 拍板白名单 5 个工作区、公开只展示「中性状态 + 工作区代号」（任务原文/标题仅后台可见）。
- **状态**：🔵 已立项 · 待实施。本计划**取代** `20261229-1505-T-AutomationBoardSignals` 的「自动化聚合计数」展示方案（那份需求分析与立项保留为背景，但其 5 个计数候选不再作为本次实施目标）。

## 一、需求与边界

在**现有官网 `/about/dev-board` 与管理后台 `/dev-board` 功能基础上**，新增一块「我的 AI 正在干什么」实时状态，数据源为本机 Alma，且**严格只上报用户白名单内的 5 个工作区**；其余工作区信息不采集、不落盘、不上传。

**白名单工作区（采集端 + 服务端双重校验，路径规范化后精确匹配）**：

| 代号 | Alma 项目 / 绝对路径 |
|---|---|
| `main-plugin` | `mybatis-plus-sql-visualizer` · `F:/code/Java/Gitee/SongRenShuo/mybatis-plus-sql-visualizer` |
| `admin` | `sql-visualizer-admin` · `F:/code/Java/Gitee/SongRenShuo/sql-visualizer-admin` |
| `docs` | `mybatis-plus-sql-visualizer-docs` · `F:/code/Java/Gitee/SongRenShuo/mybatis-plus-sql-visualizer-docs` |
| `jvtools-home` | `jvtools-home` · `F:/code/Java/Gitee/SongRenShuo/jvtools-home` |
| `openidea-port` | `openidea-mybatis-plus-sql-visualizer` · `F:/code/Java/Gitee/SongRenShuo/openidea-mybatis-plus-sql-visualizer` |

白名单配置放 `.local/ai-activity/workspaces.json`（gitignore，不进仓库、不进公开载荷）；用户增删工作区只改这个文件，不改代码。

## 二、现状取证（Alma 本地数据源，只读实测）

- `alma project list`：12 个项目，含项目名与绝对路径，可建立 `projectId → path` 映射；
- `alma threads --json`：会话元数据，`projectId` 可将活动归属到具体工作区；
- `alma subagent list --json`：子智能体 `id / description / agentName / state / parentThreadId / startedAt / lastActivityAt`；
- `alma status`：当前会话与项目；
- 归属链：`subagent.parentThreadId → thread.projectId → project.path → 白名单代号`；非白名单一律丢弃。

## 三、契约（三端逐字对齐）

```
AiActivityState = 'running' | 'idle' | 'offline'
AiActivityActivity = '代码实施中' | '调研中' | '界面验收中' | '文档整理中' | '空闲' | '暂未上报'
AiActivityItem = {
  workspace: 'main-plugin' | 'admin' | 'docs' | 'jvtools-home' | 'openidea-port';
  state: AiActivityState;
  activity: AiActivityActivity;    // 固定中性枚举，绝不回显任务标题原文
  updatedAt: string;               // ISO
  agentCount?: number;             // 活动子智能体数（纯数字）
  detail?: string;                 // 仅 AdminBoard：脱敏后任务一句话
}

POST /api/v1/admin/dev-board/ai-activity   // admin JWT 鉴权
  body: { items: AiActivityItem[] }
  → 服务端按 workspaces.json 同构白名单再次过滤（防绕过），同内容跳过写 KV，
    仅写单 key `dev-board:ai-activity`；失败保留上次数据、不置整页 stale。

PublicBoard.aiActivity?: AiActivityItem[]   // 仅 workspace / state / activity / updatedAt / agentCount，绝不含 detail
AdminBoard.aiActivity?: AiActivityItem[]    // 含 detail（脱敏后）
```

**公开侧红线**：只出现工作区代号 + 固定中性枚举 + 时间 + 纯数字；**绝不出现**工作区绝对路径、`T-`/`SEC-`/`FR-`/`BB-`/`IJPL-` 编号、分支名、commit、任务标题原文、对话内容、prompt、凭据、金额、邮箱、内网 IP。`isSafePublicText` 与 `FORBIDDEN_PUBLIC_GREP` 同步补 `FR-\d|BB-\d|IJPL-|@|¥|元|收款|订单号`。

**后台侧**：`detail` 仅展示脱敏后的一句话（去除内部编号/分支/commit/路径/凭据），供运营排障，不提升到公开白名单。

## 四、采集端与上报节流（守住 KV 免费额度）

- 采集器零依赖脚本（Node 或 Python），放 `.local/ai-activity/`（gitignore）；从 `alma` CLI 只读采集，路径白名单过滤在**进程内最先执行**，非白名单数据不进任何变量/日志/网络包；
- `workspace ∈ 白名单` 才映射到代号与中性 `activity`（由 `agentName` / 描述中的固定关键词归入四类中性枚举，不回显原文）；超过 10 分钟无活动自动转 `idle`，从未上报转 `offline`；
- 采集间隔 60s，**仅当公开摘要（代号+状态+活动+数量）变化时**才 `POST` 上报；Worker 收到后比对新旧 JSON，相同则跳过 KV 写（稳态 KV 写入接近 0，不触发 50% 额度提醒）；
- 上报认证读 `.local/.admin-pwd` 登录拿 Bearer（不打印密码/token），走本地代理仅作用于命令级；上报失败退避重试 ≤2 次，不影响 Alma 本身；
- 采集器提供 `--once`（手工跑一轮）与 `--self-test`（合成夹具断言「白名单外 0 上报」「脱敏 0 泄漏」）。

## 五、展示方案（基于现有看板）

- **官网 `/about/dev-board`**：在 CI 区块与版本发布流之间增「AI 正在做什么」紧凑条带，按 5 个白名单代号列出当前状态（如 `主仓 · 代码实施中 · 2 个子任务 · 3 分钟前`）；无上报则整块隐藏或显示「暂无上报」；每项是中性详情抽屉（口径说明，无任务原文）；中英双语、明暗跟随、390/768/1440 0 溢出。
- **管理后台 `/dev-board`**：新增「AI 活动上报」卡片，展示工作区代号、中性状态、脱敏 `detail`、上报时间、采集器心跳与上报失败诊断；沿用现有 1px 细线低饱和视觉，手机端不溢出。

## 六、统一门禁与验收清单

| 端 | 门禁 |
|---|---|
| `sql-visualizer-admin` | 五门禁（`typecheck` / `typecheck:tests` / `lint` / `test` / `check:doc`）全绿；新增「白名单二次过滤」「同内容跳过 KV 写」「公开载荷无 detail/路径/编号/金额/邮箱」「429/失败保留上次」用例；反向探针恰红、恢复回绿 |
| `mybatis-plus-sql-visualizer-docs` | `npm run build`（70 URL 异常 0 / geo 100/100）；中英 390/768/1440 六视口 0 溢出 |
| 采集端 | `--self-test` 全绿（白名单外 0 上报、脱敏 0 泄漏、去抖仅变化时上报） |
| 线上复验 | 公开 `aiActivity` 只含代号/中性枚举/时间/数字、禁用词 0、`stale=false`；后台可见脱敏 detail；5 分钟 cron + 采集器上报后双方读数一致；ego 截图目视确认桌面 1440 与手机 390 |

## 七、边界红线

- **绝不采集白名单外工作区**（包括 GMSSH、coolrequest-vip、cyzc-*、Default 等）；
- 绝不上传对话内容、prompt、代码 diff、任务标题原文、内部编号、分支/commit/凭据/金额/邮箱；
- 公开开关、发版、外部发布动作仍人工；不新增付费 Cloudflare 资源，不突破 KV 免费额度；
- 采集器只在用户本机运行、不上云、不常驻后台守护进程（由用户决定何时启动/定时任务）。

## 八、实施与上线复验读数

- **实施 lane / commit**（四路并行 + 两轮加厚）：
  - 基础版：`lane-ai-activity-api`（`5d6fbf6` 后端上报接口 + 公开/后台契约）、`lane-ai-activity-ui`（`12b936f` 管理台运营卡片）、`lane-ai-activity-collector`（`acf4378` 本机 Alma 白名单采集器）、`lane-ai-activity-docs`（`cff6a19` 官网条带），合流 admin `3f8985e` / docs `cff6a19`。
  - 加厚版（用户 16:24 反馈内容少、16:29 追加「依赖图不要动」）：`lane-ai-rich-api`（`245aff2` 契约新增 `roles/startedAt/recent/task`，合流 admin `9ec9de1`）、`lane-ai-rich-ui`（`c7c5366` 条带加厚/详情抽屉，合流 docs `93876ec`）；docs 重排 `1dcca2f`（AI 顶部 → 当前在研 → 构建与检查合并 → 版本发布流，`buildTitle` 中英 + `db-build-gap`）；采集器修复 `3f73dd8`（curl config `method`→`request`、`-w` 补 `\n` 分隔符、idle `updatedAt` 取本轮检查时间）、`dc4b8ef`（无运行中子智能体时按「活跃主线程」兜底为 running，线程标题脱敏成 task，按关键词首次出现位置归类活动）。
- **门禁与反向探针**：admin 117 文件 1301 例五门禁全绿、`vue-tsc` build 通过；采集器 `--self-test` 13/13（白名单外泄漏 0、脱敏泄漏 0、去抖 2/3 发包）、vitest 16/16；docs build 70 URL 异常 0 / geo 100/100。
- **部署**：Worker `e4703244`、docs Pages `2222a2ad`（CSS `style.CvBi2lXk.css`）、管理台 Pages `b4bbdda4`。
- **线上公开载荷与视口**：`aiActivity` 5 项（`main-plugin` running/代码实施中/task「项目开发实时看板调研与开发计划」/1 个子任务，其余 4 个 offline/暂未上报）、无 `detail`、禁用词 0；官网 ego 实测顺序 `AI 正在做什么 → 当前在研 → 构建与检查（合并图+流水线）→ 版本发布流`，5 张卡，0 溢出；本机常驻采集器（默认 300s + 15min 心跳 + 活跃主线程自动继承 + 标签/路径防误报）运行中。
- **并行多智能体迭代（19:20–19:40）**：契约新增白名单 `tasks: string[]`（≤3 条脱敏短句，保留 `task` 兼容，超量整条丢弃、过期清空）；卡片仅显示最新一条单行任务 + `N 项并行` 角标，详情抽屉用编号 `1/2/3` 列出全部并行任务；管理台同步并行清单。self-test 13/13、admin 门禁全绿、vitest 采集器 23/23，1440 浅/深 + 390 本地截图 0 溢出。
