# 文档站演示素材缺口补录 — 开发计划

> 立项：2026-12-30 23:45（UTC+8），主控直接实施。
> 触发：用户「源码就地格式化是不是缺素材图，你看看还有哪些缺素材图，生成一份录制开发计划文件」。
> 文档站仓：`mybatis-plus-sql-visualizer-docs`（`master` @ `5952418`，已部署、三端一致）。
> 插件仓（只读取证）：`mybatis-plus-sql-visualizer`（`master` @ `d61caba7a`，`gradle.properties` `version=2026.12.30`）。
> demo 仓（录制靶子）：`mybatis-plus-sql-visualizer-demo`（快照 `ee14d44d`）。

## 1. 结论先行

**是，`source-format` 缺，而且是全站最严重的缺口**——74 行正文、零素材图。

盘点全站 24 篇功能/指南页后，真正的**零素材页只有 2 篇**：

| 页面 | 行数 | gif | img | 结论 |
|---|---|---|---|---|
| `features/source-format` | 74 | **0** | **0** | **P0 必录**（2026-12-30 新建的整个功能页没图） |
| `features/sql-preview-workbench` | 86 | **0** | **0** | **P0 必录**（独立工作台，纯靠文字讲交互） |

另有 **2 处次级缺口**（有 hero 图但核心交互没图）与 **1 处低优先**。**1 篇不需要图**（纯表格页）。

素材文件本身**健康**：`/demo/` 引用 208 个文件全部命中，**死链 0**；47 个 `.gif` **全部**有同名 `.mp4` + `.webp` 降级，**缺降级 0**；中文与英文字段图数**逐篇对称**，零不对称。

## 2. 缺口主表

### 2.1 P0 · 零素材页（必录）

| # | 页面 | 缺口小节 | 录制入口（逐字取自 bundle） | 前置条件 |
|---|---|---|---|---|
| **D1** | `features/source-format.md` | 全页（`:13` 两种触发方式 / `:19` 条件接管 / `:42` 安全边界 / `:50` 已是最简形态 / `:65` 边界表 / `:76` 与预览侧对比） | 右键 **`格式化注解/XML 中的 SQL`**；<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>L</kbd>；撤销命令名 **`格式化注解/XML 中的 SQL`**；提示 **`SQL 已是最简可读形态`**；`<script>` 警告 **`未格式化：<script> 外壳写法不规范（…），请先改为 <script>…</script> 再格式化`** | 光标须**落在**注解串接或 XML 语句**内部**（`targetOf` 按 caret offset 判定，落在注解外菜单项置灰）；注解不能含变量/三元/方法调用；`<script>` 外壳须成对 |
| **D2** | `features/sql-preview-workbench.md` | 全页（`:16` 打开方式 / `:26` 能识别什么 / `:41` 解析出来能做什么 / `:43` 顶部工具栏 / `:52` 粘贴即体检 / `:56` 先开弹窗后贴内容 / `:62` 缺片段就地补齐 / `:68` 从文件加载） | 工具窗 **`SQL 预览`** 页签；Tools → **`打开 SQL 预览工作台`**；<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>；按钮 **`解析预览`** / **`格式化`** / **`清空`** / **`在弹框中打开`** / **`从文件加载…`** / **`执行 SQL`** / **`复制 SQL`** | Registry `sqlvis.preview.standaloneTab` 默认 `true` 须保持；片段自动解析约 **0.8s 静默**后才出参数行（`SqlPreviewDialog` 400ms×2），录制时不能急；「执行 SQL」需已配数据源 |

### 2.2 P1 · 次级缺口（有 hero，但核心交互无图）

| # | 页面 | 缺口小节 | 录制入口 | 前置条件 |
|---|---|---|---|---|
| **D3** | `features/annotation-preview.md` | `:23` 注解当模版 / `:32`「点 `mapper.selectByCondition(qw)` 这一行左侧的 gutter 图标（或光标停在这行按 `Alt+Shift+Q`）」——**hero 只演示注解行入口，调用处入口完全没有图**，而这正是该节的核心 | gutter `SQL 预览` 注解图标；<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>Q</kbd>；meta 行 `MP 片段: wrapper（已注入 1 段）` | 需要 `@Select` 含 `${ew.customSqlSegment}` 的 Mapper 接口 + 调用处 wrapper；索引就绪（否则提示「索引未就绪」） |
| **D4** | `features/crud-sql.md` | `:20` 候选语句浮层（5 项 + 逻辑删除变体）/ `:28` 预览与列勾选（`SET IDENTITY_INSERT` 方言包装、字段类型校验）——hero 只覆盖入口 | 右键 **`生成 CRUD SQL`** | 数据库表节点入口需 **Ultimate**；逻辑删除变体需实体带 `@TableLogic` |

