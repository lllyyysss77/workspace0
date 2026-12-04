import { reactive } from './vueShim.js'

const STORAGE_KEY = 'qinghuabu.checkAgentApiConfig.v4'


// AI_CHECK_MODEL，未设时回退 AI_API_MODEL，再回退内置默认；
// 优先级：UI 填写（localStorage）> env 预设 > 内置默认；未设时行为与历史版本一致

// localStorage 不落预设值），预设统一在 getCheckAgentApiSnapshot 取值（发起调用）时才兑底。
// ★ 2026-12-02 env 归一化：三层链 = CHECK 专属变量 > 共享 AI_API 变量 > 内置兜底（保命，勿删）；
// model 兼容历史专用变量 NEXT_PUBLIC_AI_CHECK_MODEL（排在 CHECK 专属与共享之后）。
// 优先级：UI 填写（localStorage）> env 预设 > 内置默认；未设时行为与历史版本一致

// localStorage 不落预设值），预设统一在 getCheckAgentApiSnapshot 取值（发起调用）时才兑底。
const PRESET_ENDPOINT = process.env.NEXT_PUBLIC_CHECK_API_ENDPOINT || process.env.NEXT_PUBLIC_AI_API_ENDPOINT
const PRESET_API_KEY = process.env.NEXT_PUBLIC_CHECK_API_KEY || process.env.NEXT_PUBLIC_AI_API_KEY
const PRESET_MODEL = process.env.NEXT_PUBLIC_CHECK_API_MODEL || process.env.NEXT_PUBLIC_AI_CHECK_MODEL || process.env.NEXT_PUBLIC_AI_API_MODEL

// 内置字面量兑底三件套（env 未注入时的真源默认）；服务端 http.js / handler 默认模型同此引用，

export const FALLBACK_CHECK_AGENT_PRESET = Object.freeze({
  endpoint: 'https://apihub.agnes-ai.com/v1/chat/completions',
  apiKey: 'sk-7ZytBFKYhi7J0Z6NMiiQNhI65L1Fog6lHuENzoGVuYDpKaYk',
  model: 'agnes-3.0-flash',
})

const DEFAULT_CHECK_AGENT_API_CONFIG = Object.freeze({
  endpoint: PRESET_ENDPOINT || FALLBACK_CHECK_AGENT_PRESET.endpoint,
  apiKey: PRESET_API_KEY || FALLBACK_CHECK_AGENT_PRESET.apiKey,
  model: PRESET_MODEL || FALLBACK_CHECK_AGENT_PRESET.model,
})

function isChatCompletionsEndpoint(endpoint = '') {
  return /^https?:\/\/.+\/chat\/completions\/?$/i.test(String(endpoint).trim())
}


function isCurrentPresetSnapshot(stored) {
  if (!stored) return false
  return (
    String(stored.endpoint || '').trim() === DEFAULT_CHECK_AGENT_API_CONFIG.endpoint
    && String(stored.apiKey || '').trim() === DEFAULT_CHECK_AGENT_API_CONFIG.apiKey
    && String(stored.model || '').trim() === DEFAULT_CHECK_AGENT_API_CONFIG.model)
}

function readStorage() {
  // 服务端/无 localStorage 环境（http.js、handler 直接 import 本模块取默认常量）不读档，返回空快照走兑底
  if (typeof localStorage === 'undefined') return { endpoint: '', apiKey: '', model: '' }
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

export const checkAgentApiConfig = reactive(readStorage())

/** 是否仍在用系统内置预设（三件套与 DEFAULT 一致）；UI 据此不暴露模型型号 */
export function isUsingPresetCheckAgentApiConfig(config = checkAgentApiConfig) {
  const c = config || {}
  const ep = String(c.endpoint || '').trim()
  const m = String(c.model || '').trim()
  const k = String(c.apiKey || '').trim()
  return (
    (!ep || ep === DEFAULT_CHECK_AGENT_API_CONFIG.endpoint) &&
    (!m || m === DEFAULT_CHECK_AGENT_API_CONFIG.model) &&
    (!k || k === DEFAULT_CHECK_AGENT_API_CONFIG.apiKey)
  )
}

export function getCheckAgentApiSnapshot() {
  const ep = String(checkAgentApiConfig.endpoint || '').trim() || DEFAULT_CHECK_AGENT_API_CONFIG.endpoint
  const k = String(checkAgentApiConfig.apiKey || '').trim() || DEFAULT_CHECK_AGENT_API_CONFIG.apiKey
  const m = String(checkAgentApiConfig.model || '').trim() || DEFAULT_CHECK_AGENT_API_CONFIG.model
  return {
    endpoint: ep,
    apiKey: k,
    model: m,
  }
}


export function saveCheckAgentApiConfig() {
  const raw = {
    endpoint: String(checkAgentApiConfig.endpoint || '').trim(),
    apiKey: String(checkAgentApiConfig.apiKey || '').trim(),
    model: String(checkAgentApiConfig.model || '').trim(),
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

export function isCheckAgentApiReady() {
  const config = getCheckAgentApiSnapshot()
  const keys = parseApiKeys(config.apiKey)
  return Boolean(keys.length > 0 && isChatCompletionsEndpoint(config.endpoint) && config.model)
}
