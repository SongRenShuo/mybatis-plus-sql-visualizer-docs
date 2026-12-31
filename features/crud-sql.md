---
title: "根据实体类 / 表生成 INSERT 语句"
description: "根据实体类或表生成 INSERT 语句与完整 CRUD SQL——右键一键生成 SELECT / INSERT / UPDATE / DELETE 并进预览，自增主键、逻辑删除、乐观锁列对齐 MyBatis-Plus 运行时行为。"
---

# 根据实体类 / 表生成 INSERT 语句

<GifPlayer src="/demo/crud-sql.gif" alt="CRUD SQL 生成演示" />

在实体类或数据库表上右键，一键生成 SELECT / INSERT / UPDATE / DELETE 并进入预览——写 Mapper、排查数据、拼测试数据时不用手写模板 SQL。

## 触发方式

右键菜单选「生成 CRUD SQL」，三个入口：**实体类文件**（编辑器内右键，自动判定 MP 注解实体）、**项目视图实体节点**（Project 工具窗右键实体文件）、**数据库表节点**（Database 工具窗右键表节点，需 Ultimate；Community 仅实体侧可用）。

## 候选语句浮层

<GifPlayer src="/demo/d4_crud_sql_candidates.gif" alt="CRUD SQL 候选语句浮层：在 User 实体类上右键 → 生成 CRUD SQL → 浮层列出六项候选（SELECT 全表 / SELECT 按主键 / INSERT / UPDATE / DELETE / DELETE 逻辑删除）→ 选 INSERT 进入预览 → 取消勾选 password 后 INSERT 列清单从 11 列收缩到 10 列" />

触发后先弹原生浮层列出候选语句，再进入预览：

- 候选按顺序列出：SELECT（全表）、SELECT（按主键）、INSERT、UPDATE、DELETE
- 实体含 `@TableLogic` 逻辑删除字段时，实体侧入口多一个「DELETE（逻辑删除）」变体：生成 `UPDATE 表 SET 逻辑列 = 1 WHERE 主键 = ?`；删除标记值按 MP `logic-delete-value` 默认取 1，`@TableParam(delval=...)` 等自定义值可在预览里改
- 打字按摘要过滤，Enter 或双击选定，ESC 关闭；每项双行显示——加粗摘要 + 次要色等宽代码行
- 表节点以表结构真实列为准；实体侧由实体注解解析出表名与列清单

## 预览与列勾选

选定的语句进入既有预览窗口，可直接编辑、格式化、复制：

- INSERT / UPDATE 复用批量参数面板的列勾选：自增主键默认不勾，对齐 MP 运行时行为
- `@Version` 乐观锁列在 UPDATE 中自动追加到 WHERE，SET 尾写 `version = version + 1`
- 逻辑删除字段的 DELETE 语义差异由「DELETE（逻辑删除）」变体承载，物理 DELETE 原样保留

::: details 生成口径细节（何时看：表没主键，或 SQL Server / 达梦身份列）

**FieldFill 安全模拟**：实体带 `@TableField(fill = …)` 时可在参数面板勾选「FieldFill 安全模拟」，填充列给出模拟值输入，填了就以此入 SQL（普通输入框转灰），不填则不下发——**不执行你的 `MetaObjectHandler`**。

**主键定位**：UPDATE / DELETE 按主键定位；表无主键时 WHERE 降级为 `1 = 0` 占位，并在候选中提示未识别到主键，避免误生成全表语句。

**身份自增列**：SQL Server 与 DM（达梦）的身份自增列在生成的 INSERT 外自动包 `SET IDENTITY_INSERT 表 ON/OFF`，可直接回放；其他方言无需包装、产物逐字节不变（回滚快照同样携带方言与身份列信息）。

**参数行校验**：预览参数行按字段类型给出占位提示与淡色校验——数字位输入非数字、日期位输入无效日期时行尾淡色警示（仅提示不拦截），mock 值按类别生成。
:::

> 对 CRUD SQL 生成有建议或遇到问题？[直达需求反馈池](/about/feedback?category=other)
