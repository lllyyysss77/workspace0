/**
 * rowTiming.js — Check Agent 的行内/行间板书时间测算（确定性审计，不交给模型做算术）
 *
 * 口径（与 Agent B 契约 §3.1.1/§5（src/agent-b-v2/prompt.js 单文件）、Check Agent §6、PROTECTED_ZONES §0.2 同一把尺）：
 *   板书 240ms/字（BASE_CHAR_WRITE_MS，row-player 真源）
 *   口播预算 0.26 秒/字（RHYTHM_SPEECH_SEC_PER_CHAR；有实测 audioDurationMs 以实测为准）
 *   抬笔 1 秒（HAND_LIFT_GAP_MS）
 *
 * 行时间轴：开口 t=0 → startDelay 落笔 → +板长 收笔 → +1s 抬笔 → 本行口播结束。
 * 互斥判据：抬笔时刻 ≤ 本行口播窗口。超窗 = 书写压进下一行开头（两行同时写 / 下一行被挤），
 * 播放器只能压缩书写或错拍，必须报给模型拆板或压铺垫。
 */
import {
  HAND_LIFT_GAP_MS,
  RHYTHM_SPEECH_SEC_PER_CHAR,
  calculateBoardWritingDuration,
  countCharacters,
} from '../agent-b-v2/timing.js'

const TOLERANCE_MS = 50

function boardContentOf(row) {
  return String(row?.board?.content ?? (typeof row?.board === 'string' ? row.board : '')).trim()
}

function speechWindowMs(row, speech) {
  const measured = Number(row?.audioDurationMs)
  if (Number.isFinite(measured) && measured > 0) {
    return { ms: Math.round(measured), source: '实测音频' }
  }
  const chars = countCharacters(speech)
  return { ms: Math.max(0, Math.round(chars * RHYTHM_SPEECH_SEC_PER_CHAR * 1000)), source: '0.26秒/字估算' }
}

/**
 * 审计整表：逐行算书写窗口 + 相邻行是否互斥。
 * @param {Array} rows
 * @returns {Array<{path: string, from: string, msg: string}>} 违规列表，空数组 = 合规
 */
export function auditRowTiming(rows) {
  if (!Array.isArray(rows)) return []
  const violations = []
  let prev = null // { liftEndMs, windowMs } —— 上一有板行的收笔（含抬笔）与本行窗口

  rows.forEach((row, i) => {
    const at = `rows[${i}]`
    const content = boardContentOf(row)
    if (!content) return // 空板行不占手，不影响互斥

    const speech = String(row?.speech || '')
    const delayMs = Math.max(0, Number(row?.board?.startDelay) || 0) * 1000
    const writeMs = calculateBoardWritingDuration(content)
    const liftEnd = delayMs + writeMs + HAND_LIFT_GAP_MS
    const win = speechWindowMs(row, speech)

    if (win.ms > 0 && delayMs >= win.ms) {
      violations.push({
        path: at + '.board.startDelay',
        from: '音画同步宪法 §6',
        msg: `起笔 ${(delayMs / 1000).toFixed(1)}s 已到/超过本行口播 ${(win.ms / 1000).toFixed(1)}s（${win.source}），板还没落笔行就讲完了——压铺垫或拆板`,
      })
    }

    if (win.ms > 0 && liftEnd > win.ms + TOLERANCE_MS) {
      violations.push({
        path: at + '.board',
        from: '音画同步宪法 §6',
        msg: `板书收笔+抬笔 ${(liftEnd / 1000).toFixed(1)}s 超出本行口播 ${(win.ms / 1000).toFixed(1)}s（${win.source}）${((liftEnd - win.ms) / 1000).toFixed(1)}s——书写会压进下一行开头，必须压铺垫或把板拆到下一行`,
      })
    }

    // 行间互斥：上一行的抬笔必须早于本行落笔（跨行时间轴按行串行相加）
    if (prev && prev.windowMs > 0) {
      const gapMs = prev.windowMs + delayMs - prev.liftEndMs
      if (gapMs < -TOLERANCE_MS) {
        violations.push({
          path: at + '.board',
          from: '音画同步宪法 §6',
          msg: `与第 ${i} 行板书时间重叠 ${(-gapMs / 1000).toFixed(1)}s：上一行还没抬笔，本行就起笔了`,
        })
      }
    }

    prev = { liftEndMs: liftEnd, windowMs: win.ms }
  })

  return violations
}
