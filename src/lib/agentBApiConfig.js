import { reactive } from './vueShim.js'

const STORAGE_KEY = 'qinghuabu.agentBApiConfig.v4'


// 优先级：UI 填写（localStorage）> env 预设 > 内置默认；未设时行为与历史版本一致

// localStorage 不落预设值），预设统一在 getAgentBApiSnapshot 取值（发起调用）时才兑底。
// ★ 2026-12-02 env 归一化：三层链 = AGENT_B 专属变量 > 共享 AI_API 变量 > 内置兜底（保命，勿删）。

// localStorage 不落预设值），预设统一在 getAgentBApiSnapshot 取值（发起调用）时才兑底。
const PRESET_ENDPOINT = process.env.NEXT_PUBLIC_AGENT_B_API_ENDPOINT || process.env.NEXT_PUBLIC_AI_API_ENDPOINT
const PRESET_API_KEY = process.env.NEXT_PUBLIC_AGENT_B_API_KEY || process.env.NEXT_PUBLIC_AI_API_KEY
const PRESET_MODEL = process.env.NEXT_PUBLIC_AGENT_B_API_MODEL || process.env.NEXT_PUBLIC_AI_API_MODEL

const DEFAULT_AGENT_B_API_CONFIG = Object.freeze({

  endpoint: PRESET_ENDPOINT || 'https://api.agnes-ai.cn/v1/chat/completions',
  apiKey: PRESET_API_KEY || 'sk-nXYn15hDVuKWZs4XN8tRzGB9kS64q0aZ8j5SPScMpEstGkHk',
  model: PRESET_MODEL || 'agnes-3.0-flash',
})

function isChatCompletionsEndpoint(endpoint = '') {
  return /^https?:\/\/.+\/chat\/completions\/?$/i.test(String(endpoint).trim())
}


function isCurrentPresetSnapshot(stored) {
  if (!stored) return false
  return (
    String(stored.endpoint || '').trim() === DEFAULT_AGENT_B_API_CONFIG.endpoint
    && String(stored.apiKey || '').trim() === DEFAULT_AGENT_B_API_CONFIG.apiKey
    && String(stored.model || '').trim() === DEFAULT_AGENT_B_API_CONFIG.model)
}

function readStorage() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')

    const endpoint = String(value.endpoint ?? '').trim()
    const apiKey = String(value.apiKey ?? '').trim()
    const model = String(value.model ?? '').trim()
    const candidate = { endpoint, apiKey, model }
    // ★ 预设换代迁移：与当前预设完全一致的快照（用户从未真自定义）
    // → 清掉空着走兑底；真正改过任何一栏则原样保留
    if (isCurrentPresetSnapshot(candidate)) {
      localStorage.removeItem(STORAGE_KEY)
      return { endpoint: '', apiKey: '', model: '' }
    }
    // 历史脏数据防护：非空但非法的 endpoint 视为未配置（清空走兑底），不把坏 URL 发上游
    if (endpoint && !isChatCompletionsEndpoint(endpoint)) {
      return { endpoint: '', apiKey, model }
    }
    return candidate
  } catch {
    return { endpoint: '', apiKey: '', model: '' }
  }
}

export const agentBApiConfig = reactive(readStorage())

/** 是否仍在用系统内置预设（三件套与 DEFAULT 一致）；UI 据此不暴露模型型号 */
export function isUsingPresetAgentBApiConfig(config = agentBApiConfig) {
  const c = config || {}
  const ep = String(c.endpoint || '').trim()
  const m = String(c.model || '').trim()
  const k = String(c.apiKey || '').trim()
  return (
    (!ep || ep === DEFAULT_AGENT_B_API_CONFIG.endpoint) &&
    (!m || m === DEFAULT_AGENT_B_API_CONFIG.model) &&
    (!k || k === DEFAULT_AGENT_B_API_CONFIG.apiKey)
  )
}

export function getAgentBApiSnapshot() {
  const ep = String(agentBApiConfig.endpoint || '').trim() || DEFAULT_AGENT_B_API_CONFIG.endpoint
  const k = String(agentBApiConfig.apiKey || '').trim() || DEFAULT_AGENT_B_API_CONFIG.apiKey
  const m = String(agentBApiConfig.model || '').trim() || DEFAULT_AGENT_B_API_CONFIG.model
  return {
    endpoint: ep,
    apiKey: k,
    model: m,
  }
}


export function saveAgentBApiConfig() {
  const raw = {
    endpoint: String(agentBApiConfig.endpoint || '').trim(),
    apiKey: String(agentBApiConfig.apiKey || '').trim(),
    model: String(agentBApiConfig.model || '').trim(),
  }
  if (raw.endpoint || raw.apiKey || raw.model) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(raw))
  } else {
    localStorage.removeItem(STORAGE_KEY)
  }
  return raw
}

export function parseApiKeys(apiKeyInput) {
  if (!apiKeyInput) return []
  return String(apiKeyInput)
    .split(/[,，]/)   
    .map((k) => k.trim())
    .filter(Boolean)
}

export function isAgentBApiReady() {
  const config = getAgentBApiSnapshot()
  const keys = parseApiKeys(config.apiKey)
  return Boolean(keys.length > 0 && isChatCompletionsEndpoint(config.endpoint) && config.model)
}
