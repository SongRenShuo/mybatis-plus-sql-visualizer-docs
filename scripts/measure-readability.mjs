#!/usr/bin/env node
// 文档站可读性量化：字数 / h2·h3·h4 / details / GifPlayer / 表格 / 最长单段
// 用法：node scripts/measure-readability.mjs [--json] [文件...]
// 不传文件时扫默认 16 个重页（中英各半）。
// 口径（与诊断报告一致）：
//   字数 = 去掉 ``` 代码块、去掉 HTML/组件标签、去掉 frontmatter 后的**非空白字符数**
//   可见 = 同上，但再剔除 `::: details` ... `:::` 之间的内容
//   最长段 = 按空行分块后的最大非空白字数
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const DEFAULT_FILES = [
  'features/sql-log.md', 'en/features/sql-log.md',
  'features/wrapper-preview.md', 'en/features/wrapper-preview.md',
  'features/xml-preview.md', 'en/features/xml-preview.md',
  'guide/faq.md', 'en/guide/faq.md',
  'guide/configuration.md', 'en/guide/configuration.md',
  'features/dialect-support.md', 'en/features/dialect-support.md',
  'features/mcp.md', 'en/features/mcp.md',
  'features/jpa-preview.md', 'en/features/jpa-preview.md',
  'features/ibatis-preview.md', 'en/features/ibatis-preview.md',
  'features/sql-to-java.md', 'en/features/sql-to-java.md',
  'features/sql-preview-workbench.md', 'en/features/sql-preview-workbench.md',
  'features/source-format.md', 'en/features/source-format.md',
  'features/batch-operation.md', 'en/features/batch-operation.md',
  'features/code-completion.md', 'en/features/code-completion.md',
  'features/annotation-preview.md', 'en/features/annotation-preview.md',
  'features/crud-sql.md', 'en/features/crud-sql.md',
]

/** 去掉 frontmatter（首个 --- ... --- 块） */
function stripFrontmatter(src) {
  const m = src.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/)
  return m ? src.slice(m[0].length) : src
}

/** 去掉 ``` / ~~~ 代码围栏块 */
function stripCodeFences(src) {
  return src.replace(/^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1[^\n]*$/gm, '')
}

/** 去掉 HTML 与 Vue 组件标签 */
function stripTags(src) {
  return src.replace(/<[^>]+>/g, '')
}

/** 剥离 details 块内容，返回「可见层」文本 */
function stripDetails(src) {
  const lines = src.split(/\r?\n/)
  const out = []
  let depth = 0
  for (const line of lines) {
    const t = line.trim()
    if (/^:::+\s*details\b/i.test(t)) { depth++; continue }
    if (depth > 0 && /^:::+\s*$/.test(t)) { depth--; continue }
    if (depth === 0) out.push(line)
  }
  return out.join('\n')
}

const countChars = (s) => s.replace(/\s+/g, '').length

/** 按空行分块，返回 [{lines, chars}] */
function blocks(src) {
  const raw = src.split(/\r?\n/)
  const out = []
  let cur = []
  let startLine = 1
  raw.forEach((line, i) => {
    if (line.trim() === '') {
      if (cur.length) { out.push({ startLine, text: cur.join('\n') }); cur = [] }
    } else {
      if (!cur.length) startLine = i + 1
      cur.push(line)
    }
  })
  if (cur.length) out.push({ startLine, text: cur.join('\n') })
  return out.map((b) => ({ line: b.startLine, chars: countChars(b.text), text: b.text }))
}

function measure(file) {
  const abs = path.join(ROOT, file)
  const raw = fs.readFileSync(abs, 'utf8')
  const body = stripFrontmatter(raw)
  const noCode = stripCodeFences(body)
  const noTags = stripTags(noCode)

  const total = countChars(noTags)
  const visible = countChars(stripDetails(noTags))

  const h2 = (noCode.match(/^## /gm) || []).length
  const h3 = (noCode.match(/^### /gm) || []).length
  const h4 = (noCode.match(/^#### /gm) || []).length
  const details = (noCode.match(/^:::+\s*details\b/gim) || []).length
  const gif = (noCode.match(/<GifPlayer\b/g) || []).length
  const table = blocks(noCode).filter((b) => /^\s*\|/.test(b.text)).length

  const bs = blocks(noTags).sort((a, b) => b.chars - a.chars)
  const longest = bs[0] || { chars: 0, line: 0 }
  const over200 = bs.filter((b) => b.chars >= 200).map((b) => ({ line: b.line, chars: b.chars }))

  const lines = raw.split(/\r?\n/).length - 1
  return { file, lines, total, visible, h2, h3, h4, details, gif, table, longest, over200 }
}

const args = process.argv.slice(2)
const asJson = args.includes('--json')
const files = args.filter((a) => !a.startsWith('--'))
const targets = files.length ? files : DEFAULT_FILES

const rows = []
for (const f of targets) {
  try { rows.push(measure(f)) } catch (e) { rows.push({ file: f, error: e.message }) }
}

if (asJson) {
  console.log(JSON.stringify(rows, null, 2))
} else {
  const pad = (s, n) => String(s).padEnd(n)
  const num = (s, n) => String(s).padStart(n)
  console.log(pad('file', 40) + num('lines', 6) + num('total', 8) + num('visible', 8) +
    num('h2', 4) + num('h3', 4) + num('h4', 4) + num('det', 5) + num('gif', 5) +
    num('tbl', 5) + num('seg', 6) + num('>200', 6))
  let sum = { total: 0, visible: 0, h2: 0, h3: 0, h4: 0, details: 0, gif: 0, over200: 0 }
  for (const r of rows) {
    if (r.error) { console.log(pad(r.file, 40) + '  ERROR ' + r.error); continue }
    console.log(pad(r.file, 40) + num(r.lines, 6) + num(r.total, 8) + num(r.visible, 8) +
      num(r.h2, 4) + num(r.h3, 4) + num(r.h4, 4) + num(r.details, 5) + num(r.gif, 5) +
      num(r.table, 5) + num(r.longest.chars, 6) + num(r.over200.length, 6))
    sum.total += r.total; sum.visible += r.visible; sum.h2 += r.h2; sum.h3 += r.h3
    sum.h4 += r.h4; sum.details += r.details; sum.gif += r.gif; sum.over200 += r.over200.length
  }
  console.log('-'.repeat(40 + 6 + 8 + 8 + 4 + 4 + 4 + 5 + 5 + 5 + 6 + 6))
  console.log(pad('SUM (' + rows.length + ' files)', 40) + num('', 6) + num(sum.total, 8) + num(sum.visible, 8) +
    num(sum.h2, 4) + num(sum.h3, 4) + num(sum.h4, 4) + num(sum.details, 5) + num(sum.gif, 5) +
    num('', 5) + num('', 6) + num(sum.over200, 6))
}
