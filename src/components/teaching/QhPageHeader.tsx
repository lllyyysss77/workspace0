'use client'

/**
 * 1:1 移植自 /home/z/teaching-board/src/components/QhPageHeader.vue
 *
 * - 原 a-layout-header → 原生 header + CSS（全局 style-origin.css 的
 *   .qh-page-header.ant-layout-header 选择器继续命中，保留 ant-layout-header 类名兼容）
 * - 原 SFC 无 <style> 块（.qh-page-header 系列样式在全局 style.css，属全局层，非本组件职责）
 * - <slot name="actions" /> → props.actions?: ReactNode
 * - emit('back') → props.onBack?.()
 */
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ReactNode } from 'react'

export interface QhPageHeaderProps {
  stepLabel: string
  subtitle: string
  showBack?: boolean
  onBack?: () => void
  /** 原 actions 插槽 */
  actions?: ReactNode
}

export default function QhPageHeader({
  stepLabel,
  subtitle,
  showBack = false,
  onBack,
  actions,
}: QhPageHeaderProps) {
  return (
    <header className="qh-page-header ant-layout-header">
      <div className="qh-brand">
        {showBack && (
          <Button
            variant="ghost"
            size="icon"
            title="返回上一步"
            className="qh-back-btn"
            onClick={() => onBack?.()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
        )}
        <div className="qh-brand-mark">
          <span className="qh-brand-icon">✏️</span>
          <span>教学板书</span>
        </div>
        <span className="qh-step-badge">{stepLabel}</span>
        <span className="qh-header-subtitle">{subtitle}</span>
      </div>
      <div className="flex gap-2">{actions}</div>
    </header>
  )
}
