/* Agent B 端到端实测验收入口（2026-12-04 设立，接棒已删的 accept-agent-b.mjs）
 * 真跑一轮生成：起服后对 /api/agent-b-v2/generate 发真实 handoff，逐项校验——
 *   附图状态 / 四区行数 / 开收场白 / keyFormulaList 关键公式落分析区 /
 *   分析解答区每行带板 / 一步算式连写（无单独「=结果」行）/ startDelay 预算零超窗 / 毛料口癖 / 数学答案
 * 用法：先 bun run dev 起服，再 node scripts/verify-agentb-live.mjs [handoff.json路径] [skillId]
 * 凭据走 server/http.js 内置兜底（DEFAULT_PRESET_*），脚本不接触明文 key。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const handoffPath = process.argv[2] || path.join(ROOT, 'var/handoff/handoff-20261204-031740-344.json')
const skillId = process.argv[3] || 'default-fallback'
const BASE = process.env.BASE_URL || 'http://localhost:3000'

const handoff = JSON.parse(fs.readFileSync(handoffPath, 'utf8'))
console.log(`── 真跑 Agent B ── handoff: ${path.basename(handoffPath)} | skill: ${skillId}`)
console.log(`题目: ${handoff.problemText}`)
console.log(`keyFormulaList: ${(handoff.knowledgeAnalysis?.keyFormulaList || []).join(' ； ')}`)

const t0 = Date.now()
const resp = await fetch(`${BASE}/api/agent-b-v2/generate`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ temperature: 0.8, skillId, handoff, canvasParams: handoff.canvasParams }),
})
const elapsed = ((Date.now() - t0) / 1000).toFixed(1)
const data = await resp.json().catch(() => null)
if (!resp.ok || !data?.ok) {
  console.log(`✗ HTTP ${resp.status} ${elapsed}s`, JSON.stringify(data)?.slice(0, 400))
  process.exit(1)
}
const rows = data.rows || data.data?.rows || []
console.log(`✓ HTTP 200 ${elapsed}s | imageAttached: ${data.imageAttached} | rows: ${rows.length}`)

const pass = []
const fail = []
const check = (name, cond, detail = '') => (cond ? pass : fail).push(name + (cond ? '' : ` —— ${detail}`))

// ① 四区分布与开收场
const byStage = {}
rows.forEach((r) => { byStage[r.stage] = (byStage[r.stage] || 0) + 1 })
console.log(`四区分布: ${JSON.stringify(byStage)}`)
check('首行开场白', rows[0]?.speech === '同学你好！很高兴为你讲解这道题！')
check('末行祝福', rows[rows.length - 1]?.speech === '路虽远，行则将至，加油！')

// ② keyFormulaList 关键公式落分析区（铁律 3）
const analysis = rows.filter((r) => r.stage === '分析')
const analysisBoard = analysis.map((r) => r.board?.content || '').join('\n')
const formulaHits = []
for (const kw of ['3/5'.replace('/', ''), '\\\\frac{3}{5}', 'x3', '×3', '3}{5']) formulaHits.push(analysisBoard.includes(kw))
check('分析区出现 3/5 分率（公式落板）', formulaHits.some(Boolean), `分析区板书:\n${analysisBoard}`)
check('分析区含单位1/对应量表述', /单位|对应/.test(analysisBoard))

// ③ 分析/解答区每行带板（§3.2）
const emptyBoard = rows.filter((r) => (r.stage === '分析' || r.stage === '解答') && !String(r.board?.content || '').trim())
check('分析/解答区每行带板', emptyBoard.length === 0, `空板 ${emptyBoard.length} 行: ${emptyBoard.map((r) => r.speech.slice(0, 12)).join(' / ')}`)

// ④ 一步算式连写（2026-12-04 用户拍板：列式连同等号与结果同行是标准板书；单独「=结果」行才是违规）
const loneResult = rows.filter((r) => /^=[\d（(]/.test(String(r.board?.content || '').trim()))
check('一步算式连写（无单独「=结果」行）', loneResult.length === 0, `单独结果行 ${loneResult.length} 行: ${loneResult.map((r) => r.board?.content).join(' / ')}`)
const concatCount = rows.filter((r) => /.=.*=/.test(String(r.board?.content || ''))).length
check('连写板书出现（一步一式连写在用）', concatCount >= 1, '解答区未出现连写算式，可能退回拆行写法')

// ⑤ startDelay 预算逐行复算（§4.3）
const over = []
rows.forEach((r, i) => {
  const speech = String(r.speech || '')
  const content = String(r.board?.content || '')
  if (!content) return
  const delay = Number(r.board?.startDelay || 0)
  const need = delay + content.length * 0.24 + 1
  const budget = speech.length * 0.26
  if (need > budget + 1e-9) over.push(`第${i + 1}行 need=${need.toFixed(2)}s > budget=${budget.toFixed(2)}s`)
})
check('startDelay 预算零超窗', over.length === 0, over.join('；'))

// ⑥ 毛料口癖抽检（附录 A1—A6 风格）
const allSpeech = rows.map((r) => r.speech).join('')
const quirks = (allSpeech.match(/咱们|对吧|对不对|哈|呢|呀|嗯|诶|好嘞|是不是/g) || []).length
check('口播毛料（口癖≥8 处）', quirks >= 8, `实为 ${quirks} 处`)
console.log(`毛料口癖命中: ${quirks} 处`)

// ⑦ 数学答案：上衣 400 元、裤子 240 元（160÷(1-3/5)=400，400×3/5=240）
const lastSolution = rows.filter((r) => r.stage === '解答').map((r) => r.board?.content + ' ' + r.speech).join('\n')
check('最终答案裤子=240元', /240/.test(lastSolution), lastSolution.slice(0, 300))

console.log('\n════ 验收报告 ════')
pass.forEach((p) => console.log('  ✓ ' + p))
if (fail.length) { fail.forEach((f) => console.log('  ✗ ' + f)); console.log(`${pass.length} PASS / ${fail.length} FAIL`); process.exit(1) }
console.log(`${pass.length} PASS / 0 FAIL —— 全绿`)