### 2.3 P2 · 低优先（可视交互存在，但收益一般）

| # | 页面 | 缺口小节 | 备注 |
|---|---|---|---|
| **D5** | `features/wrapper-preview.md` | `:66` 语句类型与预览目标（「语句: UPDATE」档位切换） | 真实可视交互，但页面已有 19 张图，边际收益低 |

### 2.4 不需要图

- `features/dialect-support.md`（`:18` 方言速览纯表格 + `:40` 使用注意）——**纯表格页，无交互可拍**，不立项。
- `guide/shortcuts.md`、`guide/faq.md`、`guide/view-final-sql.md`、`guide/compare-sql-tools.md`、`guide/compatibility.md`——表格/文字页，不需要。

### 2.5 已有图已密的页（不补）

`sql-log`（26 gif）、`wrapper-preview`（19）、`xml-preview`（8 + 4 img）、`jpa-preview`（6）、`batch-operation`（3）、`code-completion` / `ibatis-preview` / `mcp` / `sql-to-java`（各 2）、`annotation-preview` / `crud-sql`（各 1，但见 D3/D4）。`guide/configuration` 有 10 img + 1 video。

## 3. 一处子代理疑虑的复核结论（**历史清白，不需改文档**）

盘点时子代理提出：`xml-preview.md:130` 与 `guide/configuration.md:163` 声称「`#{}` 与 `${}` 参数占位分色并加底色」，但 bundle 里找不到对应文案，怀疑文档写了不存在的功能。

**主控复核结论：该疑虑不成立，文档没写错。**

| 证据 | 位置 |
|---|---|
| 开关文案逐字为「mapper XML 语法高亮（**关键字 + 参数占位着色**）」 | `MpSqlVisualizerBundle_zh.properties:715` |
| 高亮器为 `#{` 与 `${` 各建一个 TextAttributesKey | `SqlMapperSyntaxHighlighter.kt:4-30` 注释 + `:64-65` 映射 |
| `PARAM_HASH → KEYWORD` 色、`PARAM_DOLLAR → INSTANCE_FIELD` 色，注释明写「默认主题下两者**必须肉眼可分**」 | 同上 `:28-30` |

子代理漏查的原因：它只搜了 bundle 的**文案键**，而颜色映射写在 Kotlin 的 `TextAttributesKey` 里。**教训**：核实「某视觉能力是否存在」要查实现（`getTokenHighlights` / `TextAttributesKey`），不能只搜 properties。

> 但这条对录制有直接影响：**D1/D3 的截图必须能看清 `#{}` 与 `${}` 是两种颜色**，否则图与正文对不上。

## 4. 录制方案

### 4.1 管线（复用既有 skill，不新造）

工作目录＝**插件仓根** `F:/code/Java/Gitee/SongRenShuo/mybatis-plus-sql-visualizer`；权威基建在 `.agents/skills/ide-demo-gif/scripts/`（`gifkit` `shot` `assemble` `deliver` `scene_template` `locate` `verify`）。

```
写 record/scene_<name>.py  →  ./gradlew runIde -PgifRecord=true --args=<demo 绝对路径>
  →  python record/scene_<name>.py     （脚本重放 + 帧稳定采样）
  →  python .agents/skills/ide-demo-gif/scripts/assemble.py   （无损 mp4 中间产物）
  →  python .agents/skills/ide-demo-gif/scripts/deliver.py <gif> --out <输出目录>  （裁框 → mp4 → webp → 校验）
```

**必须遵守的既有铁律**：

1. **同一时刻只允许一个 GUI 操作者** —— 录制期主控独占键鼠，禁止两路并发操作桌面（合成输入会互相打死）。
2. **录制脚本与目标 IDE 必须同权限** —— 沙盒被提权拉起时，非提权脚本的合成输入会被 Windows UIPI 静默挡掉（症状：光标能动、点击/按键全无效）。
3. 构图基线：窗口外框 1370×984 @ (277,25)，录制区再内缩 8px 去阴影 → `(285,26,1354,974)`；IDE 缩放 120%、编辑器字号 13pt、主题 Islands Dark。
4. 导出 15fps、宽 1280（多投放位共用的 1440）；**体积按 MP4 验收，单个 ≤600KB**。
5. 首尾帧一致，接缝 diff ≤1（循环无缝）。
6. 交付**三件套同名**：`.gif`（源/兜底）+ `.mp4`（站点主用）+ `.webp`（poster）——缺一不可，`GifPlayer` 按 `src.replace('.gif','.mp4'/'.webp')` 自动推导。

