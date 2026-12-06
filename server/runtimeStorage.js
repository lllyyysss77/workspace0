/* 运行期可写存储根目录唯一真源 —— 所有「运行期写盘」的目录推导一律从本模块取
 *
 * 病根（2026-12-06 Vercel/Bolt 部署实锤，用户报错原文）：
 *   ENOENT: no such file or directory, mkdir '/var/task/public/pic'
 *   ENOENT: no such file or directory, mkdir '/var/task/var/handoff'
 * 旧口径一律 resolve(process.cwd(), …) 并假设 cwd = 可写的项目根。
 * dev / 本地 standalone 成立；无服务器平台（Vercel 等 Lambda 形态）cwd=/var/task 只读，
 * mkdir 直接 ENOENT/EROFS → 截图存档、handoff 存档、音频落盘全链路断裂。
 *
 * 解析优先级（运行期真实写探测，不靠平台 env 猜测；同进程 memoize 一次）：
 *   1. env RUNTIME_DATA_ROOT（显式覆盖：自托管定制/测试用）
 *   2. cwd —— 可写 且 有 package.json（dev=项目根、standalone=.next/standalone 天然命中，
 *      本地行为零迁移）；无服务器只读 cwd 探测失败自然落到 3
 *   3. /tmp/qinghuabu-runtime/（无服务器平台文件系统唯一可写处）
 *
 * ⚠️ tmp 模式的物理限制（如实披露）：/tmp 跨实例不共享、冷启动清空 ——
 *   单实例连续操作整条业务流可用；要跨实例/重启持久，需接 Vercel Blob/KV 等外部存储
 *   （见 DEPLOY.md「无服务器部署」）。读方（/api/asset 资产路由、Agent B 附图、
 *   cleanup、releasePackage）全部同源取目录，写读天然同根，任何平台不漂移。
 *
 * 字体/模板/知识库/package.json 等「repo 只读资产」不归本模块管：
 * 走 repoAssetPath()（cwd 相对，dev/standalone 天然命中），
 * Vercel 由 next.config.ts outputFileTracingImports 显式入包。
 */

import { mkdirSync, rmSync, writeFileSync, existsSync } from 'fs'
import { tmpdir } from 'os'
import { resolve } from 'path'

const RUNTIME_TMP_DIR_NAME = 'qinghuabu-runtime'

let cachedRoots = null

/** 真实写探测：mkdir + 写探针 + 删探针。accessSync(W_OK) 在部分平台虚报，写探针零信任。 */
function isActuallyWritable(dir) {
  const probe = resolve(dir, `.write-probe-${process.pid}-${Date.now()}`)
  try {
    mkdirSync(dir, { recursive: true })
    writeFileSync(probe, 'ok')
    return true
  } catch {
    return false
  } finally {
    try { rmSync(probe, { force: true }) } catch { /* 探针删除失败不影响判定 */ }
  }
}

function looksLikeProjectRoot(dir) {
  return existsSync(resolve(dir, 'package.json'))
}

function computeRoots() {
  // 1) 显式覆盖（设了但不可写则继续走探测，不静默假装成功）
  const override = String(process.env.RUNTIME_DATA_ROOT || '').trim()
  if (override && isActuallyWritable(override)) {
    return { mode: 'env', dataRoot: resolve(override) }
  }
  // 2) cwd：dev / 本地 standalone 的既有口径（零迁移）
  const cwd = process.cwd()
  if (looksLikeProjectRoot(cwd) && isActuallyWritable(cwd)) {
    return { mode: 'project', dataRoot: resolve(cwd) }
  }
  // 3) 无服务器兜底
  const dataRoot = resolve(tmpdir(), RUNTIME_TMP_DIR_NAME)
  console.warn(
    `[runtimeStorage] cwd(${cwd}) 不可写或非项目根 → 运行期数据落 ${dataRoot}` +
    '（无服务器平台形态；/tmp 跨实例不共享，见 DEPLOY.md「无服务器部署」）',
  )
  return { mode: 'tmp', dataRoot }
}

/** 运行期存储根（memoize）。返回 { mode: 'env'|'project'|'tmp', dataRoot, publicDir, varDir } */
export function runtimeRoots() {
  if (!cachedRoots) {
    const { mode, dataRoot } = computeRoots()
    cachedRoots = {
      mode,
      dataRoot,
      publicDir: resolve(dataRoot, 'public'),
      varDir: resolve(dataRoot, 'var'),
    }
  }
  return cachedRoots
}

export function publicDir() { return runtimeRoots().publicDir }
export function varDir() { return runtimeRoots().varDir }

export function picDir() { return resolve(publicDir(), 'pic') }
export function audioDir() { return resolve(publicDir(), 'audio') }
export function audioCacheDir() { return resolve(publicDir(), 'audio-cache') }
export function boardResultDir() { return resolve(publicDir(), 'board-result') }
export function handoffDir() { return resolve(varDir(), 'handoff') }
export function deliverableDir() { return resolve(varDir(), 'deliverable') }

/** 供诊断（日志/排障）读取当前存储形态，不触发额外探测（模块加载时已定）。 */
export function storageMode() { return runtimeRoots().mode }

/** repo 只读资产统一入口（字体/模板/知识库/package.json）：cwd 相对，
 *  dev / standalone 天然命中；Vercel 靠 next.config.ts 的 outputFileTracingIncludes 入包。 */
export function repoAssetPath(...segments) {
  return resolve(process.cwd(), ...segments)
}
