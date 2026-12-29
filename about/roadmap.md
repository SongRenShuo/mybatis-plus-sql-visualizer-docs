---
title: 开发路线
description: "MyBatis SQL Visualizer 的开发路线：待发版修复批次与上游跟进、规划中的第二批 ORM 支持、JPA 派生查询长尾形态、大型 Wrapper 链解析性能优化与控制台日志捕获机制吸收，暂缓 / 不立项方向及已完成能力的完整清单，可对照更新日志逐版查看。"
---

# 开发路线

插件能力的完成情况与下一步方向。逐项能力说明见[功能详解](/features/wrapper-preview)，每个版本的完整更新明细见[更新日志](./changelog)。

> 想看实时版本与构建状态，请前往[开发实时看板](/about/dev-board)；本页保留静态能力全景。

## 待发版 / 跟进中

| 方向 | 说明 |
| --- | --- |
| 待发版修复批次（FR-0065 / BB-0010） | 回滚 SQL 带引号主键匹配、MCP 省略可选参数调用失败已合入 master，CI 全绿；待下一版发行 |
| 注入文件失效 PluginException 跟进（FR-0064） | IJPL-266173 已 Fixed（PR #4769），待 JetBrains 公开 build 后复验；待上游发版 |

## 规划中

| 方向 | 说明 |
| --- | --- |
| 其他 ORM 支持第二批 | 候选 jOOQ / Jimmer / Fluent MyBatis / dbVisitor，调研矩阵已备 |
| JPA 派生查询长尾形态 | 规划中（剩余形态零星收尾） |
| 大型 Wrapper 链解析与日志渲染 | 持续性能优化，无专项里程碑与 ETA |
| 控制台日志捕获机制吸收与跨版本兼容 | 已立项，未开工；仅控制台 API 面取证与跨版本台账已闭环 |

## 暂缓 / 不立项（附重启条件）

- **MyBatis-Flex 支持**：调研结论为暂缓、不立项。两段式条件 API 与 MyBatis-Plus 单段式结构不同，条件提取器无法复用，边际成本接近新做一个并列解析器，且存在同名锚点冲突；重启条件为用户侧出现明确需求信号、Flex 生态明显增长或官方破坏性变更导致竞品 Helper 断更，或单独评估「仅做锚点提示」的轻量兜底。

## 已完成

### 预览与诊断

- Wrapper → SQL 静态解析（Lambda / 字符串 / MPJ / Kotlin / 自研 Wrapper 子类），XML 与注解动态 SQL 预览（OGNL 面板）
- 独立 SQL 预览工作台：粘贴 SQL / mapper XML / iBatis 片段即识别，格式化、填值、复制或直接执行，粘贴即出性能建议
- iBatis 2.x sqlMap 预览、参数交互与双向跳转（独立渲染链，按官方引擎保真对照）
- MBG Example 语句预览按调用点还原条件（列名与操作符自调用点反推，左栏按条件文本可填）
- 运行期拼接 SQL 填值，自研框架 `<pages>` 数据源 HQL 识别
- HQL / JPQL / JPA Criteria 预览、`.hbm.xml` 命名查询、JPA Repository 派生查询与 CRUD 写路径
- gutter 锚点左键预览、右键最近执行记录（弹框内可编辑 / 多选）
- 真实 EXPLAIN 执行计划、跨会话计划历史与跨次对比；「查看计划树」不改设置单次看结构化计划
- IN 列表超出方言硬限（Oracle 系 1000 / SQL Server 2100 / PostgreSQL 系 65535）提前告警
- 注解 SQL 当模版预览（`${ew.customSqlSegment}` 按调用处的 Wrapper 填充）、JPA Map 参数后缀算子预览
- 调用处预览图标（上一层）：iBatis DAO 调用行、经 helper 透传的 HQL、MyBatis Mapper 调用行（Service 调 Mapper 接口方法行）；配套调用处跳转图标直达 XML 语句 id，两者共用默认关闭的调用处开关，并在竞品共存让位门下照常显示
- MPJ fill 关联填充两段式渲染（5 形态）：主 SELECT 加关联表 IN 附加查询与内存回填
- JOIN 关系可视化图、SQL 性能分析建议、Wrapper 链复杂度评分
- 15 种数据库方言的分页 / upsert 渲染，方言智能推断
- 逻辑删除 / 多租户 / 动态表名 / 数据权限模拟
- DML 影响面预演、执行护栏（超时 / 无界写确认 / 全表写风险横幅）、回滚快照与回放脚本导出
- 一键诊断报告、执行前 Schema 校验与方言能力自检、复制为 AI 上下文

