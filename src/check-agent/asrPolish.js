/* ASR 口播稿优化与板书规范化引擎
   严格遵循规范：
   1. 口播稿为纯文字，可直接导入 TTS 自然朗读；绝不包含任何控制标签或占位符
   2. 阿拉伯数字保留阿拉伯数字，不改写为中文数字（如 15分之7 不写成 十五分之七）
   3. 小数：整数部分保留阿拉伯数字，小数点读"点"，小数部分逐位读汉字（如 3.14 -> 3点一四，0.05 -> 0点零五）
   4. 分数：先读分母再读分子，保留阿拉伯数字（\frac{7}{15} -> 15分之7，1\frac{1}{2} -> 1又2分之1）
   5. 根号/幂次：√9 -> 根号9，a² -> a的平方，a³ -> a的立方，a^4 -> a的4次方
   6. 运算符：+ 读作"加"，- 读作"减"，×/x 读作"乘以"，÷/.-. 读作"除以"，= 读作"等于"
   7. 区分未知数 X（直接读 X）与乘法 x（读作"乘以"）
   8. 括号必须读出"括号里"
   9. 板书口径（现行宪法，Agent B 契约 §4.1 / Check Agent §4 同源）：乘法统一小写 x；除号 .-.；
      分数一律 \frac{分子}{分母}——程序把漏写的 a/b 升为 \frac 只是兜底，不是允许的写法；平方立方 ² ³；零 KaTeX。
      （2026-10-24 旧教义"分数写 a/b 纯字符"已于 2026-12-04 勘误废除，现行真源为契约 §5.1 分数板书口径）
   ★ 本引擎只做三件事：数学符号→中文读音转换（不重写句式、不动口癖毛料）、板书符号归一（superFilter 唯一真源）、
     落笔时机语义校准；不做文风润色——Check Agent prompt §3 同口径：保留口癖/犹豫/接话/轻微重复，不润色成教案。
*/

import { formatMathSpeechToChinese } from '../lib/mathAsrConverter.js'
import { HAND_LIFT_GAP_MS, RHYTHM_SPEECH_SEC_PER_CHAR, calculateBoardWritingDuration, countCharacters } from '../agent-b-v2/timing.js'
import { normalizeBoardLine } from '../utils/superFilter.js'

// 起笔秒/字系数：与 Agent B 契约 §3.1.1/§5（src/agent-b-v2/prompt.js 单文件）、Check Agent §6、PROTECTED_ZONES §0.2 同一把尺（0.26 秒/字，保守预算口径）；
// 有实测 audioDurationMs 时以实测窗口为准，不用此系数。旧 0.375（160字/分）会把手起笔推晚 1.4 倍，已废。
const FALLBACK_SEC_PER_CHAR = RHYTHM_SPEECH_SEC_PER_CHAR

/**
 * 优化单行 speech 口播稿文本（结合数学算式口播转换库）
 */
export function polishSpeechText(rawSpeech) {
  if (!rawSpeech || typeof rawSpeech !== 'string') return ''
  return formatMathSpeechToChinese(rawSpeech)
}

/**
 * 规范化板书 board 文本 —— ★ 2026-10-24 起归一到 superFilter 唯一真源（normalizeBoardLine）
 * ★ Task 43 全局归一（夏夏拍板「全局归一化过，不要冲突」）历史脉络：旧版在此手抄了
 *   乘号替换 + a/b→\frac 两套平行正则（自带小数/单位负向断言保护），与真源 superFilter ⑩ 形成
 *   第三套平行实现——重复即多余，多余即没有价值，本版销账：Check 落库口径 = superFilter 口径
 *   = 存储单一方言（÷→.-.、×→x、a/b→\frac、^2→² 全走真源 12 步）。
 * - 乘法统一小写 x；除号 .-.；分数 \frac 堆叠 DSL；板书零 KaTeX（题干除外）
 */
export function normalizeBoardContent(content) {
  if (!content || typeof content !== 'string') return ''
  return normalizeBoardLine(content)
}

