/**
 * 首页全部文案的唯一数据源（中英双语）。
 *
 * 背景：英文首页原本是 `layout: home` + VitePress 默认 hero + EnHomeFeatures +
 * EnFeatureMatrix 的另一套实现，与中文的 CoolHome 九组件树结构完全不同，两边的
 * 区块、卡片主题、带图模块都对不上。现在英文首页改挂同一棵 CoolHome 组件树，
 * 差异只留在文案层，所以文案集中到这里，组件按当前 locale 取值。
 * （旧英文首页的两个组件与它们的数据已于 2026-10-10 删除；那张 Feature Matrix
 * 的能力面在 en/guide/comparison.md 的对比表里有覆盖。）
 *
 * 取 locale 用 VitePress 的 `useData().lang`（root=zh-CN / en=en-US），
 * 不能用 window.location：SSR 阶段没有 window，用它会产出中英不一致的
 * 首屏 HTML 并触发 hydration 失配。
 *
 * 新增文案时的约定：zh / en 两份必须同时补齐，缺键会退回中文并在开发期直接暴露。
 */

export const homeContent = {
  zh: {
    nav: {
      links: [
        { text: '功能详解', href: '/features/wrapper-preview' },
        { text: '使用指南', href: '/guide/getting-started' },
        { text: '需求池', href: '/about/feedback' },
        { text: '关于', href: '/about/' },
      ],
      download: '免费下载',
      langLabel: '简体中文',
      langTitle: '语言',
      langMenuLabel: '切换语言',
      langs: [
        { text: '简体中文', href: '/', active: true },
        { text: 'English', href: '/en/' },
      ],
      themeToLight: '切换到亮色',
      themeToDark: '切换到暗色',
      themeAriaLight: 'Switch to light mode',
      themeAriaDark: 'Switch to dark mode',
      giteeTitle: 'Gitee 源码仓库',
      githubTitle: 'GitHub 镜像仓库',
      reposTitle: '源码仓库',
      menuLabel: '导航菜单',
    },

    hero: {
      titleLine1: '服务未启，',
      titleLine2: 'SQL 先知',
      description:
        'IntelliJ IDEA 插件：写代码时就看见最终 SQL——Wrapper 链、XML/注解/HQL 动态 SQL（含 MPJ 联表 JOIN）实时预览；跑起来后真实参数与耗时自动捕获，慢查询标红、EXPLAIN 看计划、一键跳回源码；SQL 也能反向转成 Java 代码。不启服务、不翻日志、不手拼参数。',
      install: '在 Marketplace 中安装',
      offline: '下载离线包',
      offlineHref: 'https://gitee.com/songrenshuo/mybatis-plus-sql-visualizer/releases',
      offlineTrack: 'gitee-releases',
      highlights: ['更新无需重启 IDEA', '内网环境离线可用', '零上报 · 代码不出本机'],
      statLabels: ['最新版本', 'IDEA 支持', '开源协议'],
      installPath: 'Settings → Plugins → Marketplace 搜索 MyBatis SQL Visualizer',
      codeJavaLabel: 'UserService.java',
      codeSqlLabel: '实时预览 · 生成的 SQL',
    },

    /**
     * 「安装即见效」三步区块（Hero 之后、技术栈跑马灯之前）：快速上手路径。
     * items 与英文侧按下标一一对应；items[0].link 为 Marketplace 安装页外链。
     * 配图固定引用 public/demo/wrapper-preview.gif（组件内直引）。
     */
    steps: {
      eyebrow: 'Quick Start',
      title: '安装即见效',
      description: '三步：安装插件，打开项目，光标停好即见最终 SQL。',
      items: [
        {
          title: '安装插件',
          description: '从 JetBrains Marketplace 安装 SQL Visualizer。',
          link: 'https://plugins.jetbrains.com/plugin/33633-mybatis-sql-visualizer',
        },
        {
          title: '打开项目',
          description: '光标停在任何 Wrapper 链或 Mapper 方法上。',
        },
        {
          title: '立即看到最终 SQL',
          description: '无需启动项目，预览面板直接给出最终 SQL。',
        },
      ],
      imageAlt: '演示动图：Wrapper 链实时预览出最终 SQL',
    },

    socialProof: {
      caption: '支持多种 SQL 调试场景',
      items: [
        'MyBatis-Plus',
        'MPJ 联表',
        'Spring Boot',
        'XML Mapper',
        '注解 SQL',
        'SQL 日志',
        '批量操作',
        'SQL 补全',
      ],
    },

    capability: {
      eyebrow: 'Core Capabilities',
      titlePrefix: '大幅提升您的',
      titleAccent: 'SQL 调试效率',
      title: '大幅提升您的 SQL 调试效率',
      description:
        '更简单的工具，更清晰的逻辑。旨在优化每一个研发细节，让您在更短的时间内成就更多',
      items: [
        {
          badge: 'Wrapper 预览',
          title: 'Wrapper → SQL 实时预览',
          description:
            'LambdaQueryWrapper / MPJLambdaWrapper 等全类型静态解析，无需启动项目，直接预览最终 SQL',
          points: [
            { title: 'Lambda 链静态解析', description: '无需运行项目即可预览完整 SQL' },
            { title: '动态条件勾选', description: 'if / choose / where 等标签按需渲染' },
            { title: '15 种方言分页', description: 'MySQL / PG / Oracle / GoldenDB 等全方言分页语法' },
          ],
        },
        {
          badge: '日志还原',
          title: '控制台日志一键还原',
          description:
            '增强捕获为默认通道，无需应用开启 SQL 日志即得真实参数与耗时；控制台日志自动捕获还原',
          points: [
            {
              title: '增强捕获默认通道',
              description: '开箱即采、无需逐次确认，真实参数、精确耗时、影响行数开箱即得',
            },
            {
              title: '并发日志分桶还原',
              description: '自动识别 Preparing / Parameters，多线程交错按线程分桶，参数不错挂',
            },
            {
              title: '目标库角标',
              description: '条目标注 [MySQL]、[DM（达梦）] 等，15 种方言、磐维与 HSQL / GBASE 全识别',
            },
          ],
        },
        {
          badge: '日志溯源',
          title: 'SQL 溯源 · 日志直达源码',
          description:
            '执行日志一键回到发出 SQL 的那一行；预览面板的调用栈逐帧列出，点哪一帧跳哪一帧。',
          points: [
            { title: '精确落点', description: '日志条目右键即跳到执行 SQL 的代码行，真实调用栈定位不做表名猜测' },
            { title: '调用栈逐帧', description: '预览面板悬停展开完整调用链，帧数可配（12~64），基础设施帧自动跳过' },
            { title: '两种通道都能用', description: '增强捕获免配置直达；控制台通道配拦截器后同样精确' },
          ],
        },
        {
          badge: '反向转换',
          title: 'SQL → Java 反向转换',
          description: '选中 SQL 一键生成可编译的 MyBatis-Plus 代码，支持四形态输出',
          points: [
            { title: '四形态输出', description: 'QueryWrapper / Lambda / Wrappers / MPJ' },
            { title: '增删改查全覆盖', description: 'SELECT / INSERT / UPDATE / DELETE 全支持' },
            { title: '多表 JOIN', description: '联表查询自动生成 MPJLambdaWrapper' },
          ],
        },
        {
          badge: '智能生成',
          title: 'CRUD SQL 一键生成',
          description:
            '实体类 / 数据库表右键即出 SELECT / INSERT / UPDATE / DELETE 候选，选定进预览直接编辑、复制',
          points: [
            { title: '三入口覆盖', description: '实体类文件、项目视图节点、Database 表节点（Ultimate）' },
            { title: '候选浮层秒选', description: '打字即过滤，Enter / 双击选定，ESC 关闭' },
            {
              title: '语义对齐 MP 运行时',
              description: '乐观锁进 WHERE、自增主键默认不勾、逻辑删除出专用 DELETE 变体',
            },
          ],
        },
        {
          badge: '多框架支持',
          title: 'XML / 注解 / MPJ 全覆盖',
          description: 'mapper XML 全动态标签按 MyBatis 语义渲染，注解 SQL 同样支持；iBatis 2.x sqlMap 有独立渲染链，MBG Example 语句还能从调用点还原条件',
          points: [
            { title: 'XML 动态标签', description: 'if / choose / foreach / bind 等全支持' },
            { title: '注解 SQL', description: '@Select / @Update / @Delete / @Insert' },
            { title: 'OGNL 表达式', description: '面板勾选动态条件，实时预览结果' },
          ],
        },
        {
          badge: '跨生态',
          title: 'JPA / Hibernate SQL 预览',
          description:
            'Repository 派生方法、JPQL / HQL、Criteria 链静态解析出 SQL，不启动 Spring 容器、不连数据库',
          points: [
            { title: '派生方法解析', description: 'findByXxx 命名规则全支持，gutter 图标点击即出' },
            { title: '@Query 全兼容', description: 'JPQL / 原生 SQL / @Modifying DML 直接预览' },
            { title: 'Criteria 链与 .hbm.xml', description: '静态解析，不依赖容器与数据库' },
          ],
        },
        {
          badge: 'AI Agent 集成',
          title: 'MCP Server：给 AI Agent 的 SQL 工具',
          description:
            'Claude Code / Cursor / AI Assistant / Codex 经 IDEA 内置 MCP Server 直连插件能力，IDE 里照常写代码，agent 在旁边干活',
          points: [
            {
              title: '确定性证据',
              description: '渲染链真实产出的可执行 SQL 本体交给 agent，不是置信度评分',
            },
            {
              title: '11 只读 + 1 占位工具',
              description:
                '渲染还原、表结构、EXPLAIN、写风险核查、回滚预案、性能建议、历史检索；第 12 个 sqlv_index_stats 本版恒返回 unsupported（IDEA 2025.2+）',
            },
            {
              title: '可控可审计',
              description: '设置页逐工具启停即时生效，SELECT 白名单拦截 + 每次调用审计留痕',
            },
          ],
        },
      ],
    },

    preview: {
      eyebrow: 'Live Preview',
      badge: 'SQL 预览',
      titleLine1: '强大的 SQL 预览能力',
      titleLine2Prefix: '多方言、多场景',
      titleLine2Accent: '全覆盖',
      titleLine2: '多方言、多场景全覆盖',
      description:
        '支持 15 种数据库方言分页渲染，参数自动替换为实际值，LIKE 自动拼百分号，动态条件面板勾选实时预览。',
      points: [
        { title: '多方言支持', description: 'MySQL / PostgreSQL / Oracle / SQLServer 等 15 种方言分页语法' },
        { title: '参数自动替换', description: '? 占位符替换为实际值，按字段类型自动加引号' },
      ],
      link: '查看预览能力',
    },

    features: {
      eyebrow: 'More Features',
      badge: '更多特性',
      titlePrefix: '我们为您考虑',
      titleAccent: '周全',
      title: '我们为您考虑周全',
      description: '预览、捕获、定位、生成——调试一条 SQL 要用到的四件事，都在这一个插件里。',
    },

    welfare: {
      eyebrow: 'Open Source',
      tag: '开源免费 · 永久使用',
      titleLine1: '完全免费',
      titleLine2: '基于 Apache-2.0 协议',
      description: 'SQL Visualizer 所有功能永久免费使用。无需注册、无需登录，安装即用。',
      items: ['所有功能完全免费', '开源透明，代码可查', '持续更新，社区驱动', '无需注册，开箱即用'],
      giteeCaption: '点击 · 前往源码仓库',
      githubCaption: 'GitHub 镜像',
    },

    testimonials: {
      eyebrow: 'Facts',
      badge: '数据事实',
      titlePrefix: '不靠形容词，',
      titleAccent: '靠可核验的数字',
      subtitle: '不放假评价、不堆形容词——下面每个数字都能点开出处核对。',
      /**
       * 每张卡是「大号数字 + 出处标签 + 说明 + 出处链接」的四段式。
       * 之前放的是三条无出处的用户评价，说服力立不住；现在全部换成
       * 可核验的事实：下载数取自 Marketplace 公开页，版本节奏对着更新日志，
       * 方言数对着方言支持矩阵——每个数字都能点开出处核对。
       */
      items: [
        {
          value: '687 次安装',
          label: 'JetBrains Marketplace 公开数据',
          detail: '数字直接取自 Marketplace 公开页——没有试用墙，也没有解锁门槛。',
          link: 'https://plugins.jetbrains.com/plugin/33633-mybatis-sql-visualizer',
          linkText: '查看 Marketplace',
        },
        {
          value: '18 个版本 / 74 天',
          label: '首版 2026-08-19',
          detail: '更新日志全程公开，每版改动都能点开核对。',
          link: '/about/changelog',
          linkText: '看更新日志',
        },
        {
          value: '15 种数据库方言',
          label: 'Apache-2.0 · 永久免费',
          detail: '不发使用数据、代码不出本机；方言支持矩阵与验证依据全部公开。',
          link: '/features/dialect-support',
          linkText: '看方言支持矩阵',
        },
      ],
    },

    /**
     * 「完全免费」区块：只有免费一档，用定价卡的形态本身会暗示「还有别的档位可比较」，
     * 所以改成一张全宽功能矩阵——这里承担的是「完整清单」这个职责（上面「核心能力」
     * 「更多特性」两节讲亮点，这里摊开全集），按功能域分三栏。
     * headline 行放价格与开放性口径，替代原来的价格大字。
     */
    pricing: {
      eyebrow: 'Free & Open Source',
      titlePrefix: '完全',
      titleAccent: '免费',
      title: '完全免费',
      description: '只有一档，没有付费版。所有功能永久免费，无需注册，无需登录。',
      headline: ['¥0 永久使用', 'Apache-2.0 开源', '零上报 · 代码不出本机', '15 种数据库方言'],
      groups: [
        {
          name: 'SQL 预览',
          caption: '写代码时，不启动项目就能看见最终 SQL',
          items: [
            'Wrapper → SQL 实时预览',
            'XML / 注解动态 SQL 预览',
            'JPA / Hibernate（HQL · Criteria · hbm）',
            'MPJ 联表 JOIN 反向解析',
            '其他 ORM 链式框架（xbatis / Easy-Query 等）',
            '动态条件勾选实时重渲染',
          ],
        },
        {
          name: '运行期捕获',
          caption: '应用跑起来后，真实参数、耗时与源码位置自动入列',
          items: [
            '增强捕获真实参数与精确耗时',
            '控制台日志一键还原（回落通道）',
            '日志 SQL 跳回源码位置',
            '调用栈逐帧跳转',
            '慢查询标红与同结构聚类',
            '批量操作参数面板',
          ],
        },
        {
          name: '生成与分析',
          caption: '写完与排查时用得上的生成、执行与校验能力',
          items: [
            'SQL → Java 反向转换（四种形态）',
            'CRUD SQL 一键生成',
            '真实 EXPLAIN 执行计划',
            'SQL 代码补全',
            '无 WHERE 警示与逻辑删除注入',
            'MCP Server 12 个工具（11 只读 + 1 占位，IDEA 2025.2+）',
          ],
        },
      ],
      button: '立即免费下载',
    },

    /**
     * 「最近更新」轻区块（PricingSection 与 CtaSection 之间）：只放标题与链接文案。
     * 条目（版本 / 日期 / 中英一句话摘要）不在本文件——组件直接 import
     * .vitepress/data/latest-updates.json，该文件构建期由脚本重写。
     */
    recentUpdates: {
      title: '最近更新',
      viewAll: '查看全部',
      viewAllHref: '/about/changelog',
    },

    cta: {
      eyebrow: 'Get Started',
      titleLine1: '准备好告别繁琐的',
      titleLine2: 'SQL 调试方式了吗？',
      subtitle: 'Apache-2.0 完全免费，支持 15 种数据库方言。',
      primary: '立即免费下载',
      secondary: '查看文档',
      trust: ['永久免费使用', '开箱即用', '无需注册'],
    },

    sectionNav: {
      label: '页内章节导航',
      items: [
        { id: 'sec-tech', label: '技术栈' },
        { id: 'sec-steps', label: '快速上手' },
        { id: 'sec-capability', label: '核心能力' },
        { id: 'sec-preview', label: '预览能力' },
        { id: 'sec-features', label: '更多特性' },
        { id: 'sec-opensource', label: '开源免费' },
        { id: 'sec-testimonials', label: '数据事实' },
        { id: 'sec-pricing', label: '免费下载' },
        { id: 'sec-start', label: '开始使用' },
      ],
    },

    backToTop: { label: '返回顶部' },

    footer: '基于 Apache-2.0 协议开源发布 · Copyright © 2026-present SongRenShuo',

    // 页脚 Star 引导（2026-11-21 可发现性批）：只说「觉得有用」，不承诺利益、不挂数字徽章
    //（GitHub star 数量少时徽章反而难看），链接在组件里写死仓库地址
    footerStar: {
      before: '觉得有用的话，欢迎到 ',
      linkText: 'GitHub 仓库',
      after: ' 点个 Star',
    },
  },

  en: {
    nav: {
      links: [
        { text: 'Features', href: '/en/features/wrapper-preview' },
        { text: 'Guide', href: '/en/guide/getting-started' },
        { text: 'Feedback', href: '/en/about/feedback' },
        { text: 'About', href: '/en/about/' },
      ],
      download: 'Install — Free',
      langLabel: 'English',
      langTitle: 'Language',
      langMenuLabel: 'Switch language',
      langs: [
        { text: '简体中文', href: '/' },
        { text: 'English', href: '/en/', active: true },
      ],
      themeToLight: 'Switch to light mode',
      themeToDark: 'Switch to dark mode',
      themeAriaLight: 'Switch to light mode',
      themeAriaDark: 'Switch to dark mode',
      giteeTitle: 'Gitee repository',
      githubTitle: 'GitHub mirror',
      reposTitle: 'Source code',
      menuLabel: 'Navigation menu',
    },

    hero: {
      titleLine1: 'No server to start,',
      titleLine2: 'see the SQL first',
      description:
        'IntelliJ IDEA plugin: see the exact SQL while you write it — Wrapper chains, XML/annotation/HQL dynamic SQL (incl. MPJ joins) previewed live. Once it runs, real parameters and durations are captured automatically with slow-query highlighting, EXPLAIN plans and one-click jumps back to the source line; SQL also converts back into Java code. No server to start, no logs to dig through, no parameters to hand-assemble.',
      install: 'Install from Marketplace',
      offline: 'Download offline package',
      offlineHref: 'https://github.com/SongRenShuo/mybatis-plus-sql-visualizer/releases',
      offlineTrack: 'github-releases',
      highlights: [
        'Updates without restarting IDEA',
        'Works offline on intranets',
        'Zero outbound reporting · your code never leaves the machine',
      ],
      statLabels: ['Latest version', 'IDEA support', 'License'],
      installPath: 'Settings → Plugins → Marketplace, search for MyBatis SQL Visualizer',
      codeJavaLabel: 'UserService.java',
      codeSqlLabel: 'Live preview · generated SQL',
    },

    /**
     * 「安装即见效」三步区块：与 zh.steps 按下标一一对应，缺键会退回中文。
     */
    steps: {
      eyebrow: 'Quick Start',
      title: 'Works right after install',
      description:
        'Three steps: install the plugin, open your project, rest the caret — the final SQL appears.',
      items: [
        {
          title: 'Install the plugin',
          description: 'Install SQL Visualizer from JetBrains Marketplace.',
          link: 'https://plugins.jetbrains.com/plugin/33633-mybatis-sql-visualizer',
        },
        {
          title: 'Open your project',
          description: 'Rest the caret on any Wrapper chain or mapper method.',
        },
        {
          title: 'See the final SQL instantly',
          description: 'No project launch — the preview panel shows the final SQL directly.',
        },
      ],
      imageAlt: 'Demo animation: a Wrapper chain previewed live as the final SQL',
    },

    socialProof: {
      caption: 'Covers a wide range of SQL debugging scenarios',
      items: [
        'MyBatis-Plus',
        'MPJ joins',
        'Spring Boot',
        'XML mapper',
        'Annotation SQL',
        'SQL logs',
        'Batch operations',
        'SQL completion',
      ],
    },

    capability: {
      eyebrow: 'Core Capabilities',
      titlePrefix: 'Debug SQL far ',
      titleAccent: 'faster',
      title: 'Debug SQL far faster',
      description:
        'Simpler tooling, clearer logic. Every detail of the workflow is tuned so you get more done in less time.',
      items: [
        {
          badge: 'Wrapper Preview',
          title: 'Wrapper → SQL Live Preview',
          description:
            'Static parsing for every wrapper type — LambdaQueryWrapper, MPJLambdaWrapper and more. No project launch, straight to the final SQL.',
          points: [
            {
              title: 'Static chain parsing',
              description: 'Preview the complete SQL without running the project',
            },
            {
              title: 'Toggle dynamic conditions',
              description: 'if / choose / where tags rendered on demand',
            },
            {
              title: '15 pagination dialects',
              description: 'Pagination syntax for MySQL / PG / Oracle and the rest',
            },
          ],
        },
        {
          badge: 'Log Restore',
          title: 'One-Click Console Log Restore',
          description:
            'Enhanced capture is the default channel — real parameters and exact durations with no SQL logging setup, and console logs captured and restored automatically.',
          points: [
            {
              title: 'Enhanced capture by default',
              description:
                'Captures out of the box with no per-run confirmation — real parameters, exact durations and affected rows',
            },
            {
              title: 'Per-thread log buckets',
              description:
                'Preparing / Parameters recognised automatically; interleaved threads bucketed so parameters never mis-attach',
            },
            {
              title: 'Target database badges',
              description:
                'Entries tagged [MySQL], [DM] and so on, across 15 dialects plus PanWeiDB and HSQL / GBASE',
            },
          ],
        },
        {
          badge: 'Log Tracing',
          title: 'SQL Tracing · From Log to Source Line',
          description:
            'Jump from any executed log entry straight back to the line that issued the SQL; the preview panel lists the full call stack frame by frame — click a frame, land on its source.',
          points: [
            {
              title: 'Exact landing',
              description:
                'Right-click an entry to jump to the executing line; located by the real call stack, never guessed from table names',
            },
            {
              title: 'Frame-by-frame stack',
              description:
                'Hover the preview panel for the full call chain, 12–64 frames configurable, infrastructure frames skipped automatically',
            },
            {
              title: 'Works on both channels',
              description:
                'Enhanced capture needs zero configuration; the console channel is just as precise with the interceptor installed',
            },
          ],
        },
        {
          badge: 'Reverse Conversion',
          title: 'SQL → Java Reverse Conversion',
          description:
            'Select SQL and generate compilable MyBatis-Plus code in one click, in four output forms.',
          points: [
            { title: 'Four output forms', description: 'QueryWrapper / Lambda / Wrappers / MPJ' },
            { title: 'Full CRUD coverage', description: 'SELECT / INSERT / UPDATE / DELETE' },
            {
              title: 'Multi-table JOIN',
              description: 'Join queries generate an MPJLambdaWrapper automatically',
            },
          ],
        },
        {
          badge: 'Code Generation',
          title: 'One-Click CRUD SQL Generation',
          description:
            'Right-click an entity class or a database table for SELECT / INSERT / UPDATE / DELETE candidates; pick one and it opens in the preview, ready to edit or copy.',
          points: [
            {
              title: 'Three entry points',
              description: 'Entity class file, project view node, Database table node (Ultimate)',
            },
            {
              title: 'Filterable candidate popup',
              description: 'Type to filter, Enter or double-click to pick, ESC to close',
            },
            {
              title: 'Aligned with MP runtime',
              description:
                '@Version goes into WHERE, auto-increment keys start unchecked, logic delete gets its own DELETE variant',
            },
          ],
        },
        {
          badge: 'Multi-framework',
          title: 'XML / Annotation / MPJ Coverage',
          description:
            'Every dynamic tag in mapper XML rendered with MyBatis semantics, with annotation SQL supported the same way — a dedicated render chain for iBatis 2.x sqlMap, and conditions of MBG Example statements restored from their call sites.',
          points: [
            { title: 'XML dynamic tags', description: 'if / choose / foreach / bind and more' },
            { title: 'Annotation SQL', description: '@Select / @Update / @Delete / @Insert' },
            {
              title: 'OGNL expressions',
              description: 'Toggle dynamic conditions in the panel and preview the result live',
            },
          ],
        },
        {
          badge: 'Cross-ecosystem',
          title: 'JPA / Hibernate SQL Preview',
          description:
            'Repository derived methods, JPQL / HQL and Criteria chains parsed into SQL statically — no Spring container, no database connection.',
          points: [
            {
              title: 'Derived method parsing',
              description: 'All findByXxx naming rules; one click on the gutter icon',
            },
            {
              title: '@Query fully supported',
              description: 'JPQL / native SQL / @Modifying DML previewed directly',
            },
            {
              title: 'Criteria chains and .hbm.xml',
              description: 'Static parsing, independent of container and database',
            },
          ],
        },
        {
          badge: 'AI Agent Integration',
          title: 'MCP Server: SQL Tools for AI Agents',
          description:
            "Claude Code / Cursor / AI Assistant / Codex connect straight to the plugin through IDEA's built-in MCP Server — keep coding in the IDE while the agent works alongside.",
          points: [
            {
              title: 'Deterministic evidence',
              description:
                'The agent gets the real executable SQL the renderer produced, not a confidence score',
            },
            {
              title: '11 read-only + 1 unsupported tool',
              description:
                'Render & restore, schema context, EXPLAIN, write-risk check, rollback plan, performance advice, history search; the 12th tool sqlv_index_stats always returns unsupported here (IDEA 2025.2+)',
            },
            {
              title: 'Controllable and auditable',
              description:
                'Per-tool gating in settings takes effect instantly; SELECT whitelist plus an audit trail on every call',
            },
          ],
        },
      ],
    },

    preview: {
      eyebrow: 'Live Preview',
      badge: 'SQL Preview',
      titleLine1: 'Powerful SQL preview',
      titleLine2Prefix: 'across dialects and ',
      titleLine2Accent: 'scenarios',
      titleLine2: 'across dialects and scenarios',
      description:
        'Pagination rendered for 15 database dialects, parameters replaced with actual values, LIKE gets its percent signs automatically, and dynamic conditions toggle live in the panel.',
      points: [
        {
          title: 'Multi-dialect support',
          description: 'Pagination syntax for 15 dialects including MySQL / PostgreSQL / Oracle / SQLServer',
        },
        {
          title: 'Automatic parameter replacement',
          description: '? placeholders replaced with actual values, quoted by field type',
        },
      ],
      link: 'See preview capabilities',
    },

    features: {
      eyebrow: 'More Features',
      badge: 'More Features',
      titlePrefix: 'Everything You ',
      titleAccent: 'Need',
      title: 'Everything You Need',
      description: 'Preview, capture, trace, generate — the four things SQL debugging takes, in one plugin.',
    },

    welfare: {
      eyebrow: 'Open Source',
      tag: 'Open Source · Free Forever',
      titleLine1: 'Completely free',
      titleLine2: 'under Apache-2.0',
      description:
        'Every SQL Visualizer feature is free forever. No sign-up, no login — install and go.',
      items: [
        'All features completely free',
        'Open source, code auditable',
        'Continuously updated, community-driven',
        'No registration, works out of the box',
      ],
      giteeCaption: 'Click · visit the source repository',
      githubCaption: 'GitHub mirror',
    },

    testimonials: {
      eyebrow: 'By the numbers',
      badge: 'Verifiable',
      titlePrefix: 'No adjectives, ',
      titleAccent: 'just checkable numbers',
      subtitle: 'No fake quotes, no buzzwords — every number below links to its source.',
      items: [
        {
          value: '687 installs',
          label: 'Public JetBrains Marketplace data',
          detail: 'Taken straight from the public Marketplace page — no paywall, no gated unlock.',
          link: 'https://plugins.jetbrains.com/plugin/33633-mybatis-sql-visualizer',
          linkText: 'View on Marketplace',
        },
        {
          value: '18 releases in 74 days',
          label: 'First release 2026-08-19',
          detail: 'The changelog is fully public — every release is documented.',
          link: '/en/about/changelog',
          linkText: 'Read the changelog',
        },
        {
          value: '15 SQL dialects',
          label: 'Apache-2.0 · free forever',
          detail: 'No usage data collected, code stays local; the dialect support matrix and its evidence are public.',
          link: '/en/features/dialect-support',
          linkText: 'See the dialect matrix',
        },
      ],
    },

    pricing: {
      eyebrow: 'Free & Open Source',
      titlePrefix: 'Completely ',
      titleAccent: 'Free',
      title: 'Completely Free',
      description: 'One tier only — there is no paid version. Every feature free forever, no sign-up, no login.',
      headline: ['$0 forever', 'Apache-2.0 open source', 'Zero outbound reporting · code stays local', '15 database dialects'],
      groups: [
        {
          name: 'SQL preview',
          caption: 'See the final SQL while writing code, without starting the project',
          items: [
            'Wrapper → SQL live preview',
            'XML / annotation dynamic SQL preview',
            'JPA / Hibernate (HQL · Criteria · hbm)',
            'MPJ join reverse parsing',
            'Other ORM chains (xbatis / Easy-Query etc.)',
            'Dynamic conditions toggle and re-render',
          ],
        },
        {
          name: 'Runtime capture',
          caption: 'Once the app runs, real parameters, durations and source lines arrive automatically',
          items: [
            'Enhanced capture: real parameters, exact durations',
            'Console log restore (fallback channel)',
            'Log SQL jumps back to source',
            'Frame-by-frame call stack jumps',
            'Slow-query flagging and same-shape clusters',
            'Batch operation parameter panel',
          ],
        },
        {
          name: 'Generation & analysis',
          caption: 'Generation, execution and checks for after-the-fact work',
          items: [
            'SQL → Java reverse conversion (four forms)',
            'CRUD SQL generation',
            'Real EXPLAIN plans',
            'SQL code completion',
            'No-WHERE warnings and logic-delete injection',
            '12 MCP Server tools (11 read-only + 1 unsupported, IDEA 2025.2+)',
          ],
        },
      ],
      button: 'Install — Free',
    },

    /**
     * 「最近更新」轻区块：与 zh.recentUpdates 同构；viewAllHref 按 testimonials
     * 的站内链接约定直接带 /en 前缀。
     */
    recentUpdates: {
      title: 'Recent updates',
      viewAll: 'View all',
      viewAllHref: '/en/about/changelog',
    },

    cta: {
      eyebrow: 'Get Started',
      titleLine1: 'Ready to leave tedious',
      titleLine2: 'SQL debugging behind?',
      subtitle: 'Free under Apache-2.0, with support for 15 SQL dialects.',
      primary: 'Install — Free',
      secondary: 'Read the Docs',
      trust: ['Free forever', 'Works out of the box', 'No sign-up'],
    },

    sectionNav: {
      label: 'On-page section navigation',
      items: [
        { id: 'sec-tech', label: 'Stack' },
        { id: 'sec-steps', label: 'Quick start' },
        { id: 'sec-capability', label: 'Capabilities' },
        { id: 'sec-preview', label: 'Preview' },
        { id: 'sec-features', label: 'More Features' },
        { id: 'sec-opensource', label: 'Open Source' },
        { id: 'sec-testimonials', label: 'By the numbers' },
        { id: 'sec-pricing', label: 'Download' },
        { id: 'sec-start', label: 'Get Started' },
      ],
    },

    backToTop: { label: 'Back to top' },

    footer: 'Open source under Apache-2.0 · Copyright © 2026-present SongRenShuo',

    footerStar: {
      before: 'If you find it useful, consider giving a Star on ',
      linkText: 'GitHub',
      after: '',
    },
  },
}
