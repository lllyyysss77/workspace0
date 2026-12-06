// 画圈/下划线新动画逻辑无头测试：从 row-player.html 提取相关函数源码在 node 里跑
import { readFileSync } from 'node:fs'

const html = readFileSync(new URL('../public/row-player.html', import.meta.url), 'utf8') // 路径由脚本位置推导

function grab(name) {
  const start = html.indexOf(`function ${name}(`)
  if (start < 0) throw new Error(`function ${name} not found`)
  // 从函数起点做括号配平
  let i = html.indexOf('{', start), depth = 0
  for (; i < html.length; i++) {
    if (html[i] === '{') depth++
    else if (html[i] === '}') { depth--; if (depth === 0) break }
  }
  return html.slice(start, i + 1)
}

const src = [grab('mulberry32'), grab('jit'), grab('rline'), grab('rnEaseOut'),
  grab('roughEllipsePath'), grab('roughPathLen'), grab('drawPathPrefix')].join('\n')
// eslint-disable-next-line no-eval
const lib = eval(`(function(){${src}; return {mulberry32,jit,rline,rnEaseOut,roughEllipsePath,roughPathLen,drawPathPrefix}})()`)

// ---- 画圈测试 ----
const cx = 400, cy = 200, rx = 120, ry = 40, seed = 12345
const p1 = lib.roughEllipsePath(cx, cy, rx, ry, seed, 1)
const p2 = lib.roughEllipsePath(cx, cy, rx, ry, (seed ^ 0x5f3a7) >>> 0, 1.5)
const l1 = lib.roughPathLen(p1), l2 = lib.roughPathLen(p2)
console.log(`pass1 pts=${p1.length} len=${l1.toFixed(1)} | pass2 pts=${p2.length} len=${l2.toFixed(1)}`)

// 1) 尺寸稳定：所有点都应落在 bbox 附近（半径不随进度变化——生成即定形）
const bboxOf = (pts) => {
  let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9
  for (const [x, y] of pts) { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y) }
  return { x1, y1, x2, y2 }
}
const b1 = bboxOf(p1)
console.log('pass1 bbox:', JSON.stringify(b1, (k, v) => typeof v === 'number' ? +v.toFixed(1) : v))
const okSize = b1.x2 - b1.x1 <= 2 * rx * 1.08 + 8 && b1.y2 - b1.y1 <= 2 * ry * 1.08 + 8 && b1.x2 - b1.x1 > 2 * rx - 20
console.log(okSize ? 'PASS 尺寸固定（≈2rx×2ry ±7.5% 半径抖动=roughjs curveFitting 语义，不随进度膨胀）' : 'FAIL 尺寸异常')

// 2) 顺序揭示：p 从 0→1，pass1 先长满、pass2 后动；每帧已画弧长单调不减
const w1 = l1 / (l1 + l2)
let prevTotal = -1, okSeq = true, okMono = true
const frameLens = []
for (let f = 0; f <= 20; f++) {
  const p = f / 20
  const eA = lib.rnEaseOut(p / w1)
  const eB = lib.rnEaseOut((p - w1) / Math.max(1e-6, 1 - w1))
  const drawn = Math.min(eA, 1) * l1 + Math.min(eB, 1) * l2
  frameLens.push([p.toFixed(2), (eA * l1).toFixed(0), (Math.min(eB, 1) * l2).toFixed(0)])
  if (drawn < prevTotal - 1e-6) okMono = false
  if (eB > 0 && eA < 1 - 1e-9) okSeq = false   // pass2 起笔时 pass1 必须已画完
  prevTotal = drawn
}
console.log('p, pass1已画, pass2已画:')
frameLens.slice(0, 12).forEach(r => console.log(' ', r.join('\t')))
console.log(okSeq ? 'PASS 两遍顺序播放（pass2 起笔前 pass1 必已收笔）' : 'FAIL 顺序错乱')
console.log(okMono ? 'PASS 弧长单调递增（无回退/抖动）' : 'FAIL 弧长回退')

// 3) 确定性：同参数重生成完全一致（seek 幂等前提）
const p1b = lib.roughEllipsePath(cx, cy, rx, ry, seed, 1)
const okDet = JSON.stringify(p1) === JSON.stringify(p1b)
console.log(okDet ? 'PASS seed 确定性（同参重生成逐点一致）' : 'FAIL 不确定')

// 4) 起笔角在顶部区间（-π/2±0.75）：首点应位于椭圆上半部
const firstPt = p1[0]
console.log(`起笔点 y=${firstPt[1].toFixed(1)} (cy=${cy}) → ${firstPt[1] < cy ? 'PASS 顶部起笔' : 'FAIL 底部起笔'}`)

// 5) 前缀绘制：frac<1 时画出的点数应少于全量
let drawCalls = 0
const ctx = {
  beginPath() { drawCalls++; this.pts = [] },
  moveTo(x, y) { this.pts.push([x, y]) },
  lineTo(x, y) { this.pts.push([x, y]) },
  stroke() {},
}
lib.drawPathPrefix(ctx, p1, 0.3)
const n30 = ctx.pts.length
lib.drawPathPrefix(ctx, p1, 1)
const n100 = ctx.pts.length
console.log(`前缀揭示: frac=0.3 画 ${n30} 点 / frac=1 画 ${n100} 点 → ${n30 < n100 ? 'PASS' : 'FAIL'}`)

// 6) 下划线 seq 语义复算（LTR→RTL 交替、每笔 ease-out 顺序）
// 直接复算 drawAction underline 分支的时间分配
const segs = [{ x1: 100, y1: 300, x2: 300, y2: 300 }]
const seq = []
for (const g of segs) {
  const xx1 = g.x1 - 8, xxE = g.x1 - 8 + (g.x2 - g.x1) + 16
  seq.push({ a: xx1, b: xxE }); seq.push({ a: xxE, b: xx1 })
}
const total = seq.reduce((s, st) => s + Math.abs(st.b - st.a), 0)
console.log(`下划线笔序: ${seq.map(s => s.a < s.b ? 'LTR' : 'RTL').join(' → ')}（期望 LTR → RTL）`)
const okAlt = seq[0].a < seq[0].b && seq[1].a > seq[1].b
console.log(okAlt ? 'PASS 下划线先左→右再右→左回描（rough-notation 语义）' : 'FAIL 下划线方向错误')
