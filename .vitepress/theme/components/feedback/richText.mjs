/**
 * 评论 / 正文富文本渲染器（T-CommentLinkRender，三仓同语义：docs / admin / jvtools-home 各带一份）。
 *
 * 口径：escape-first + 白名单替换。
 *   1. 整体转义 `& < > "`（`&` 最先），全程不产生原始 HTML；
 *   2. 围栏代码块 ```` ``` ```` 内不做任何替换，只保留缩进与换行；
 *   3. 其余文本按行处理：行内 code → Markdown 链接 → 裸 URL → 加粗 → 行首 `## ` 标题；
 *   4. href 只放行 `http` / `https`，`javascript:` 等 scheme 一律留字面量。
 *
 * 纯 ESM、零第三方依赖，可直接 `node` 跑（见 scripts/check-rich-text.mjs）。
 */

const ESCAPE_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }

/** 行内 code 与链接先换成占位符，避免被后面的裸 URL / 加粗二次处理 */
const PH = '\u0000'
const PH_RE = /\u0000(\d+)\u0000/g

/** 裸 URL：到空白 / `<` / `>` / `"` / `'` 为止；已转义的实体（&lt; &gt; &quot;）与占位符同样终止 */
const BARE_URL_RE = /https?:\/\/(?:(?!&(?:lt|gt|quot);)[^\s<>"'\u0000])+/g
/** 尾随标点不吞进链接：半角 `.,;:!?)` 与全角 `。，；：！？）` */
const TRAILING_PUNCT_RE = /[.,;:!?)。，；：！？）]+$/
/** 行内 code：内部不再解析，整体换成占位符 */
const INLINE_CODE_RE = /`([^`\n]+)`/g
/** Markdown 链接：只认 http / https，其它 scheme 不匹配即原样留字面量 */
const MD_LINK_RE = /\[([^\]\n]+)\]\((https?:\/\/[^)\s\u0000]+)\)/g
/** 加粗：不跨行、不跨另一个 `*` 段 */
const BOLD_RE = /\*\*([^\n]+?)\*\*/g

function anchor(url, label) {
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`
}

/** 单行内联渲染（入参已转义，且不含围栏） */
function renderInlineLine(line) {
  if (!line) return ''

  const slots = []
  const hold = (html) => {
    slots.push(html)
    return `${PH}${slots.length - 1}${PH}`
  }

  let out = line
  // a. 行内 code
  out = out.replace(INLINE_CODE_RE, (_, code) => hold(`<code>${code}</code>`))
  // b. Markdown 链接（锚文本原样，URL 已转义）
  out = out.replace(MD_LINK_RE, (_, label, url) => hold(anchor(url, label)))
  // c. 裸 URL：尾随标点回吐到链接外
  out = out.replace(BARE_URL_RE, (match) => {
    const url = match.replace(TRAILING_PUNCT_RE, '')
    if (!url) return match
    return hold(anchor(url, url)) + match.slice(url.length)
  })
  // d. 加粗
  out = out.replace(BOLD_RE, '<strong>$1</strong>')
  // e. 行首 `## ` 整行包 h3（行内已处理完）
  if (out.startsWith('## ') && out.length > 3) out = `<h3>${out.slice(3)}</h3>`

  // 回填占位符（一次性替换，避免替换结果再被扫描）
  return out.replace(PH_RE, (_, idx) => slots[Number(idx)])
}

function renderTextLines(lines) {
  return lines.map(renderInlineLine).join('<br>')
}

/**
 * 把评论 / 帖子正文渲染成安全 HTML。
 * @param {unknown} text 原始文本（null / undefined 按空串处理）
 * @returns {string} 已转义、可直接 v-html 的 HTML
 */
export function renderRichText(text) {
  const src = String(text ?? '').replace(/\r\n?/g, '\n')
  if (!src) return ''

  // 1. 先整体转义：& 最先，单趟替换即等价于「& 优先」的顺序替换
  const escaped = src.replace(/[&<>"]/g, (ch) => ESCAPE_MAP[ch])

  // 2. 按行扫描切块：围栏代码块单独成块，其余行交给行内渲染
  const lines = escaped.split('\n')
  const blocks = []
  let textLines = []
  let i = 0

  while (i < lines.length) {
    if (lines[i].trim().startsWith('```')) {
      if (textLines.length) {
        const html = renderTextLines(textLines)
        if (html) blocks.push(html)
        textLines = []
      }
      i += 1
      const codeLines = []
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i += 1
      }
      if (i < lines.length) i += 1 // 吃掉闭合围栏；未闭合的围栏按到文末处理
      blocks.push(`<pre class="rt-pre"><code>${codeLines.join('\n')}</code></pre>`)
    } else {
      textLines.push(lines[i])
      i += 1
    }
  }
  if (textLines.length) {
    const html = renderTextLines(textLines)
    if (html) blocks.push(html)
  }

  // 3. 块之间保留一个 <br>：pre 块不会被 <br> 拆开
  return blocks.join('<br>')
}

export default renderRichText
