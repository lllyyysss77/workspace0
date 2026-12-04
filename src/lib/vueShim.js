/**
 * Vue reactive() 最小等价实现 — Next.js 迁移专用（vueShim）
 *
 * 原项目 4 个模块级单例（userApiConfig / agentBApiConfig / checkAgentApiConfig /
 * globalLoadingState）仅用 reactive 做跨组件共享可变状态。
 * 本文件用 Symbol 属性 + Proxy + 版本号 + 订阅集实现同语义：
 *   - 读写 API 与 Vue reactive 完全一致（直接属性访问，无需 .value）
 *   - 任何 set/delete 会递增版本号并通知订阅者
 *   - React 侧通过 useSyncExternalStore 绑定：
 *       useSyncExternalStore(
 *         (cb) => subscribeReactive(state, cb),
 *         () => getReactiveVersion(state),
 *       )
 */

const VERSION_SYM = Symbol.for('__qh_reactive_version__')
const LISTENERS_SYM = Symbol.for('__qh_reactive_listeners__')

export function reactive(target) {
  if (!target || typeof target !== 'object') return target
  if (target[LISTENERS_SYM]) return target

  target[VERSION_SYM] = 0
  const listeners = new Set()
  target[LISTENERS_SYM] = listeners

  return new Proxy(target, {
    get(obj, prop, receiver) {
      return Reflect.get(obj, prop, receiver)
    },
    set(obj, prop, value) {
      if (obj[prop] !== value) {
        obj[prop] = value
        obj[VERSION_SYM] = (obj[VERSION_SYM] || 0) + 1
        listeners.forEach((fn) => {
          try {
            fn()
          } catch (_) {}
        })
      }
      return true
    },
    deleteProperty(obj, prop) {
      delete obj[prop]
      obj[VERSION_SYM] = (obj[VERSION_SYM] || 0) + 1
      listeners.forEach((fn) => {
        try {
          fn()
        } catch (_) {}
      })
      return true
    },
  })
}

/** 供 useSyncExternalStore 的 getSnapshot 使用（版本号驱动重渲染） */
export function getReactiveVersion(target) {
  if (!target || typeof target !== 'object') return 0
  return target[VERSION_SYM] || 0
}

/** 供 useSyncExternalStore 的 subscribe 使用，返回退订函数 */
export function subscribeReactive(target, listener) {
  if (!target || typeof target !== 'object') return () => {}
  const listeners = target[LISTENERS_SYM]
  if (!listeners) return () => {}
  listeners.add(listener)
  return () => listeners.delete(listener)
}