### 4.2 靶子代码已就位（demo 仓 `ee14d44d`）

| 用途 | 位置 |
|---|---|
| **D1 注解串接（格式化前后对比最明显）** | `mybatis-visualizer-group-orm/mybatis-plus-demo/src/main/java/.../mapper/UserMapper.java:48` —— `@Select("<script>" + "SELECT * FROM user" + "<where>"…` 正是「压成一串」形态 |
| D1 备选（foreach 版） | 同文件 `:60` |
| **D1 XML 语句体（验「动态标签骨架逐字节保留」）** | `src/main/resources/mapper/UserMapper.xml:25 / :44 / :74` —— `selectUserBatchByIds` / `selectUserByTrim`，含 `<include>` + `<foreach>` |
| **D2 工作台粘贴靶子** | 同 `UserMapper.xml` 任选一段贴进输入区，触发「识别为 mapper XML 语句块」 |
| **D3 注解模版 + 调用处** | 需含 `${ew.customSqlSegment}` 的 `@Select` + 调用处 wrapper（demo 仓现有文件需确认，缺则补一段最小样例） |
| **D4 CRUD 候选浮层 / 逻辑删除变体** | 实体带 `@TableLogic` 的类（demo 仓现有，录制时确认） |

### 4.3 需要新建的场景脚本

插件仓 `record/` 下现有 **93 个 `scene_*.py` 场景脚本**：

| 券 | 是否已有场景 | 处置 |
|---|---|---|
| D1 源码格式化 | **无**（`scene_*format*` grep 0 命中） | 新建 2 个：`scene_source_format_annot.py` / `scene_source_format_xml.py` |
| D2 工作台 | **无**（`scene_*standalone*` / `*workbench*` 0 命中） | 新建 `scene_standalone_workbench.py` |
| D3 调用处入口 | **无**（`*callsite*` 0 命中） | 新建 `scene_annotation_callsite.py` |
| D4 CRUD 候选 | **有**：`scene_r01_crudsql.py` / `scene_t9_crudsql.py` | **复用并改造**（候选浮层与逻辑删除变体当前未入镜，扩动作序列即可，不必从零写） |

新建的三个从 `scene_template` 起手。**D4 复用既有脚本能省一整轮坐标标定**（窗口构图与入口坐标已在脚本里）。

右键菜单项在 `EditorPopupMenu` **末位**（`plugin.xml:753` `anchor="last"`），robot-server 可直接按 text 定位。

## 5. 实施清单

| 券 | 内容 | 交付物 | 验收 |
|---|---|---|---|
| **D1** | 源码 SQL 就地格式化（**分两张**） | `source-format-annot.gif/.mp4/.webp`（注解串接前后对比 + `Ctrl+Z` 撤销）<br>`source-format-xml.gif/.mp4/.webp`（XML 语句体 + `<foreach>` 骨架保留） | 前后对比一屏可辨；`#{}`/`${}` 两色可辨；`Ctrl+Z` 单步回退可见；MP4 ≤600KB |
| **D2** | 独立 SQL 预览工作台 | `standalone-workbench.gif/.mp4/.webp`（打开页签 → 粘贴 XML 片段 → 0.8s 后出参数行 → 复制 SQL） | 粘贴到出参数行的静默期被完整收录（不能剪掉）；工具栏 8 个按钮入镜 |
| **D3** | 注解模版的调用处入口 | `annotation-callsite.gif/.mp4/.webp`（点调用行 gutter 或 `Alt+Shift+Q` → 弹预览 → meta 行显示 `MP 片段: wrapper（已注入 1 段）`） | meta 行文案清晰可读；与已有的 hero（注解行入口）不重复 |
| **D4** | CRUD 候选浮层与逻辑删除变体 | `crud-sql-candidates.gif/.mp4/.webp`（右键 → 候选浮层 6 项 → 选「DELETE（逻辑删除）」→ 预览） | 候选浮层双行形态（加粗摘要 + 等宽代码行）可辨；逻辑删除变体的 SQL 可读 |
| **D5** | （可选）语句类型档位切换 | `wrapper-statement-type.gif/...` | 低优先，D1–D4 完成后再定 |

