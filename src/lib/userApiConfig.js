/* @qh-core LANE=SHARED POINT=USER_API_CONFIG
 * 用户自提供的 API Key / Endpoint / Model 统一管理
 * ------------------------------------------------------------------
 * 设计目标：
 *   - 不再读取服务端 .env 中的密钥；密钥由用户在前端填写。
 *   - 项目内所有调用 LLM 的入口（识别、Agent B）
 *     共用同一份用户配置，避免散落在各 localStorage key 里。
 *   - 通过 reactive 单例 + storage 事件，实现多页面/多标签同步。
 *
 * 暴露能力：
 *   - userApiConfig           : reactive 配置对象（直接 v-model 绑定）
 *   - loadUserApiConfig()     : 重新从 localStorage 读取（一般无需手动调用）
 *   - saveUserApiConfig(next?) : 持久化当前配置，并广播同步事件
 *   - getUserApiSnapshot()    : 返回纯对象快照，用于 fetch body
 *
 * 兼容字段：
 *   - 调用 /api/* 时统一传 apiKey/endpoint/model 三件套
 */

import { reactive } from './vueShim.js'

const STORAGE_KEY = 'qinghuabu.userApiConfig.v3'
const EVENT_NAME = 'qinghuabu:user-api-config-change'


/**
 * ★ 2026-12-02 env 归一化：三层链 = AGENT_A 专属变量 > 共享 AI_API 变量 > 内置兜底（保命，勿删）。
 * 未设时回退内置默认。
 * ★ 2026-11-30 空值穿透：读档/存档只走用户真实输入——没填写的栏位保持空串
 * （表单空着、localStorage 不落预设值）；env/内置预设统一在 getUserApiSnapshot
 * 取值（发起调用）时才兜底回填。即「用户空着 = 走兜底预设」。
 */
const PRESET_ENDPOINT = process.env.NEXT_PUBLIC_AGENT_A_API_ENDPOINT || process.env.NEXT_PUBLIC_AI_API_ENDPOINT
const PRESET_API_KEY = process.env.NEXT_PUBLIC_AGENT_A_API_KEY || process.env.NEXT_PUBLIC_AI_API_KEY
const PRESET_MODEL = process.env.NEXT_PUBLIC_AGENT_A_API_MODEL || process.env.NEXT_PUBLIC_AI_API_MODEL


export const DEFAULT_USER_API_CONFIG = Object.freeze({
  endpoint: PRESET_ENDPOINT || 'https://apihub.agnes-ai.com/v1/chat/completions',
  apiKey: PRESET_API_KEY || 'sk-7ZytBFKYhi7J0Z6NMiiQNhI65L1Fog6lHuENzoGVuYDpKaYk',
  model: PRESET_MODEL || 'agnes-3.0-flash',
})

export function parseApiKeys(apiKeyInput) {
  if (!apiKeyInput) return []
  return String(apiKeyInput)
    .split(/[,，]/)   
    .map((k) => k.trim())
    .filter(Boolean)
}

/**
 * 推荐示例值 — 仅用于 UI placeholder，不参与实际逻辑。
 * 推荐使用支持 OpenAI 标准多模态接口（image_url / input_audio / video_url）的模型。
 */

function isCurrentPresetSnapshot(stored) {
  if (!stored) return false
  return (
    String(stored.endpoint || '').trim() === DEFAULT_USER_API_CONFIG.endpoint
    && String(stored.apiKey || '').trim() === DEFAULT_USER_API_CONFIG.apiKey
    && String(stored.model || '').trim() === DEFAULT_USER_API_CONFIG.model)
}

function isChatCompletionsEndpoint(endpoint = '') {
  return /^https?:\/\/.+\/chat\/completions\/?$/i.test(String(endpoint).trim())
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const candidate = {
      endpoint: typeof parsed.endpoint === 'string' ? parsed.endpoint : '',
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: typeof parsed.model === 'string' ? parsed.model : '',
    }
    // ★ 预设换代迁移：与当前预设完全一致的快照（用户从未真自定义）
    // → 清掉空着走兜底；真正改过任何一栏则原样保留
    if (isCurrentPresetSnapshot(candidate)) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }
    return candidate
  } catch {
    return null
  }
}