/**
 * 语义板书时机估算器：
 * 结合口播与板书内容，寻找最自然的落笔关键词，换算为本行语音播放后的秒数
 * （兑位口径：按 FALLBACK_SEC_PER_CHAR = 0.26 秒/字，与 Agent B 契约 §3.1.1/§5（src/agent-b-v2/prompt.js）同尺；有实测音频以实测窗口为准）
 */
export function estimateKeywordStartDelay(speech, boardContent, stage) {
  if (stage === '题目' || !boardContent || !boardContent.trim()) return 0
  const cleanSpeech = String(speech || '').trim()
  if (!cleanSpeech) return 0

  // 1. 寻找明确引导落笔的触发词/短语
  const triggerPatterns = [
    /写下/, /列出/, /列式/, /写成/, /记作/, /公式是/, /关系是/, /算式是/,
    /等于/, /算出来/, /算得/, /得出/, /得到/, /也就是/, /计算得到/,
    /代入/, /先算/, /再算/, /可以写成/, /设/
  ]

  let bestIndex = -1

  for (const pattern of triggerPatterns) {
    const match = pattern.exec(cleanSpeech)
    if (match && match.index > 0) {
      if (bestIndex === -1 || match.index < bestIndex) {
        bestIndex = match.index
      }
    }
  }

  // 2. 若未匹配到引导词，尝试寻找板书中的核心数字或未知数在口播中的第一次出现位置
  if (bestIndex === -1) {
    const numbers = boardContent.match(/\b\d+(?:\.\d+)?\b/g)
    if (numbers && numbers.length) {
      for (const num of numbers) {
        const idx = cleanSpeech.indexOf(num)
        if (idx > 2 && (bestIndex === -1 || idx < bestIndex)) {
          bestIndex = idx
        }
      }
    }
  }

  // 若找到动笔关键词且不是第0字，按兑底秒/字系数计算（真源派生，防散）
  if (bestIndex > 2) {
    const calculatedSec = Number((bestIndex * FALLBACK_SEC_PER_CHAR).toFixed(1))
    return Math.min(20.0, Math.max(0.5, calculatedSec))
  }

  // 开口第一个词就是板面内容或短句（≤14 字）：按契约 §5 一律 0 起笔（给 1.0s 会变成人为延迟落笔）
  return 0
}

/**
 * 对整套 rows 进行完整的 ASR 与板书规范化处理
 * 返回 { rows, changes }
 */
/**
 * 行窗预算钳制：起笔不得挤掉书写与抬笔（与 Agent B 契约 §3.1.1（src/agent-b-v2/prompt.js）同一判据）
 * 超窗时不伪造 delay，交给 auditRowTiming/报告要求拆板。
 */
function clampDelayToWindow(delaySec, speech, boardContent, row) {
  const measured = Number(row?.audioDurationMs)
  const winMs = Number.isFinite(measured) && measured > 0
    ? measured
    : countCharacters(speech) * RHYTHM_SPEECH_SEC_PER_CHAR * 1000
  const boardMs = calculateBoardWritingDuration(boardContent)
  const maxSec = (winMs - boardMs - HAND_LIFT_GAP_MS) / 1000
  if (!(maxSec > 0.1)) return { delay: 0, overflow: true }
  return { delay: Math.max(0, Math.min(delaySec, Math.floor(maxSec * 10) / 10)), overflow: false }
}

