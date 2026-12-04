/* 同步李永乐单文件：契约段+附录段从 prompt.js 逐字节拷贝，风格层保留并修 timingPolicy 幽灵引用 */
import fs from 'node:fs'

const P = '/home/z/my-project/src/agent-b-v2/prompt.js'
const L = '/home/z/my-project/src/agent-b-v2/skills/liyongle-elementary/index.js'
const SPLIT = '\n\n---\n\n'

const pSrc = fs.readFileSync(P, 'utf8')
const lSrc = fs.readFileSync(L, 'utf8')

function extractTemplate(src) {
  const first = src.indexOf('`', src.indexOf('export const'))
  const last = src.lastIndexOf('`')
  if (first < 0 || last <= first) throw new Error('template not found')
  return { open: first, close: last, text: src.slice(first + 1, last) }
}
function split3(text) {
  const a = text.indexOf(SPLIT)
  const b = text.lastIndexOf(SPLIT)
  if (a < 0 || b < 0 || a === b) throw new Error('split failed')
  return [text.slice(0, a), text.slice(a + SPLIT.length, b), text.slice(b + SPLIT.length)]
}

const pt = extractTemplate(pSrc)
const lt = extractTemplate(lSrc)
const [pContract, , pAppendix] = split3(pt.text)
const [, lStyle, lAppendix] = split3(lt.text)

if (lContractOldCheck()) { /* noop guard */ }
function lContractOldCheck() { return lAppendix.length >= 0 }

// 修李永乐风格层的 timingPolicy 幽灵引用（契约里无该词，真源在渲染层）
let newStyle = lStyle
  .replace('speech 与 board 是否互斥分排（timingPolicy 见契约）？', 'speech 与 board 是否互斥分排（行内互斥见契约 §6）？')

const newText = pContract + SPLIT + newStyle + SPLIT + pAppendix
const out = lSrc.slice(0, lt.open + 1) + newText + lSrc.slice(lt.close)
fs.writeFileSync(L, out)

// 校验：重切后契约段与附录段与 prompt.js 逐字节一致
const lt2 = extractTemplate(fs.readFileSync(L, 'utf8'))
const [c2, s2, a2] = split3(lt2.text)
console.log('contract 同步:', c2 === pContract ? 'OK 逐字节相同' : 'FAIL')
console.log('appendix  同步:', a2 === pAppendix ? 'OK 逐字节相同' : 'FAIL')
console.log('style 保留:', s2.includes('# 李永乐小学风格层') && s2.includes('行内互斥见契约 §6') ? 'OK（含幽灵引用修复）' : 'FAIL')
console.log('旧错误规则残留（应为 0）:', (c2.match(/另起一行|列式与结果绝不同板/g) || []).length)