function sanitize(value = {}) {
  const stored = readStorage() || {}

  // 默认值只在 getUserApiSnapshot 取值（发起调用）时回填，表单/存储永不预填预设。
  const endpoint = String(value?.endpoint ?? stored.endpoint ?? '').trim()
  const apiKey = String(value?.apiKey ?? stored.apiKey ?? '').trim()
  const model = String(value?.model ?? stored.model ?? '').trim()
  // 历史脏数据防护：非空但非法的 endpoint 视为未配置（清空走兜底），绝不把坏 URL 发给上游
  if (endpoint && !isChatCompletionsEndpoint(endpoint)) {
    return { endpoint: '', apiKey, model }
  }
  return { endpoint, apiKey, model }
}

/** 全局唯一响应式配置实例；任何组件 import 都会拿到同一个对象 */
export const userApiConfig = reactive(sanitize())

/**
 * 是否仍在用系统内置预设（三件套与 DEFAULT 完全一致 → 用户没自定义过）。
 * 用途：UI 只显示「当前使用的是系统预设」，不对外暴露具体模型型号。
 */
export function isUsingPresetApiConfig(config = userApiConfig) {
  const c = config || {}
  const ep = String(c.endpoint || '').trim()
  const m = String(c.model || '').trim()
  const k = String(c.apiKey || '').trim()
  return (
    (!ep || ep === DEFAULT_USER_API_CONFIG.endpoint) &&
    (!m || m === DEFAULT_USER_API_CONFIG.model) &&
    (!k || k === DEFAULT_USER_API_CONFIG.apiKey)
  )
}


export function saveUserApiConfig(next = null) {
  if (next && typeof next === 'object') {
    if (typeof next.endpoint === 'string') userApiConfig.endpoint = next.endpoint.trim()
    if (typeof next.apiKey === 'string') userApiConfig.apiKey = next.apiKey.trim()
    if (typeof next.model === 'string') userApiConfig.model = next.model.trim()
  }
  const raw = {
    endpoint: String(userApiConfig.endpoint || '').trim(),
    apiKey: String(userApiConfig.apiKey || '').trim(),
    model: String(userApiConfig.model || '').trim(),
  }
  if (raw.endpoint || raw.apiKey || raw.model) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(raw))
  } else {
    localStorage.removeItem(STORAGE_KEY)
  }
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: getUserApiSnapshot() }))
  return raw
}

/** 强制从 localStorage 重新同步到 reactive 对象 */
export function loadUserApiConfig() {
  const next = sanitize()
  userApiConfig.endpoint = next.endpoint
  userApiConfig.apiKey = next.apiKey
  userApiConfig.model = next.model
  return userApiConfig
}

/** 返回纯对象快照，用于 fetch body（缺省时自动使用内置预设） */
export function getUserApiSnapshot() {
  const ep = String(userApiConfig.endpoint || '').trim() || DEFAULT_USER_API_CONFIG.endpoint
  const k = String(userApiConfig.apiKey || '').trim() || DEFAULT_USER_API_CONFIG.apiKey
  const m = String(userApiConfig.model || '').trim() || DEFAULT_USER_API_CONFIG.model
  return {
    endpoint: ep,
    apiKey: k,
    model: m,
  }
}

/** 用于校验“是否已配置好可调用上游” */
export function isUserApiReady() {
  const snap = getUserApiSnapshot()
  return Boolean(
    snap.apiKey
    && isChatCompletionsEndpoint(snap.endpoint)
    && snap.model,
  )
}

/**
 * 监听跨标签/同标签的配置变化，自动同步到 reactive 对象。
 * 返回一个取消监听的函数。
 */
export function subscribeUserApiConfig(handler) {
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY) {
      loadUserApiConfig()
      handler?.(getUserApiSnapshot())
    }
  }
  const onCustom = (event) => {
    handler?.(event?.detail || getUserApiSnapshot())
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(EVENT_NAME, onCustom)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(EVENT_NAME, onCustom)
  }
}

// 启动时同步一次（防止 reactive 默认值与 localStorage 不一致）
loadUserApiConfig()