export function polishRowsASR(originalRows) {
  if (!Array.isArray(originalRows)) return { rows: [], changes: [] }

  const changes = []
  const polishedRows = originalRows.map((origRow, index) => {
    const rowNum = index + 1
    const stage = origRow?.stage || ''
    const origSpeech = String(origRow?.speech || '')
    const polishedSpeech = polishSpeechText(origSpeech)

    if (origSpeech !== polishedSpeech) {
      changes.push({
        row: rowNum,
        field: 'speech',
        before: origSpeech,
        after: polishedSpeech,
        reason: 'ASR 口播纯文字优化：转换数学符号为自然中文读法、规范小数与分数读音',
      })
    }

    let origBoardObj = origRow?.board
    let newBoard = origBoardObj

    if (typeof origBoardObj === 'string') {
      const normalizedStr = normalizeBoardContent(origBoardObj)
      if (normalizedStr !== origBoardObj) {
        changes.push({
          row: rowNum,
          field: 'board',
          before: origBoardObj,
          after: normalizedStr,
          reason: '板书符号规范化：乘法统一为小写 x，规范分数与公式',
        })
      }
      const estDelay = clampDelayToWindow(estimateKeywordStartDelay(polishedSpeech, normalizedStr, stage), polishedSpeech, normalizedStr, origRow)
      if (estDelay.overflow) {
        changes.push({ row: rowNum, field: 'board_timing', before: normalizedStr, after: normalizedStr, reason: '板面+抬笔超出行口播窗口：起笔已压到 0 仍装不下，必须拆板或压铺垫（音画同步宪法 §6）' })
      } else if (estDelay.delay > 0) {
        changes.push({
          row: rowNum,
          field: 'board_timing',
          before: '+0.0s (开播即显)',
          after: `+${estDelay.delay.toFixed(1)}s`,
          reason: `语义校准板书时机：按口播节奏与行窗预算换算约 +${estDelay.delay.toFixed(1)}s 落笔（边念边写）`,
        })
      }
      newBoard = {
        content: normalizedStr,
        startDelay: estDelay.delay,
      }
    } else if (origBoardObj && typeof origBoardObj === 'object') {
      const origContent = String(origBoardObj.content || '')
      const normalizedContent = normalizeBoardContent(origContent)
      if (origContent !== normalizedContent) {
        changes.push({
          row: rowNum,
          field: 'board',
          before: origContent,
          after: normalizedContent,
          reason: '板书符号规范化：乘法统一为小写 x，规范分数与公式',
        })
      }

      let currentDelay = origBoardObj.startDelay
      if (typeof currentDelay === 'number' && currentDelay > 0) {
        // 模型或人工已显式设定时机，保留
      } else if (normalizedContent && stage !== '题目') {
        const estDelay = clampDelayToWindow(estimateKeywordStartDelay(polishedSpeech, normalizedContent, stage), polishedSpeech, normalizedContent, origRow)
        if (estDelay.overflow) {
          changes.push({ row: rowNum, field: 'board_timing', before: normalizedContent, after: normalizedContent, reason: '板面+抬笔超出行口播窗口：起笔已压到 0 仍装不下，必须拆板或压铺垫（音画同步宪法 §6）' })
        } else if (estDelay.delay > 0 && (!currentDelay || currentDelay === 0)) {
          changes.push({
            row: rowNum,
            field: 'board_timing',
            before: '+0.0s (开播即显)',
            after: `+${estDelay.delay.toFixed(1)}s`,
            reason: `语义校准板书时机：按口播节奏与行窗预算换算约 +${estDelay.delay.toFixed(1)}s 落笔（边念边写）`,
          })
          currentDelay = estDelay.delay
        }
      }

      newBoard = {
        content: normalizedContent,
        startDelay: currentDelay !== undefined ? currentDelay : 0,
      }
    }


    // 返回行只带 4 内容字段，音频三字段被洗掉；此处按索引回填原行音频，
    // 防止「ASR 规范化 → 应用 → 导出/播放哑巴」链路
    const keepAudio = {}
    if (typeof origRow?.audioUrl === 'string' && origRow.audioUrl !== '') keepAudio.audioUrl = origRow.audioUrl
    if (Number(origRow?.audioDurationMs) > 0) {
      keepAudio.audioDurationMs = Math.round(Number(origRow.audioDurationMs))
      keepAudio.duration = origRow.duration
    }

    return {
      stage,
      speech: polishedSpeech,
      board: newBoard,
      actionSpec: Array.isArray(origRow?.actionSpec) ? origRow.actionSpec : [],
      ...keepAudio,
    }
  })

  return { rows: polishedRows, changes }
}


export function polishBoardSpacing(rows, changes = []) {
  return { rows: Array.isArray(rows) ? rows : [], changes }
}
