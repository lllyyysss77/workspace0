import { getCheckAgentApiSnapshot } from '../lib/checkAgentApiConfig.js'
import { polishRowsASR } from './asrPolish.js'
// ponytail: 接入 skillViolations 5 技能红线校验 (不阻断, 进 changes 报告)
import { auditRowsBySkills } from './skillViolations.js'
// ponytail: 音画同步时间测算 —— 确定性审计（板长/抬笔/口播窗口/相邻行互斥），不指望模型算数
import { auditRowTiming } from './rowTiming.js'

function appendSkillWarnings(rows, changes) {
  return [
    ...(Array.isArray(changes) ? changes : []),
    ...auditRowsBySkills(rows).violations.map(violation => ({
      row: null,
      field: 'skillViolation',
      reason: `[${violation.from}] ${violation.msg} (路径: ${violation.path})`,
    })),
    ...auditRowTiming(rows).map(violation => ({
      row: null,
      field: 'board_timing',
      reason: `[${violation.from}] ${violation.msg} (路径: ${violation.path})`,
    })),
  ]
}

// 本地即时 ASR 润色
export function polishLocally(rows) {
  const local = polishRowsASR(rows)
  return { ...local, changes: appendSkillWarnings(local.rows, local.changes) }
}

// 本地 ASR 兜底返回块（三处降级分支同构，语义不变）
function buildLocalFallback(local) {
  return {
    rows: local.rows,
    changes: local.changes,
    model: 'local-asr-engine',
    usage: null,
    checkStatus: 'local_asr_polished',
    checkError: null,
  }
}

// 调用 Check Agent，返回建议结果（不自动应用，带本地 ASR 防超时兜底）
export async function checkAgentRows({ rows, mode } = {}) {
  const userSnap = getCheckAgentApiSnapshot()
  const isApiConfigured = Boolean(
    userSnap.apiKey &&
    userSnap.endpoint &&
    userSnap.model &&
    /^https?:\/\/.+\/chat\/completions\/?$/i.test(userSnap.endpoint)
  )

  // 如果用户选择纯快速 ASR 模式，或者未配置大模型 API，直接在前端秒级完成
  if (mode === 'asr_fast' || !isApiConfigured) {
    return buildLocalFallback(polishLocally(rows))
  }

  const body = {
    endpoint: userSnap.endpoint,
    model: userSnap.model,
    apiKey: userSnap.apiKey,
    mode: mode || 'standard',
  }
  if (Array.isArray(rows) && rows.length) {
    body.currentRows = rows
  }

  const controller = new AbortController()
  // ★ 2026-12-02 30s→120s（夏夏拍板）：实测 /api/check-agent/check 全链可跑 30.9s（服务端
  //   requestChatCompletion 25s/次 + 切 Key 2s 重试），30s 客户端掐断会把真校对结果丢给本地兜底，
  //   且 DevTools 打「signal is aborted without reason」。120s 覆盖服务端 LLM 全预算（110s 量级）。
  const timeoutId = window.setTimeout(() => controller.abort(), 120000)
  let response
  let data
  try {
    response = await fetch('/api/check-agent/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify(body),
    })
    data = await response.json().catch(() => ({}))
  } catch (error) {
    // 超时或网络异常时，使用本地 ASR 规范引擎兜底，绝不报错中断
    window.clearTimeout(timeoutId)
    return buildLocalFallback(polishLocally(rows))
  } finally {
    window.clearTimeout(timeoutId)
  }

  if (!response.ok || !data.ok) {
    // 服务端异常时本地 ASR 兜底
    return buildLocalFallback(polishLocally(rows))
  }

  const allChanges = appendSkillWarnings(data.rows || [], data.changes)

  return {
    rows: data.rows,
    changes: allChanges,
    model: data.model || userSnap.model,
    usage: data.usage || null,
    checkStatus: data.checkStatus || 'ok',
    checkError: data.checkError || null,
  }
}

// 应用 Check 结果：把修改后的 rows 写回文件
export async function applyCheckResult(rows) {
  if (!Array.isArray(rows) || !rows.length) throw new Error('没有可应用的 rows')
  const response = await fetch('/api/check-agent/apply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rows }),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok || !data.ok) throw new Error(data.error || `应用失败 ${response.status}`)
  return data
}


// 已整链移除（零 UI 入口的死功能），客户端函数随之失去对端