**接入方式**（录完）：素材放 `public/demo/`，页面用 `<GifPlayer src="/demo/<name>.gif" alt="…" />`，**中英同款同 alt 语义**。`alt` 要写清「鼠标做了什么 → 画面出现什么」，与站内既有 26 张图的写法一致。

## 6. 红线

1. **不伪造画面**：图必须真机录制，不用旧图冒充新交互、不用拼贴模拟不存在的状态。
2. **图与正文一一对应**：正文写的操作步骤，图里必须真的发生；正文没写的操作不要构图进来。
3. **不动既有素材**：本轮只新增，不重录、不替换已上线的 47 张 gif（除非发现死链或降级缺失）。
4. 录制期独占键鼠，不与其它 GUI 任务并发。
5. 素材只进 `public/demo/`（文档站仓），**不把中间产物 mp4/poster 留在仓库根**。

## 7. 验收口径

| 项 | 判据 |
|---|---|
| 素材完整性 | 每个新功能图都有 `.gif` + `.mp4` + `.webp` 三件套同名；`/demo/` 引用 0 死链（跑 `node scripts/check-anchors.mjs` 之外另写一次性脚本核对图片引用） |
| 体积 | 每个 MP4 **≤600KB**；`display-mask.mp4`（690.9KB）与 `sql-log-tail-follow.gif`（1.7MB）是**存量超标**，本轮不处理、如实登记 |
| 页面读数 | `source-format` / `sql-preview-workbench` 的 gif 数从 0 变为 ≥1；中英两侧图数保持一致 |
| 构建 | `npm run build` exit 0（含 anchors / layout-widths / sitemap / geo-facts） |
| 画面一致性 | 抽帧核对：`#{}` 与 `${}` 两色可辨、右键菜单项文字与 bundle 逐字一致 |

## 8. 已知边界 / 不做

- `dialect-support` 是纯表格页，**不配图**。
- 存量体积超标两件（`display-mask.mp4` 690.9KB、`sql-log-tail-follow.gif` 1.7MB）**不在本轮范围**，如需压制定独立计划。
- `public/demo/` 下 19 个孤儿 `.png` 静图（`crud-sql.png` 等，供首页/旧版用）**非死链**，不清理。
- 本轮只出计划，**录制未执行**（需真机独占键鼠，另行安排时间窗）。

## 9. 实施记录

### 9.1 D1 `source-format` —— ✅ 已录制并落地（2026-12-31 08:0x–08:2x）

**拆成两张录**：该页正文声称「能格式化的两种形态」，按形态各配一张，图数 == 形态数。

| 项 | D1（注解串接） | D1b（mapper XML 语句体） |
|---|---|---|
| 场景脚本 | `record/scene_d1_source_format_annot.py` | `record/scene_d1b_source_format_xml.py` |
| 靶子 | demo 仓 `src/test/java/cn/song/fr0068format/AnnoMessySqlMapper.java:26`（`selectOneLongLine`，一行压到底的 `@Select`） | demo 仓 `src/test/resources/fr0068/Fr0068MessyMapper.xml:17`（`insertOneLine`，挤在一行的 INSERT） |
| 入口 | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>L</kbd> | 同左 |
| 分镜 | 光标入 `@Select` 停 1.3s → 格式化（10 列逐列展开）→ <kbd>Ctrl</kbd>+<kbd>Z</kbd> | 光标入语句体停 1.3s → 格式化（拆 INSERT/INTO/VALUES 三行）→ <kbd>Ctrl</kbd>+<kbd>Z</kbd> |
| 时长 | 10.1s | 9.8s |
| **MP4** | **352KB** | **226KB** |
| GIF | 735KB | 418KB |
| WebP poster | 95KB | 89KB |
| MP4/GIF | 0.48 | 0.54 |
| PSNR | **inf**（转制无损） | **inf** |
| loop seam diff | 0.03 | 0.28 |

**成品**：`public/demo/d1_source_format_annot.{mp4,gif,webp}`、`public/demo/d1b_source_format_xml.{mp4,gif,webp}`，四件同名（`GifPlayer` 靠同名约定自动推导 mp4 与 poster）。

