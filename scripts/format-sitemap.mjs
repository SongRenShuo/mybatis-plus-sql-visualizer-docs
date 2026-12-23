// 构建期 sitemap 格式化（T-SitemapOptimization P1-1 / P1-2）
//
// 输入：.vitepress/dist/sitemap.xml（VitePress 1.6.4 的 SitemapStream 单行压缩输出）
// 输出：多行缩进、每 <url> 一块、每 <image:image> 独立成块；根元素只保留
//       sitemap/0.9 + xhtml + image 三个命名空间，移除未使用的 news / video。
// 幂等：先做 XML 合法性与实体转义校验，再按结构化节点重新序列化，重复执行字节完全一致。
// 原子写回：同目录临时文件 + rename，不引入新依赖。
import { readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const sitemapPath = resolve(repoRoot, '.vitepress/dist/sitemap.xml')

const ROOT_NS = [
  ['xmlns', 'http://www.sitemaps.org/schemas/sitemap/0.9'],
  ['xmlns:xhtml', 'http://www.w3.org/1999/xhtml'],
  ['xmlns:image', 'http://www.google.com/schemas/sitemap-image/1.1']
]

const XML_DECL = '<?xml version="1.0" encoding="UTF-8"?>'
const INVALID_AMP_RE = /&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/
const TOKEN_RE =
  /<\?[\s\S]*?\?>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))*\s*)(\/?)>|([^<]+)/g
const ATTR_RE = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g

function assertEscaping(value, where) {
  if (INVALID_AMP_RE.test(value)) {
    throw new Error(`XML 转义不合法（${where}）：出现未转义的 & → ${value.slice(0, 120)}`)
  }
}

function parseAttrs(text, where) {
  const attrs = {}
  let last = 0
  for (const m of text.matchAll(ATTR_RE)) {
    const name = m[1]
    const value = m[2] ?? m[3] ?? m[4] ?? ''
    assertEscaping(value, `${where} 属性 ${name}`)
    if (Object.hasOwn(attrs, name)) throw new Error(`XML 属性重复（${where}）：${name}`)
    attrs[name] = value
    last = m.index + m[0].length
  }
  const rest = text.slice(last).trim()
  if (rest) throw new Error(`XML 属性解析失败（${where}）：${rest}`)
  return attrs
}

function parseXml(xml) {
  const declMatch = /^<\?xml version="1\.0" encoding="UTF-8"\?>\s*/.exec(xml)
  if (!declMatch) throw new Error('XML 声明缺失或非 UTF-8')
  const doc = { name: '', attrs: {}, children: [] }
  const stack = [doc]
  let pos = declMatch[0].length
  TOKEN_RE.lastIndex = pos

  while (pos < xml.length) {
    const m = TOKEN_RE.exec(xml)
    if (!m || m.index !== pos) {
      throw new Error(`XML 结构非法，位置 ${pos}：${xml.slice(pos, pos + 80)}`)
    }
    pos = TOKEN_RE.lastIndex
    if (m[0].startsWith('<?')) continue

    if (m[1] !== undefined) {
      // 闭合标签
      if (stack.length === 1 || stack[stack.length - 1].name !== m[1]) {
        throw new Error(`XML 标签闭合不匹配：</${m[1]}>`)
      }
      stack.pop()
      continue
    }

    if (m[2] !== undefined) {
      const name = m[2]
      const attrs = parseAttrs(m[3], `<${name}>`)
      const node = { name, attrs, children: [] }
      stack[stack.length - 1].children.push(node)
      if (!m[4]) stack.push(node)
      continue
    }

    const text = (m[5] ?? '').trim()
    assertEscaping(text, '文本节点')
    if (text) stack[stack.length - 1].children.push({ text })
  }

  if (stack.length !== 1) {
    throw new Error(`XML 存在未闭合标签：${stack.slice(1).map((n) => n.name).join(' > ')}`)
  }
  const root = doc.children.find((c) => c.name === 'urlset')
  if (!root || doc.children.length !== 1) throw new Error('缺少唯一的根元素 <urlset>')
  return root
}

function serializeNode(node, indent) {
  const pad = '  '.repeat(indent)
  const attrs = Object.entries(node.attrs)
    .map(([k, v]) => ` ${k}="${v}"`)
    .join('')
  if (!node.children.length) return `${pad}<${node.name}${attrs}/>`
  if (node.children.length === 1 && node.children[0].text !== undefined) {
    return `${pad}<${node.name}${attrs}>${node.children[0].text}</${node.name}>`
  }
  const lines = [`${pad}<${node.name}${attrs}>`]
  for (const child of node.children) {
    lines.push(child.text !== undefined ? pad + '  ' + child.text : serializeNode(child, indent + 1))
  }
  lines.push(`${pad}</${node.name}>`)
  return lines.join('\n')
}

function main() {
  const raw = readFileSync(sitemapPath, 'utf8')
  const root = parseXml(raw)

  if (root.name !== 'urlset') throw new Error(`根元素应为 urlset，实际为 ${root.name}`)
  const urls = root.children.filter((c) => c.name === 'url')
  if (urls.length !== root.children.length || urls.length === 0) {
    throw new Error('urlset 只能包含 url 子元素，且不能为空')
  }
  for (const [i, urlNode] of urls.entries()) {
    const locs = urlNode.children.filter((c) => c.name === 'loc')
    if (locs.length !== 1 || locs[0].children.length !== 1) {
      throw new Error(`第 ${i + 1} 个 <url> 缺少唯一的 <loc>`)
    }
  }

  // 规范根元素命名空间：保留 sitemap/0.9 + xhtml + image，移除 news / video
  root.attrs = Object.fromEntries(ROOT_NS)

  const formatted = `${XML_DECL}\n${serializeNode(root, 0)}\n`
  if (formatted === raw) {
    console.log(`[format-sitemap] 已合规（${urls.length} URL / ${raw.split('\n').length - 1} 行 / ${Buffer.byteLength(raw)} B），无需重写`)
    return
  }

  const tmp = `${sitemapPath}.tmp-${process.pid}`
  try {
    writeFileSync(tmp, formatted, 'utf8')
    renameSync(tmp, sitemapPath)
  } catch (err) {
    try { unlinkSync(tmp) } catch { /* 忽略清理失败 */ }
    throw err
  }
  console.log(
    `[format-sitemap] 已格式化：${urls.length} URL / ${formatted.split('\n').length - 1} 行 / ${Buffer.byteLength(formatted)} B（移除 news/video xmlns）`,
  )
}

main()
