---
title: "源码 SQL 就地格式化（注解串接 / mapper XML 语句体）"
description: "在编辑器里直接格式化 MyBatis 注解串接与 mapper XML 语句体内的 SQL——右键菜单或接管 Ctrl+Alt+L，动态标签骨架逐字节保留、占位符原文不动、单步 Ctrl+Z 回退。"
---

# 源码 SQL 就地格式化

不打开预览、不复制粘贴——光标停在 MyBatis 注解串接或 mapper XML 语句里，就地重排成可读形态，改完还在原文件。

### 两种触发方式

| 入口 | 做法 | 说明 |
|------|------|------|
| 右键菜单 | 光标落在 SQL 区域 → 右键 → **格式化注解/XML 中的 SQL** | 固定在右键菜单最末 |
| 快捷键 | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>L</kbd> | 即平台 `Reformat Code` 默认键位——光标在 SQL 区域时接管，其余位置原样交给 IDE |

<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>L</kbd> 是**条件接管**而非新键位：插件启动时把平台的 `Reformat Code` 动作换成同语义包装件，光标在可格式化的 SQL 区域就就地格式化，在别处逐字节委托原动作。键位跟随当前 keymap——Keymap 里改过 `Reformat Code` 它跟着变，插件不写死。

## 能格式化的两种形态

**注解串接**——`@Select` / `@Update` / `@Insert` / `@Delete` 等注解里的字符串拼接，从注解起点到语句结束整段重排；单值、数组（`@Select({"a", "b"})`）与 `+` 串接都认。

<GifPlayer src="/demo/d1_source_format_annot.gif" alt="注解 SQL 就地格式化：光标停在一行压到底的 @Select 注解里，按 Ctrl+Alt+L 后 10 个列名逐列展开、FROM/WHERE/ORDER BY 各占一行，再按 Ctrl+Z 一步回到压扁形态" />

**mapper XML 语句体**——`<select>` / `<insert>` / `<update>` / `<delete>` 标签内的 SQL 与 `<sql>` 片段；含 `<if>` / `<where>` / `<foreach>` 等动态标签时光标落在子标签内也认，插件向上找最近的语句标签。

<GifPlayer src="/demo/d1b_source_format_xml.gif" alt="XML 语句体就地格式化：光标停在挤成一行的 INSERT 语句体内，按 Ctrl+Alt+L 后拆成 INSERT / INTO 列清单 / VALUES 三行，所有 #{} 占位符原样保留，按 Ctrl+Z 一步回退" />

只处理光标所在的这一处，不扩散到文件里其它语句；XML 侧只替换「起始标签 `>` 到结束标签 `</` 之间」的语句体，起止标签与其属性逐字节不动。

## 安全边界

重排只动排版不动语义——前后各解析一遍比对四元指纹，对不上不写回：

- **占位符原文序列**：`#{...}` / `${...}` 花括号内逐字节比对，一个字符变了就拒写
- **折叠空白后的 SQL token 序列**：占位符摘除、空白 run 归一后比对，看「允许动的空白」有没有改掉语义
- **动态标签骨架**：`<if test="...">` 等标签的开闭结构与嵌套原样保留
- **`<trim>` / `<where>` / `<set>` 的 overrides 命中长度**：前缀后缀拼接语义不变
- **一条可撤销命令**：整次格式化是一笔 `WriteCommandAction`（命令名 `格式化注解/XML 中的 SQL`），<kbd>Ctrl</kbd>+<kbd>Z</kbd> 一步回到格式化之前

已是最简可读形态时不写文件，只提示「SQL 已是最简可读形态」，不产生空改动。

::: details 写回形态跟随原字面量（何时看：JDK 8 项目、或格式化后字符串拼接形态变了）
写回用普通字符串字面量还是 text block（`"""`），跟随格式化**之前**的首段形态：原文是普通字符串（`"..."` 拼接）就仍是普通字符串，**不会产出 text block**，JDK 8 项目不会因此编译不过；原文已是 text block 就继续用 text block；顺带清掉拼接里多余的 `+ ""` 段。格式化不替你升级语法形态，只改善排版。
:::

::: details `<script>` 外壳写法不规范时不格式化（何时看：格式化没反应，提示外壳写法不规范）
注解里的动态 SQL 用 `<script>` 包裹时外壳必须规范（成对 `<script>…</script>`）。不规范时插件直接拒绝，给出「未格式化：&lt;script&gt; 外壳写法不规范（…），请先改为 &lt;script&gt;…&lt;/script&gt; 再格式化」。壳不清楚就无法安全判断 SQL 边界，宁可不动。
:::

## 边界与不做什么

| | 说明 |
|---|---|
| 作用对象 | 编辑器源码（注解串接 / mapper XML 语句体）；不是选区粒度，只格式化光标所在的那一处语句 |
| 产物去向 | 写回源码文件；预览面板的格式化只改预览显示，不写文件 |
| 撤销 | 单步 <kbd>Ctrl</kbd>+<kbd>Z</kbd>；预览内重排不涉及文件 |
| 设置与键位 | **无新增设置**，装好即用；**不占自有键位**，未声明 `<keyboard-shortcut>`，`Ctrl+Alt+L` 是接管平台既有动作 |
| Provider 注解 | 不碰——`@SelectProvider` 一类由 Java 代码生成 SQL，源码里没有可重排的 SQL 文本 |
| 运行时拼接 | 不碰——注解里有变量、三元、静态引用或方法调用时 SQL 静态不可知，直接跳过（同预览链降级语义） |
| `<script>` 外壳 | 不支持自动修复 |

两条路径不共用代码也不互相触发：就地格式化不动预览面板，预览面板的格式化不改文件。

> 对源码 SQL 格式化有建议或遇到问题？[直达需求反馈池](/about/feedback?category=other)