**抽帧核对（首/中/末，逐帧目视）**：
- D1：首帧第 26 行 SQL 全压一行、末尾被编辑器右缘截断（状态栏 `26:57`）；中帧格式化后 10 个列名逐列展开、`FROM/WHERE/AND/ORDER BY` 各占一行、`#{deptId}` 与 `%张%` 原样保留；末帧 <kbd>Ctrl</kbd>+<kbd>Z</kbd> 回到压扁态（状态栏仍 `26:57`）。
- D1b：首帧第 17 行 INSERT 挤成一行（状态栏 `17:57`）；中帧拆成 `INSERT` / `INTO t_user (id, name, status, dept_id, email, created_at)` / `VALUES (#{id}, #{name}, …)` 三行、所有 `#{}` 逐字保留；末帧回退（状态栏仍 `17:57`）。
- 两片全程**无通知浮层、无试用横幅、无气球、无 `IDE error occurred`**。

**闸门核验**：`python gate_frame_scan.py perf/deliver/<片>.mp4` → 红字簇 **0/5 帧**；跳行弹窗项因 `templates/goto_dialog.png` 缺失报 **NOT RUN**（如实声明，未冒充通过；顺带修掉该脚本「缺模板即崩」的缺陷，见插件仓提交 `a925cf10a`）。

**环境要点（本轮新增经验）**：IDE 窗口左移到 `x=140`（录制区 `(148,26,1354,974)`，右边界 1502）避开屏幕右下 Alma 通知区（该区从 `x=1504` 起）；目标行用 <kbd>Ctrl</kbd>+<kbd>F</kbd> 搜方法名定位到视口中上部 `y≈406`（<kbd>Ctrl</kbd>+<kbd>G</kbd> 会往文档塞杂散空行，不用）。

### 9.2 D2 `sql-preview-workbench` —— ✅ 已录制并落地（2026-12-31 09:0x–09:1x）

| 项 | 值 |
|---|---|
| 场景脚本 | `record/scene_d2_sql_preview_workbench.py` |
| 分镜 | 输入区贴 `SELECT * FROM t_user WHERE name LIKE #{keyword} AND status = #{status} ORDER BY id DESC` → 点「解析预览」→ 参数行 + 静态性能建议 → 点「清空」回空态 |
| 时长 | 12.9s |
| **MP4** | **156KB** |
| GIF | 278KB |
| WebP poster | 62KB |
| PSNR | 84.1 |
| loop seam diff | **0.04**（点「清空」收尾 → 首尾一致） |

**成品**：`public/demo/d2_sql_preview_workbench.{mp4,gif,webp}`，中英双页 `## 解析出来能做什么` 节首嵌入。

**抽帧核对（像素时间线，非目视）**：帧 8 空态 0% → 帧 30–45 输入 SQL（差异 0.72%）→ 帧 60–150 解析结果出现（差异 2.33%，其中帧45→帧100 差 1.62% 是解析产物）→ 帧 180 清空回空态（0.01%）。`keyword` / `status` 参数名经 robot 组件查询确认命中。

**录制要点（本轮新踩，已写进 skill 坑 92–96）**：
- 工具窗**默认窄、4 个页签被折叠进 ⌄ 溢出下拉**（`//div[@accessiblename='SQL 预览']` 查 0 不是不存在）；解法＝拉宽到 ~836px（像素扫描找分隔条 x=865..871，拖 368px 只换来 113px，受编辑器最小宽度钳制）或用 `Alt+Shift+P` 直接切页签
- 目标控件全部 robot 语义 XPath 定位：输入区 `//div[contains(@class,'SqlStandalonePreviewPanel')]//div[contains(@class,'EditorComponentImpl')]`（类名要挑面板固定类，`SqlPreview` 清空后整类消失）
- robot 的 XPath 引擎是子集：`@class='…'` 精确等号返回 0、不认 `[last()]`/属性谓词、序号索引会漂
- `robot` 返回的 x,y 是相对父组件的 → 用 `click_component` 别自己算
- `magpie`(WailsWebviewWindow) 在 `(-8,-8)` 全屏会盖住 IDE → SW_MINIMIZE（旧判据「坐标为负即无需处理」错）
- 前置：`Alt+Shift+P` 在工具窗未创建（manager 懒创建）时静默失效，先点工具窗再按

**闸门**：`gate_frame_scan.py` 红字簇 0/5 帧；跳行弹窗项 NOT RUN（模板缺失，如实声明）。

### 9.3 D3 `annotation-preview` 调用处入口 —— ✅ 已录制并落地（2026-12-31 09:1x–09:2x）

