#!/usr/bin/env node
/**
 * 布局宽度守卫（静态判据，不依赖浏览器）。
 *
 * 背景（2026-12-30 实测 bug）：style.css 曾无条件把 `--vp-layout-max-width` 提到 1680px，
 * 而 VitePress 在 min-width:1440px 用该变量算侧栏与内容内边距：
 *
 *   VPContent: padding-left: calc((100vw - var(--vp-layout-max-width)) / 2 + var(--vp-sidebar-width))
 *   VPSidebar: width: calc((100% - (var(--vp-layout-max-width) - 64px)) / 2 + var(--vp-sidebar-width) - 32px)
 *
 * 布局上限 > 当前视口时这两个 calc 走负数分支，侧栏被反向压窄：
 * 实测 1440 视口侧栏只剩 152px（扣左右各 32px 内边距后可用 88px），
 * 而侧栏最长条目需要 208px → 目录文字被裁掉一半。破坏区间 1440~1679。
 *
 * 判据：
 *   1. `--vp-layout-max-width` 若被改到 > 1440px，必须包在 `@media (min-width: <该值>)` 里；
 *   2. 该变量的声明值必须是 px 数值（VitePress 的 calc 依赖它可参与运算）。
 *
 * 用法：node scripts/check-layout-widths.mjs
 * 退出码：违规 → 1
 */
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const VITEPRESS_DEFAULT_LAYOUT_MAX = 1440
const CSS_FILES = ['.vitepress/theme/style.css']

const violations = []
let checked = 0

for (const rel of CSS_FILES) {
  const file = join(ROOT, rel)
  if (!existsSync(file)) continue
  const css = readFileSync(file, 'utf8')

  // 逐字符扫描，跟踪当前所处的 @media 与 at-rule 嵌套，找出每条 --vp-layout-max-width 声明
  const declRe = /--vp-layout-max-width\s*:\s*([^;}]+)/g
  let m
  while ((m = declRe.exec(css)) !== null) {
    checked++
    const rawValue = m[1].trim()
    const numMatch = rawValue.match(/^(\d+)px$/)
    if (!numMatch) {
      violations.push({
        rel,
        value: rawValue,
        why: '声明值必须是 px 数值（VitePress 的 calc 依赖它参与算术运算）'
      })
      continue
    }
    const width = Number(numMatch[1])
    if (width <= VITEPRESS_DEFAULT_LAYOUT_MAX) continue // 不放宽就没有负数分支风险

    // 放宽了：必须处在 min-width 条件 >= width 的 @media 里
    const before = css.slice(0, m.index)
    const mediaStack = []
    // 简化解析：从后往前找未闭合的 @media 块
    let depth = 0
    for (let i = before.length - 1; i >= 0; i--) {
      const ch = before[i]
      if (ch === '}') depth++
      else if (ch === '{') {
        if (depth === 0) {
          // 找到一个未闭合块的开括号，回看它属于哪条规则
          const headStart = before.lastIndexOf('\n', i) + 1
          const head = before.slice(headStart, i).trim()
          if (head.startsWith('@media')) mediaStack.push(head)
        } else depth--
      }
    }

    const guarded = mediaStack.some((q) => {
      const mm = q.match(/min-width\s*:\s*(\d+)px/)
      return mm && Number(mm[1]) >= width
    })

    if (!guarded) {
      violations.push({
        rel,
        value: rawValue,
        why:
          `放宽到 ${width}px 但不在 \`@media (min-width: ${width}px)\` 内 —— ` +
          `视口 ${VITEPRESS_DEFAULT_LAYOUT_MAX}~${width - 1} 区间侧栏会被 calc 负数分支压窄（实测 1440 下只剩 152px，条目需 208px）`
      })
    }
  }
}

console.log(`[layout-widths] 检查 --vp-layout-max-width 声明 ${checked} 处`)
if (violations.length === 0) {
  console.log('[layout-widths] PASS')
  process.exit(0)
}
console.error(`[layout-widths] FAIL ${violations.length} 处：`)
for (const v of violations) {
  console.error(`  ${v.rel}  --vp-layout-max-width: ${v.value}`)
  console.error(`    ${v.why}`)
}
process.exit(1)