详见[Wrapper 预览](/features/wrapper-preview) · [XML 预览](/features/xml-preview) · [注解预览](/features/annotation-preview) · [JPA 预览](/features/jpa-preview) · [方言支持](/features/dialect-support)

### 转换与补全

- SQL → Java 反向转换（五种默认形态，多表 JOIN）
- SQL 代码补全（表列名 / 注释 / 参数名）与 Wrapper 方法链智能补全
- 实体类 / 数据库表右键生成 CRUD SQL
- 批量操作参数面板（列级勾选）
- 预览一键生成回滚 SQL，CRUD 与回滚 SQL 可移植导出
- 注入片段 `<select>` 体内 Ctrl+/ 行注释 `-- `、Ctrl+Shift+/ 块注释 `/* */`；`<select>` 体内与 `<if test>` 属性处 Ctrl+J 模板上下文 `cd`/`co`

详见[SQL → Java](/features/sql-to-java) · [代码补全](/features/code-completion) · [CRUD SQL](/features/crud-sql) · [批量操作](/features/batch-operation)

### 日志与历史

- 多框架日志捕获（Log → SQL 还原），含 ShardingSphere 双段日志与 iBatis 2.x 三行组日志
- 来源位置可选显示类名#方法名、跨通道去重折叠、风暴期追赶与丢弃计数
- 耗时显示与慢查询检测、同结构计数徽章与「疑似 N+1」行动徽章（可点开聚合视图）
- 慢查询网络归因：端点网络读数异常的慢查询改标「网络链路」徽章，不计入慢查询计数
- 精确跳转源码、调用栈弹层点击帧跳转、定时任务线程调用栈
- SQL 历史常驻页签：两级导航、收藏与钉住、正则检索、历史对比
- 三种显示模式、多选批量复制、展示与导出脱敏；右键「复制 SQL 按显示模式」支持单行 / 关键字换行 / 格式化三档复制
- 增强捕获（premain 启动即捕获，按 JDBC 接口匹配兜底）
- 日志来源身份与按启动类筛选：`showLaunchIdentityInLogList` 默认关，开启后来源前显示 `[模块#主类]`，类型弹窗可按启动类筛选

详见[SQL 日志](/features/sql-log)

### 平台与生态

- MCP Server 12 个 MCP 工具：11 个实质只读 + 1 个占位返回不支持（`sqlv_index_stats` 为 OpenIDEA 版专有）；统一 JSON 信封（`data.text` 保留旧文本、小写错误码带 `aliases`）；`explain` / `mapper_check` 响应补覆盖度字段，LightEdit 单文件也注册 MCP 工具
- SQL 分享（Markdown / HTML / 可执行 SQL）
- 设置导入导出与按项目覆盖
- Gitee 抢先体验更新通道、自更新免重启（243 除外：平台按设计否决热替换）、本地安装包目录（内网 zip 目录识别安装）
- 更新来源三态（市场 / 自定义仓库 / 未登记）、「检查更新」比对市场正式版、同 id 多副本隔离后重试
- 更新路由按来源分流：Marketplace 来源交平台自带安装器、失败回退 IDE 插件页；设置页「更新与诊断」重排三张分组卡片：「版本与更新」「本地安装包」「诊断与维护」
- 内测通道：在 IDE 自带插件页登记自定义插件仓库即可收到内测版
- 安全与更新完整性：环回 Agent 会话 token 握手、MCP 只读校验拒收 MySQL 可执行注释、HTML 报告转义、更新包 sha256 校验与 Ed25519 签名、CSV/TSV 导出公式中和
- 错误与反馈一键上报需求池

详见[MCP 工具](/features/mcp)

---

欢迎通过[需求池](/about/feedback)提交功能建议。