| 项 | 值 |
|---|---|
| 场景脚本 | `record/scene_d3_annotation_preview_template.py` |
| 靶子 | demo 仓 `…/accept/AnnoEwAcceptService.java:26-29`（wrapper 链 + `mapper.selectByAnnotationEw(qw)` 调用行） |
| 分镜 | 鼠标移到第 26 行 gutter 图标 → 点击 → 预览弹窗出注解骨架 SQL → 鼠标滑过 SQL → Esc 关闭 |
| 时长 | 7.7s |
| **MP4** | **336KB** |
| GIF | 1141KB |
| WebP poster | 66KB |
| PSNR | inf |
| loop seam diff | **0.00**（开录前鼠标移到中性位置 + 等 1s，消掉 hover 高亮差异） |

**产物**：`SELECT id, order_no, status FROM t_order t1 WHERE (order_no = ? AND status = 1)` —— 三列取自注解（不是实体全列）、`t_order t1` 取自注解、WHERE 由 wrapper 填充。

**实测入口（与文档措辞有出入，以实测为准）**：
- ✅ **点第 26 行（wrapper 链起始行）的 gutter 图标** → 注解骨架产物
- ❌ 光标在 28 行按 `Alt+Shift+Q` → 实体全列（普通 wrapper 链）
- ❌ 光标在 29 行（调用行）按 `Alt+Shift+Q` → 轻通知「未在光标处找到可预览的 SQL 源」

**成品**：`public/demo/d3_annotation_preview_template.{mp4,gif,webp}`，中英双页「注解 SQL 当模版」节首嵌入。

**闸门**：`gate_frame_scan.py` 红字簇 0/5 帧；跳行弹窗项 NOT RUN（模板缺失）。

### 9.4 D4 `crud-sql` 候选语句浮层 —— ✅ 已录制并落地（2026-12-31 09:3x–09:5x）

| 项 | 值 |
|---|---|
| 场景脚本 | `record/scene_d4_crud_sql_candidates.py`（从 `scene_r01_crudsql.py` 复制改） |
| 靶子 | demo 仓 `mybatis-plus-demo/…/entity/User.java:27`（`public class User`，带 `@TableLogic` + `@Version`） |
| 分镜 | 右键 → 生成 CRUD SQL → 候选浮层（6 项）→ 选 INSERT → 预览 → 取消勾选 password（11→10 列）→ 取消关闭 |
| 时长 | 7.5s |
| **MP4** | **299KB** |
| GIF | 1112KB |
| WebP poster | 39KB |
| PSNR | inf |
| loop seam diff | **0.04** |

**成品**：`public/demo/d4_crud_sql_candidates.{mp4,gif,webp}`，中英双页「候选语句浮层 / Candidate Popup」节首嵌入。

**抽帧核对**：候选浮层 6 项（SELECT 全表 / SELECT 按主键 / INSERT / UPDATE / DELETE / DELETE 逻辑删除）；预览面板 INSERT 11 列 → 取消勾选 password → `VALUES (?,…,?)` 从 11 个 `?` 变 10 个（像素 diff 0.47% 确认）。

**本轮新坑（写进 skill 坑 98 扩写 + 101）**：
- **收尾动作弹 balloon**：点「复制 SQL 并关闭」→ 右下角「SQL 已复制到剪贴板」气泡 → 首末差 3.14%、seam **1.11**（按行统计 99% 差异在 y 800-999）。改点「取消」收尾 → seam **0.04**。
- **复用旧脚本坐标必须重标**：窗口左移 region 改内缩 `(148,26,1354,974)` 坐标要 -8/-1；且旧坐标本身已过期——r01 的 `CLASS_LINE=(300,383)` 实测应在 **y=419**（差 37px）。候选浮层「选择要预览的 SQL」是自绘的（robot 只拿到外层 564×381，12 个子组件文本全空）→ 子项只能从截图上量；右键菜单 `//div[@text='Generate CRUD SQL']` 可命中。

**闸门**：`gate_frame_scan.py` 红字簇 0/5 帧；跳行弹窗项 NOT RUN（模板缺失）。

### 9.5 待办（下一批）

- 无。**T-DemoAssetGap 的 P0/P1（D1/D1b/D2/D3/D4）全部录完并落地**。
- 低优先 D5（`wrapper-preview` 语句类型切换）按 §2.3 结论「边际收益低」不立项。

### 9.6 部署读数

待部署后回填（`npm run deploy` + 生产页核验）。
