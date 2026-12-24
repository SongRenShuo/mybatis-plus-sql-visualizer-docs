// 构建期后处理：把 vitepress-plugin-llms 生成的扁平 llms.txt 目录按语言/主题分组，
// 并在头部补机器可读项目坐标（Marketplace 插件 ID、当前版本、MCP 与全文入口）。
// 只重排/补充，不增删任何文档条目；幂等输出。
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const distDir = resolve(repoRoot, '.vitepress/dist')
const llmsPath = resolve(distDir, 'llms.txt')
const SITE_BASE = 'https://sql-visualizer.jvtools.cn'
const ENTRY_RE = /^- \[([^\]]+)\]\((https:\/\/sql-visualizer\.jvtools\.cn\/[^)]+)\): (.+)$/
const CORE_ZH = ['/', '/guide/getting-started.md', '/guide/view-final-sql.md', '/guide/compatibility.md', '/guide/shortcuts.md']
const CORE_EN = [
  '/en.md', '/en/guide/getting-started.md', '/en/guide/view-final-sql.md',
  '/en/guide/compatibility.md', '/en/guide/shortcuts.md'
]

const GROUPS = [
  {
    heading: '## 中文文档',
    sections: [
      {
        heading: '### 快速开始与核心入口',
        priority: [
          '/', '/guide/getting-started.md', '/guide/view-final-sql.md',
          '/guide/compatibility.md', '/guide/shortcuts.md'
        ],
        match: (p) => CORE_ZH.includes(p)
      },
      {
        heading: '### 功能详解',
        priority: [
          '/features/wrapper-preview.md', '/features/sql-log.md', '/features/mcp.md',
          '/features/xml-preview.md', '/features/sql-preview-workbench.md'
        ],
        match: (p) => p.startsWith('/features/')
      },
      {
        heading: '### 使用指南与排障',
        priority: ['/guide/configuration.md', '/guide/faq.md', '/guide/offline.md'],
        match: (p) => p.startsWith('/guide/') && !CORE_ZH.includes(p)
      },
      {
        heading: '### 关于与社区',
        priority: ['/about.md', '/about/changelog.md', '/about/roadmap.md', '/about/feedback.md'],
        match: (p) => p.startsWith('/about') || p === '/links.md'
      }
    ]
  },
  {
    heading: '## English Documentation',
    sections: [
      {
        heading: '### Quick Start & Core Entry Points',
        priority: [
          '/en.md', '/en/guide/getting-started.md', '/en/guide/view-final-sql.md',
          '/en/guide/compatibility.md', '/en/guide/shortcuts.md'
        ],
        match: (p) => CORE_EN.includes(p)
      },
      {
        heading: '### Features',
        priority: [
          '/en/features/wrapper-preview.md', '/en/features/sql-log.md', '/en/features/mcp.md',
          '/en/features/xml-preview.md', '/en/features/sql-preview-workbench.md'
        ],
        match: (p) => p.startsWith('/en/features/')
      },
      {
        heading: '### Guides',
        priority: ['/en/guide/configuration.md', '/en/guide/faq.md', '/en/guide/offline.md'],
        match: (p) => p.startsWith('/en/guide/') && !CORE_EN.includes(p)
      },
      {
        heading: '### About & Community',
        priority: ['/en/about.md', '/en/about/changelog.md', '/en/about/roadmap.md', '/en/about/feedback.md'],
        match: (p) => p.startsWith('/en/about') || p === '/en/links.md'
      }
    ]
  }
]

function main() {
  if (!existsSync(llmsPath)) {
    console.error(`[format-llms-txt] 缺少 ${llmsPath}`)
    process.exit(1)
  }
  const raw = readFileSync(llmsPath, 'utf8')
  const lines = raw.trimEnd().split('\n')
  const title = lines.find((l) => l.startsWith('# '))
  const summary = lines.find((l) => l.startsWith('> '))
  if (!title || !summary) {
    console.error('[format-llms-txt] 缺少标题或摘要行')
    process.exit(1)
  }

  const entries = []
  for (const line of lines) {
    const m = line.match(ENTRY_RE)
    if (m) entries.push({ title: m[1], url: m[2], desc: m[3], path: new URL(m[2]).pathname })
  }
  const urls = new Set(entries.map((e) => e.url))
  if (urls.size !== entries.length || entries.length === 0) {
    console.error('[format-llms-txt] 文档链接为空或存在重复')
    process.exit(1)
  }
  const broken = entries.filter((e) => !existsSync(resolve(distDir, '.' + e.path)))
  if (broken.length) {
    console.error(`[format-llms-txt] 链接无对应产物：${broken.map((e) => e.path).join(', ')}`)
    process.exit(1)
  }

  // 所有条目必须能被分组完全覆盖，且分组互不重叠
  const used = new Set()
  const buckets = []
  for (const group of GROUPS) {
    const sections = []
    for (const sec of group.sections) {
      const items = entries.filter((e) => sec.match(e.path))
      for (const item of items) {
        if (used.has(item.path)) {
          console.error(`[format-llms-txt] 条目落入多个分组：${item.path}`)
          process.exit(1)
        }
        used.add(item.path)
      }
      const rank = (e) => {
        const i = sec.priority.indexOf(e.path)
        return i < 0 ? sec.priority.length : i
      }
      items.sort((a, b) => rank(a) - rank(b) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
      sections.push({ heading: sec.heading, items })
    }
    buckets.push({ heading: group.heading, sections })
  }
  const ungrouped = entries.filter((e) => !used.has(e.path))
  if (ungrouped.length) {
    console.error(`[format-llms-txt] 未分组条目：${ungrouped.map((e) => e.path).join(', ')}`)
    process.exit(1)
  }

  let version = 'unknown'
  try {
    version = JSON.parse(readFileSync(resolve(repoRoot, '.vitepress/data/plugin-version.json'), 'utf8')).version || version
  } catch { /* 用兜底值 */ }

  const out = [
    title,
    '',
    summary,
    '',
    '## 项目坐标（Machine-readable）',
    '',
    '- 名称：MyBatis SQL Visualizer（原 MyBatis-Plus SQL Visualizer），IntelliJ IDEA 免费开源插件，不收集使用数据',
    '- JetBrains Marketplace：https://plugins.jetbrains.com/plugin/33633-mybatis-sql-visualizer（插件 ID 33633）',
    `- 当前版本：${version}`,
    `- MCP Server：12 个 MCP 工具（11 个实质只读 + 1 个占位返回不支持），入口见 [MCP Server](${SITE_BASE}/features/mcp.md)`,
    `- 全文包：[llms-full.txt](${SITE_BASE}/llms-full.txt)（全部 ${entries.length} 页 Markdown 正文）`,
    `- 站点地图：[sitemap.xml](${SITE_BASE}/sitemap.xml)`
  ]
  for (const group of buckets) {
    out.push('', group.heading)
    for (const sec of group.sections) {
      out.push('', sec.heading, '')
      for (const item of sec.items) out.push(`- [${item.title}](${item.url}): ${item.desc}`)
    }
  }
  const next = out.join('\n') + '\n'
  if (next === raw) {
    console.log(`[format-llms-txt] 已合规（${entries.length} 条，分组有序），无需重写`)
    return
  }
  writeFileSync(llmsPath, next, 'utf8')
  console.log(`[format-llms-txt] 已重排：${entries.length} 条 → 8 个主题分组，补充项目坐标`)
}

main()
