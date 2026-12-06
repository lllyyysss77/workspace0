import { existsSync, readdirSync, statSync, unlinkSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { isOptions, sendJson } from './http.js'
// 目录推导唯一真源 runtimeStorage（2026-12-06 部署病根修复）：
// 清扫目标与各写方同根，Vercel 等只读 cwd 形态下扫的是 /tmp 里的运行期数据
import { publicDir, boardResultDir, deliverableDir, handoffDir } from './runtimeStorage.js'

// ★ 缓存音频年龄保护：48h 内的 audio-cache 文件视为活跃（播放中/刚生成中间态）
const AUDIO_CACHE_MAX_AGE_MS = 48 * 60 * 60 * 1000

// ★ 清扫规则：dir 改绝对目录（runtimeStorage 唯一真源），label 保留相对名用于返回值可读
//   （旧口径 'dir' 相对路径 + basePath 拼接，与运行期可写根解耦后不再成立）
const CLEANUP_RULES = [
  { label: 'audio-cache', dir: () => resolve(publicDir(), 'audio-cache'), keep: (name, keepSet, dirPath) => keepSet.has(name) || isFreshFile(dirPath, name) },
  { label: 'audio', dir: () => resolve(publicDir(), 'audio'), keep: (name, keepSet) => keepSet.has(name) },
  { label: 'pic', dir: () => resolve(publicDir(), 'pic'), keep: (name, keepSet) => keepSet.has(name) },
  { label: 'board-result', dir: () => boardResultDir(), keep: (name, keepSet) => keepSet.has(name) || name === 'current.json' },
  { label: 'var/deliverable', dir: () => deliverableDir(), keep: (name, keepSet) => keepSet.has(name) || name === 'current.json' || name === 'current.html' },
  { label: 'var/handoff', dir: () => handoffDir(), keep: (name, keepSet) => keepSet.has(name) || name === 'current.json' },
]

function isFreshFile(dirPath, name) {
  try {
    const stat = statSync(resolve(dirPath, name))
    return Date.now() - stat.mtimeMs < AUDIO_CACHE_MAX_AGE_MS
  } catch {
    return false // stat 读不到就不保，交给 unlink 自己容错
  }
}

function readJsonSafe(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return null
  }
}

/** 收本仓静态前缀（/audio/ /audio-cache/ /pic/ 或相对路径 ../audio/ 等）URL 指向的文件名进 keep 集合 */
function addUrlName(keep, url) {
  if (typeof url !== 'string' || !url) return
  const trimmed = url.trim()
  if (/^(?:\.\.\/|\/)?(audio|audio-cache|pic)\//.test(trimmed)) {
    const filename = trimmed.split('/').pop()?.split('?')[0]?.split('#')[0]
    if (filename) keep.add(filename)
  }
}

function addPayloadAssetRefs(keep, payload) {
  if (!payload || typeof payload !== 'object') return
  addUrlName(keep, payload.screenshotUrl)
  addUrlName(keep, payload.sourceImageUrl)
  const rows = Array.isArray(payload.rows) ? payload.rows : []
  for (const row of rows) addUrlName(keep, row?.audioUrl || row?.mp3 || row?.audio)
}

function collectKeepSet() {
  const keep = new Set()
  const boardResultDirAbs = boardResultDir()
  const deliverableDirAbs = deliverableDir()
  const handoffDirAbs = handoffDir()

  // Keep current pointers and their entities. board-result is in public; other stores are in var.
  for (const dir of [boardResultDirAbs, deliverableDirAbs]) {
    const pointer = readJsonSafe(resolve(dir, 'current.json'))
    if (pointer?.filename) keep.add(pointer.filename)
    if (pointer?.htmlFilename) keep.add(pointer.htmlFilename)
    const entity = pointer?.filename ? readJsonSafe(resolve(dir, pointer.filename)) : null
    addPayloadAssetRefs(keep, pointer?.deliverable || entity)
  }

  // Dereference handoff pointer and keep current entity plus referenced assets.
  const handoffPointer = readJsonSafe(resolve(handoffDirAbs, 'current.json'))
  if (handoffPointer?.filename) {
    keep.add(handoffPointer.filename)
    const handoffEntity = readJsonSafe(resolve(handoffDirAbs, handoffPointer.filename))
    addPayloadAssetRefs(keep, handoffEntity)
  }

  return keep
}

function cleanupGeneratedFiles() {
  const keep = collectKeepSet()
  const removed = []
  let bytes = 0
  for (const rule of CLEANUP_RULES) {
    const dir = rule.dir()
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir)) {
      if (rule.keep(name, keep, dir)) continue
      const path = resolve(dir, name)
      try {
        const stat = statSync(path)
        if (!stat.isFile()) continue
        bytes += stat.size
        unlinkSync(path)
        removed.push(`${rule.label}/${name}`)
      } catch {
        // 单个损坏或正在使用的文件不应阻断其他文件清理。
      }
    }
  }
  return { count: removed.length, bytes, files: removed }
}

export function handleCleanupRequest(req, res) {
  if (isOptions(req, res)) return true
  const url = new URL(req.url, 'http://localhost')
  if (!['/', ''].includes(url.pathname)) return false
  if (req.method !== 'POST') {
    sendJson(req, res, 405, { ok: false, error: '只允许 POST 请求' })
    return true
  }
  try {
    const result = cleanupGeneratedFiles()
    return sendJson(req, res, 200, { ok: true, ...result })
  } catch (error) {
    return sendJson(req, res, 500, { ok: false, error: error?.message || String(error) })
  }
}
