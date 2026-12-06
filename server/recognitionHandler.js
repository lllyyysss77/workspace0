import { createHash } from 'node:crypto'
import { buildRecognitionPrompt } from './recognitionPrompt.js'
import {
  formatAgentAKnowledge,
  hydrateAgentAKnowledge,
  selectAgentAKnowledge,
} from './agentAKnowledge.js'
import {
  isOptions,
  readJsonBody,
  requestChatCompletion,
  resolveUserCredentials,
  sendJson,
} from './http.js'

const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const CACHE_MAX_ENTRIES = 100
const recognitionCache = new Map()

function cacheKey(body, credentials, knowledgeBase) {
  return createHash('sha256').update(JSON.stringify({
    problemText: String(body.problemText || '').trim(),
    imageDataUrl: body.imageDataUrl || '',
    endpoint: credentials.endpoint,
    model: credentials.model,
    apiKey: credentials.apiKey,
    knowledge: knowledgeBase?._meta?.sha256 || '',
  })).digest('hex')
}

function readCache(key) {
  const entry = recognitionCache.get(key)
  if (!entry || entry.expiresAt <= Date.now()) {
    recognitionCache.delete(key)
    return null
  }
  recognitionCache.delete(key)
  recognitionCache.set(key, entry)
  return entry.value
}

function writeCache(key, value) {
  recognitionCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS })
  if (recognitionCache.size > CACHE_MAX_ENTRIES) {
    recognitionCache.delete(recognitionCache.keys().next().value)
  }
}

// ponytail: JSON 解析唯一真源已抽到 src/lib/parseLLMJson.js
import { parseLLMJson } from '../src/lib/parseLLMJson.js'

function parseJsonCandidate(text) {
  const parsed = parseLLMJson(text)
  if (parsed) return parsed
  // 降级：完全解析不出 JSON 时，把整段文本当 problemText 返回（避免上层整段抛错）
  const candidate = String(text || '').replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim()
  return { problemText: candidate }
}

export async function handleRecognitionRequest(req, res, knowledge = {}) {
  if (isOptions(req, res)) return true
  if (req.method !== 'POST') return false

  const kb = knowledge?.knowledgeBase || (knowledge?.rows ? knowledge : null)

  try {
    const body = await readJsonBody(req)
    let credentials
    try {
      credentials = resolveUserCredentials(body)
    } catch (error) {
      return sendJson(req, res, 400, {
        ok: false,
        error: error.message,
      })
    }

    if (!body.imageDataUrl && !String(body.problemText || '').trim()) {
      return sendJson(req, res, 400, { ok: false, error: '需要图片或题文' })
    }

    const key = cacheKey(body, credentials, kb)
    const cached = readCache(key)
    if (cached) return sendJson(req, res, 200, { ...cached, cached: true })

    const knowledgeSelection = selectAgentAKnowledge(
      kb,
      body.problemText,
    )
    const knowledgeContext = formatAgentAKnowledge(knowledgeSelection)
    const promptText = buildRecognitionPrompt({ knowledgeContext })
    const suppliedProblemText = String(body.problemText || '').trim()
    // Pure text uses string content. Some OpenAI-compatible proxies reserve array content for multimodal requests.
    const content = body.imageDataUrl
      ? [
          { type: 'text', text: promptText },
          ...(suppliedProblemText
            ? [{ type: 'text', text: `\u7528\u6237\u5df2\u6709\u9898\u6587\uff08\u53ef\u6821\u6b63\uff09\uff1a\n${suppliedProblemText}` }]
            : []),
          { type: 'image_url', image_url: { url: body.imageDataUrl } },
        ]
      : [promptText, suppliedProblemText ? `\u7528\u6237\u5df2\u6709\u9898\u6587\uff08\u53ef\u6821\u6b63\uff09\uff1a\n${suppliedProblemText}` : '']
          .filter(Boolean)
          .join('\n\n')

    const { response, data } = await requestChatCompletion({
      ...credentials,

      // 超时为何取 110s：多模态识题（图片+知识库上下文+全量 JSON 输出），视觉模型常见 60-180 秒；旧 60 秒对慢模型必杀
      //   ——每次都是转圈两分钟后 504，永远走不完第一步。110s 单次尝试在 Vercel maxDuration 120s
      //   函数预算内可完成；超时不重试（慢上游重试=再白等一程，只拖长转圈时间）。
      timeoutMs: 110000,
      retryOnAbort: false,
      body: {
        temperature: 0.3,
        messages: [{ role: 'user', content }],
      },
    })
    if (!response.ok) {
      return sendJson(req, res, response.status, {
        ok: false,
        error: data?.error?.message || data?.message || `上游识别失败 ${response.status}`,
        detail: data,
      })
    }

    const message = data?.choices?.[0]?.message || {}
    const text = message.content || message.reasoning_content || ''
    const result = hydrateAgentAKnowledge(parseJsonCandidate(text), kb)
    const payload = {
      ok: true,
      model: credentials.model,
      rawText: text,
      result,
      cached: false,
      knowledgeRetrieval: {
        mode: knowledgeSelection.mode,
        candidates: knowledgeSelection.rows.length,
        promptChars: knowledgeContext.length,
      },
    }
    writeCache(key, payload)
    return sendJson(req, res, 200, payload)
  } catch (error) {
    const status = error?.name === 'AbortError' ? 504 : 500
    return sendJson(req, res, status, {
      ok: false,
      error: error?.name === 'AbortError'
        ? '识别上游请求超时（单次 110 秒）——模型响应太慢或网络不通：请换更快的视觉模型或稍后重试'
        : error?.message || String(error),
    })
  }
}
