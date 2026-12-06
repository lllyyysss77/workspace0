// Agent B 双附图端到端冒烟测试：
// 1) 起 echo 假上游（记录收到的 messages，返回最小合法 rows JSON）
// 2) POST /api/agent-b-v2/generate（handoff 带 screenshotUrl + sourceImageUrl）
// 3) 断言：userContent 里有 2 个 image_url、附图1/附图2 文本标签、sourceImageAttached=true
import http from 'node:http'
import { readFileSync, copyFileSync } from 'node:fs'

const captured = []
const echo = http.createServer((req, res) => {
  let body = ''
  req.on('data', (c) => { body += c })
  req.on('end', () => {
    captured.push({ url: req.url, body: JSON.parse(body) })
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({
      choices: [{ message: { role: 'assistant', content: JSON.stringify({ rows: [{ stage: '题目', speech: '我们看这道题。', board: '', actionSpec: [] }] }) }, finish_reason: 'stop' }],
      usage: { total_tokens: 10 },
    }))
  })
})
await new Promise((r) => echo.listen(3999, '127.0.0.1', r))

// 造一张原图档（复用现有快照）
copyFileSync(new URL('../public/pic/shot-20261204-051819-059.jpg', import.meta.url), new URL('../public/pic/source-smoke-20261205.jpg', import.meta.url))  // 路径由脚本位置推导

const handoff = {
  handoffVersion: 1,
  problemText: '如图，求阴影部分面积。',
  screenshotUrl: '/pic/shot-20261204-051819-059.jpg',
  sourceImageUrl: '/pic/source-smoke-20261205.jpg',
  keepOriginal: true,
  imageKind: 'has_diagram',
  boardPlan: { canvas: { w: 1726, h: 980 }, question: { x: 6, y: 13, w: 40.4 } },
}

const resp = await fetch('http://127.0.0.1:3000/api/agent-b-v2/generate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    endpoint: 'http://127.0.0.1:3999/v1/chat/completions',
    apiKey: 'test-key',
    model: 'test-model',
    handoff,
  }),
})
const data = await resp.json()
echo.close()

const up = captured[0]?.body
const userContent = up?.messages?.find((m) => m.role === 'user')?.content || []
const images = userContent.filter((c) => c.type === 'image_url')
const labels = userContent.filter((c) => c.type === 'text' && /附图[12]/.test(c.text)).map((c) => c.text.slice(0, 18))
const summaryText = userContent.find((c) => c.type === 'text' && c.text.includes('画布舞台感知与内容排版提醒'))?.text || ''

console.log('== 上游收到 ==')
console.log('image_url 数量:', images.length, '| 标签:', JSON.stringify(labels))
// 顺序断言：每个 image 紧邻其前一个 text 应是配对标签（附图1·原题图片 → 原图；附图2·画布整版快照 → 快照）
let pairOk = true
userContent.forEach((c, i) => {
  if (c.type === 'image_url') {
    const prev = userContent[i - 1]
    if (!prev || prev.type !== 'text') pairOk = false
  }
})
const srcImgIdx = userContent.findIndex((c, i) => c.type === 'image_url' && userContent[i - 1]?.text?.includes('附图1·原题图片'))
const shotImgIdx = userContent.findIndex((c, i) => c.type === 'image_url' && userContent[i - 1]?.text?.includes('附图2·画布整版快照'))
console.log('附图配对与顺序: 原图 idx=' + srcImgIdx + ' 快照 idx=' + shotImgIdx, (srcImgIdx >= 0 && shotImgIdx > srcImgIdx && pairOk) ? '→ 正确（原图在前）' : '→ 异常')
console.log('stageSummary 提及原题图片:', summaryText.includes('原题图片(sourceImageUrl)') ? '是' : '否')
console.log('stageSummary 提及已附原图:', /原题图片.*已随本请求附上用户上传原图/.test(summaryText) ? '是' : '否')
if (!summaryText.includes('原题图片')) {
  console.log('--- stageSummary 全文（诊断）---')
  console.log(summaryText)
}
console.log('== API 响应 ==')
console.log('ok:', data.ok, '| imageAttached:', data.imageAttached, '| sourceImageAttached:', data.sourceImageAttached, '| rows:', data.rows?.length)
console.log('handoff JSON 里含 sourceImageUrl 字段说明:', up?.messages?.some((m) => m.role === 'user' && JSON.stringify(m.content).includes('_sourceImageUrl_说明')) ? '是' : '否')

const pass = images.length === 2 && data.ok && data.sourceImageAttached === true && data.imageAttached === true && labels.length === 2
  && srcImgIdx >= 0 && shotImgIdx > srcImgIdx && pairOk
  && summaryText.includes('原题图片(sourceImageUrl)') && up?.messages?.some((m) => JSON.stringify(m.content).includes('_sourceImageUrl_说明'))
console.log(pass ? '\nALL PASS' : '\nFAIL')
process.exit(pass ? 0 : 1)
