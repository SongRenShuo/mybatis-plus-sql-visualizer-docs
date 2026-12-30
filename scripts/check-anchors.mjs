#!/usr/bin/env node
/**
 * 全站跨页锚点校验：解析 md 里的相对链接 `](path#anchor)`，把目标页映射到 dist 产物，
 * 逐条断言 `anchor` 命中目标页的 id 集合。
 *
 * 为什么需要它：VitePress 的 --ignoreDeadLinks 只校验文件存在，不校验锚点；
 * 且 `::: details` 的标题**不生成锚点 id**（实测），指向折叠块内部必静默 404。
 *
 * 用法：
 *   node scripts/check-anchors.mjs            # 跑全站扫描
 *   node scripts/check-anchors.mjs --verbose  # 命中详情也打印
 *
 * 前置：先 `npx vitepress build`（依赖 .vitepress/dist）。
 * 退出码：有缺失/未命中 → 1。
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(ROOT, '.vitepress', 'dist')
const VERBOSE = process.argv.includes('--verbose')

if (!existsSync(DIST)) {
  console.error('[anchors] 缺少构建产物 .vitepress/dist，请先跑 npx vitepress build')
  process.exit(1)
}

/** 收集待扫的 md：features / guide / about 的中英 + 两个 index */
function collectMd() {
  const out = []
  const walk = (dir) => {
    if (!existsSync(dir)) return
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      if (statSync(full).isDirectory()) walk(full)
      else if (name.endsWith('.md')) out.push(full)
    }
  }
  for (const section of ['features', 'guide', 'about', 'en']) walk(join(ROOT, section))
  for (const name of ['index.md']) {
    const p = join(ROOT, name)
    if (existsSync(p)) out.push(p)
  }
  return out
}

const idCache = new Map()

/** md 路径 → dist html 的 id 集合（缺产物返回 null） */
function idsFor(mdPath) {
  const rel = relative(ROOT, mdPath).replace(/\\/g, '/')
  const htmlRel = rel.endsWith('index.md')
    ? rel.slice(0, -'index.md'.length) + 'index.html'
    : rel.slice(0, -'.md'.length) + '.html'
  if (idCache.has(htmlRel)) return idCache.get(htmlRel)

  const full = join(DIST, htmlRel)
  if (!existsSync(full)) {
    idCache.set(htmlRel, null)
    return null
  }
  const html = readFileSync(full, 'utf8')
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))
  idCache.set(htmlRel, ids)
  return ids
}

const missingFile = []
const missingAnchor = []
let checked = 0

for (const mdPath of collectMd()) {
  const text = readFileSync(mdPath, 'utf8')
  const relFrom = relative(ROOT, mdPath).replace(/\\/g, '/')

  for (const m of text.matchAll(/\]\(([^)\s]*#[^)\s]+)\)/g)) {
    const link = m[1]
    if (/^(https?:|mailto:|alma:)/.test(link)) continue

    const hashAt = link.indexOf('#')
    const pagePart = link.slice(0, hashAt)
    const anchor = link.slice(hashAt + 1)
    if (!anchor) continue

    // 解析目标 md 路径
    let targetBase
    if (pagePart === '') targetBase = mdPath
    else if (pagePart.startsWith('/')) targetBase = join(ROOT, '.' + pagePart)
    else targetBase = resolve(dirname(mdPath), pagePart)

    const candidates = targetBase.endsWith('.md')
      ? [targetBase]
      : [targetBase + '.md', join(targetBase, 'index.md')]
    const real = candidates.find((c) => existsSync(c))
    if (!real) {
      missingFile.push({ from: relFrom, link })
      continue
    }

    checked++
    const ids = idsFor(real)
    if (ids === null) {
      missingAnchor.push({ from: relFrom, link, reason: '目标 dist 产物缺失（该页可能未纳入构建）' })
      continue
    }
    if (!ids.has(anchor)) {
      // 给出相近候选，帮助判断是不是「details 标题不能当锚点」
      const near = [...ids].filter((x) => x.startsWith(anchor.slice(0, 4))).slice(0, 3)
      missingAnchor.push({
        from: relFrom,
        link,
        reason: near.length ? `相近锚点：${near.join(' | ')}` : '无相近锚点（很可能是 ::: details 标题，不生成 id）'
      })
    } else if (VERBOSE) {
      console.log(`  ok ${relFrom} → ${link}`)
    }
  }
}

console.log(`[anchors] 检查跨页锚点 ${checked} 条`)
console.log(`[anchors] 目标文件不存在: ${missingFile.length}`)
for (const x of missingFile) console.log(`  FILE   ${x.from} → ${x.link}`)
console.log(`[anchors] 锚点未命中: ${missingAnchor.length}`)
for (const x of missingAnchor) console.log(`  ANCHOR ${x.from} → ${x.link}\n         ${x.reason}`)

if (missingFile.length || missingAnchor.length) {
  console.error('[anchors] FAIL')
  process.exit(1)
}
console.log('[anchors] PASS')
