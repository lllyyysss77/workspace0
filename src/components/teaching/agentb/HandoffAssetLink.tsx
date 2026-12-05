'use client'

/**
 * 交接信息面板 · 资产 URL 展示组件（2026-12-05）
 *
 * 背景：handoff 里的 screenshotUrl / sourceImageUrl 是站内根相对路径（/pic/xxx.jpg），
 * 用户在「画布截图」一栏看到裸路径后复制到浏览器拼域名打开，一旦程序不是部署在该域名
 * 根目录（子路径反代/静态服务器分流），就 404——由此误判「路径错误」。
 * 本组件三件事：
 *   1. 渲染可点击的绝对地址（window.location.origin + 路径，新窗口直开可自证）；
 *   2. 挂载时 HEAD 探测本站可达性，徽标如实显示 ✓可访问 / ✗域名不可达（含处置提示）；
 *   3. title 提示关键事实：LLM 不走域名——服务端直接读本地文件转 base64 随请求附图。
 */
import { useEffect, useState } from 'react'

type ProbeState = 'unknown' | 'checking' | 'ok' | 'fail'

export default function HandoffAssetLink({ url, emptyLabel }: { url?: string | null; emptyLabel?: string }) {
  const [state, setState] = useState<ProbeState>('unknown')
  const path = String(url || '').trim()

  useEffect(() => {
    if (!path || !path.startsWith('/')) {
      setState('unknown')
      return
    }
    let cancelled = false
    setState('checking')
    fetch(path, { method: 'HEAD' })
      .then((r) => { if (!cancelled) setState(r.ok ? 'ok' : 'fail') })
      .catch(() => { if (!cancelled) setState('fail') })
    return () => { cancelled = true }
  }, [path])

  if (!path) {
    return <span className="param-empty-text">{emptyLabel || '暂无'}</span>
  }

  const abs = typeof window !== 'undefined' && path.startsWith('/')
    ? `${window.location.origin}${path}`
    : path

  const probeTitle = state === 'ok'
    ? '浏览器可访问（HEAD 探测 200）'
    : state === 'fail'
      ? '浏览器经当前域名访问失败（404/异常）。常见原因：程序未部署在该域名根目录（子路径反代），或文件已被清理。注意：这不影响 Agent B 生成——服务端直接读本地文件转 base64 附图，不经过域名。'
      : 'LLM 由服务端直接读本地文件转 base64 随请求附图，不依赖域名访问'

  return (
    <span className="handoff-asset-link">
      <a href={abs} target="_blank" rel="noreferrer" className="meta-path-link" title={`点击新窗口打开：${abs}`}>
        {path}
      </a>
      <span className={`asset-probe ${state}`} title={probeTitle}>
        {state === 'ok' ? '✓ 可访问' : state === 'fail' ? '✗ 域名不可达' : state === 'checking' ? '探测中…' : '未探测'}
      </span>
    </span>
  )
}
