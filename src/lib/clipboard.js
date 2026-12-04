/**
 * 剪贴板复制唯一真源。
 *
 * 背景（2026-10-30）：内嵌浏览器 / 受限上下文里 `document.execCommand('copy')` 会返回 true
 * 但实际什么都没写，`navigator.clipboard.writeText` 也可能假成功——用户看到「已复制」，
 * 粘贴却是空的。这里改用 antd `_util/copy` 同款的 copy 事件注入作为主路径：
 * 成功判据 = copy 事件真的触发并把文本塞进 clipboardData（同步执行，保留用户手势），
 * 而不是看 execCommand 的返回值；异步 Clipboard API 仅作兜底。
 *
 * @param {string} text 要复制的文本
 * @returns {Promise<boolean>} 是否真的写入
 */
export async function copyText(text) {
  if (typeof document === 'undefined') return false
  const value = String(text ?? '')
  if (!value) return false

  let ok = false
  // ① 同步 copy 事件注入（必须同步，用户手势过期后 execCommand 会被拒）
  const onCopy = event => {
    event.stopPropagation()
    event.preventDefault()
    event.clipboardData?.clearData()
    event.clipboardData?.setData('text/plain', value)
    ok = true
  }
  try {
    document.addEventListener('copy', onCopy, { capture: true })
    document.execCommand('copy')
  } catch {
    ok = false
  } finally {
    document.removeEventListener('copy', onCopy, { capture: true })
  }

  // ② 事件路径没触发，再退回异步 Clipboard API（部分环境只认这条）
  if (!ok && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await Promise.race([
        navigator.clipboard.writeText(value),
        new Promise((_, reject) => setTimeout(() => reject(new Error('clipboard timeout')), 800)),
      ])
      ok = true
    } catch {
      ok = false
    }
  }
  return ok
}
