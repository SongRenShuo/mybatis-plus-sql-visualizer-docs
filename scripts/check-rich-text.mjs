// T-CommentLinkRender 渲染器断言（docs 仓）。
// 纯函数、无依赖：node scripts/check-rich-text.mjs
// 三仓（docs / admin / jvtools-home）断言表一致，语义不漂。
// 任一用例失败退出码 1，并打印 PASS/FAIL 计数。
import { renderRichText } from '../.vitepress/theme/components/feedback/richText.mjs'

const A_OPEN = 'target="_blank" rel="noopener noreferrer"'
const results = []

function check(name, fn) {
  try {
    const detail = fn()
    results.push({ name, ok: true, detail: '' })
    console.log(`PASS  ${name}`)
  } catch (err) {
    results.push({ name, ok: false, detail: err.message })
    console.log(`FAIL  ${name}\n      ${err.message}`)
  }
}

function eq(actual, expected, label = '输出') {
  if (actual !== expected) throw new Error(`${label} 期望 ${JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}`)
}

function ok(cond, message) {
  if (!cond) throw new Error(message)
}

/** 取所有 <a> 内部文本（用于断言「标点在链接外」） */
function anchorTexts(html) {
  return [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map((m) => m[1])
}

/** 取所有 <pre> 内部内容（用于断言代码块内不解析） */
function preBlocks(html) {
  return [...html.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/g)].map((m) => m[1])
}

// ---- 1. 裸 URL 自动链接 + 尾随中文标点不吞进链接 ----
check('1 裸 URL 自动链接（尾随 。 在链接外）', () => {
  const out = renderRichText('见 https://youtrack.jetbrains.com/issue/IJPL-266173 。')
  const expected =
    `见 <a href="https://youtrack.jetbrains.com/issue/IJPL-266173" ${A_OPEN}>` +
    'https://youtrack.jetbrains.com/issue/IJPL-266173</a> 。'
  eq(out, expected)
  ok(!anchorTexts(out).some((t) => t.includes('。')), '。 被吞进了 <a> 锚文本')
})

// ---- 2. Markdown 链接 ----
check('2 Markdown 链接（锚文本 + http/https href）', () => {
  const out = renderRichText('[PR #4769](https://github.com/JetBrains/ultimate/pull/4769)')
  eq(out, `<a href="https://github.com/JetBrains/ultimate/pull/4769" ${A_OPEN}>PR #4769</a>`)
  ok(anchorTexts(out).includes('PR #4769'), '锚文本不是 PR #4769')
})

// ---- 3. 行内 code ----
check('3 行内 code', () => {
  eq(renderRichText('跑一下 `npm test` 看看'), '跑一下 <code>npm test</code> 看看')
})

// ---- 4. 围栏代码块：内部不解析链接 / 加粗 / 换行，只转义 ----
check('4 围栏代码块（转义 + 不解析链接）', () => {
  const src = '说明\n```\n<script>alert(1)</script>\nhttps://x.test\n**不加粗**\n```\n尾部'
  const out = renderRichText(src)
  ok(out.includes('<pre class="rt-pre"><code>'), '缺少 <pre class="rt-pre"><code>')
  ok(out.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), '代码块内 <script> 未转义')
  ok(!out.includes('<script'), '代码块内出现原始 <script>')
  ok(out.includes('https://x.test'), '代码块内 URL 文本丢失')
  ok(out.includes('**不加粗**'), '代码块内加粗被误解析')
  const [pre] = preBlocks(out)
  ok(!pre.includes('<a '), `代码块内出现 <a>：${pre}`)
  ok(pre.includes('\n'), '代码块内换行被破坏')
  ok(out.includes('说明<br><pre'), 'pre 块与相邻文本之间缺少 <br>')
  ok(out.includes('</pre><br>尾部'), 'pre 块与相邻文本之间缺少 <br>')
})

// ---- 5. 加粗 ----
check('5 加粗', () => {
  eq(renderRichText('这是 **加粗** 文本'), '这是 <strong>加粗</strong> 文本')
})

// ---- 6. 行首 ## 标题 ----
check('6 行首 ## 标题', () => {
  eq(renderRichText('## 标题'), '<h3>标题</h3>')
  eq(renderRichText('正文\n## 小标题'), '正文<br><h3>小标题</h3>')
  eq(renderRichText('行内 ## 不算标题'), '行内 ## 不算标题')
})

// ---- 7. 换行 ----
check('7 换行 → <br>', () => {
  eq(renderRichText('a\nb'), 'a<br>b')
  eq(renderRichText('a\r\nb'), 'a<br>b')
  eq(renderRichText('a\rb'), 'a<br>b')
})

// ---- 8. 危险 scheme 一律不产生链接 ----
check('8 javascript: 不产生 <a>', () => {
  const out = renderRichText('[x](javascript:alert(1))')
  ok(!out.includes('<a '), `Markdown 形式产生了 <a>：${out}`)
  eq(out, '[x](javascript:alert(1))')

  const bare = renderRichText('javascript:alert(1)')
  ok(!bare.includes('<a '), `裸形式产生了 <a>：${bare}`)
  eq(bare, 'javascript:alert(1)')
})

// ---- 9. 原始 HTML 全部转义 ----
check('9 原始 HTML 转义', () => {
  const out = renderRichText('<img src=x onerror=alert(1)>')
  ok(out.includes('&lt;img'), `未转义成 &lt;img：${out}`)
  ok(!out.includes('<img'), '出现原始 <img>')
  eq(out, '&lt;img src=x onerror=alert(1)&gt;')
})

// ---- 补充用例（同语义护栏） ----
check('10 转义顺序：& 最先，双引号也转义', () => {
  eq(renderRichText('a & b < c > d " e'), 'a &amp; b &lt; c &gt; d &quot; e')
  eq(renderRichText('&lt;'), '&amp;lt;')
})

check('11 裸 URL 尾随半角标点不吞进链接', () => {
  const out = renderRichText('see https://x.test/a. and https://x.test/b)')
  ok(anchorTexts(out).includes('https://x.test/a'), `a 的锚文本不对：${out}`)
  ok(anchorTexts(out).includes('https://x.test/b'), `b 的锚文本不对：${out}`)
  ok(out.includes('</a>. and'), `句点被吞进链接：${out}`)
})

check('12 URL 中的 & 转义进 href 与锚文本', () => {
  const out = renderRichText('https://x.test/p?a=1&b=2')
  eq(
    out,
    `<a href="https://x.test/p?a=1&amp;b=2" ${A_OPEN}>https://x.test/p?a=1&amp;b=2</a>`
  )
})

check('13 行内 code 内不解析链接 / 加粗', () => {
  eq(renderRichText('`https://x.test` 与 `**x**`'), '<code>https://x.test</code> 与 <code>**x**</code>')
})

check('14 加粗包裹 Markdown 链接', () => {
  eq(
    renderRichText('**[x](https://x.test)**'),
    `<strong><a href="https://x.test" ${A_OPEN}>x</a></strong>`
  )
})

check('15 裸 URL 终止符按口径（* 不属于终止符，三仓一致不开特例）', () => {
  const out = renderRichText('**https://x.test**')
  ok(anchorTexts(out).includes('https://x.test**'), `与口径不符：${out}`)
})

check('16 空值 / null 兜底', () => {
  eq(renderRichText(null), '')
  eq(renderRichText(undefined), '')
  eq(renderRichText(''), '')
})

check('17 未闭合围栏按到文末处理', () => {
  const out = renderRichText('前言\n```js\nhttps://x.test')
  ok(out.startsWith('前言<br><pre class="rt-pre"><code>'), `围栏未闭合处理不对：${out}`)
  ok(!preBlocks(out)[0].includes('<a '), '未闭合围栏内解析了链接')
  ok(!out.includes('```'), '围栏标记残留')
})

check('18 语言名被忽略，围栏前后文本照常渲染', () => {
  const out = renderRichText('前 https://a.test\n```ts\nconst a = 1\n```\n后 https://b.test')
  ok(out.includes('href="https://a.test"'), '围栏前文本未渲染链接')
  ok(out.includes('href="https://b.test"'), '围栏后文本未渲染链接')
  ok(out.includes('<pre class="rt-pre"><code>const a = 1</code></pre>'), `代码块内容不对：${out}`)
})

// ---- 汇总 ----
const passed = results.filter((r) => r.ok).length
const failed = results.length - passed
console.log(`\n[rich-text] PASS ${passed} / FAIL ${failed}（共 ${results.length} 条）`)
if (failed > 0) process.exit(1)
console.log('[rich-text] ALL PASS')
