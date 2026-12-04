/**
 * antd-compat —— 壳层过渡适配层（阶段一：Tag / Space / Alert / Divider）
 *
 * 存在理由：项目 CSS 有 160 条规则直接挂在 `.ant-*` 类名上（同心圆样式、间距、圆角）。
 * 因此替换 antd 壳层组件时**保留 antd 类名**，CSS 零迁移、JSX 零改动，只换 import 来源。
 *
 * 边界（勿越界）：
 * - 只承载「纯展示、无业务状态」的组件；Table / Button / Card / Tabs / Descriptions / Steps / Listy
 *   / Form / Upload / Drawer 等深耦合组件仍走 antd（PROTECTED_ZONES §0：先懂运行逻辑再动手）。
 * - 不实现 antd 全部 props，只实现本项目实际用到的那些；新增 prop 前先 grep 用法。
 * - 本文件是过渡层：antd Table 退场时应整体删除，不允许被业务代码反向依赖。
 */
"use client"

import * as React from 'react'
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

/* ------------------------------- Tag ------------------------------- */

const TAG_COLOR_CLASS: Record<string, string> = {
  default: 'border-slate-200 bg-slate-50 text-slate-600',
  blue: 'border-blue-200 bg-blue-50 text-blue-700',
  cyan: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  purple: 'border-purple-200 bg-purple-50 text-purple-700',
  green: 'border-green-200 bg-green-50 text-green-700',
  success: 'border-green-200 bg-green-50 text-green-700',
  orange: 'border-amber-200 bg-amber-50 text-amber-700',
  gold: 'border-amber-200 bg-amber-50 text-amber-700',
  red: 'border-rose-200 bg-rose-50 text-rose-700',
  magenta: 'border-fuchsia-200 bg-fuchsia-50 text-fuchsia-700',
}

export interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  color?: string
}

export function Tag({ color = 'default', className, children, ...rest }: TagProps) {
  return (
    <span
      className={cn(
        'ant-tag inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-normal leading-5',
        TAG_COLOR_CLASS[color] ?? TAG_COLOR_CLASS.default,
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  )
}

/* ------------------------------- Space ------------------------------- */

type SpaceSize = 'small' | 'middle' | 'large' | number

export interface SpaceProps extends React.HTMLAttributes<HTMLDivElement> {
  /** antd v6 用 orientation；v5 的 direction 也兼容 */
  orientation?: 'horizontal' | 'vertical'
  direction?: 'horizontal' | 'vertical'
  size?: SpaceSize
  wrap?: boolean
  align?: React.CSSProperties['alignItems']
  justify?: React.CSSProperties['justifyContent']
  split?: React.ReactNode
}

const gapOf = (size: SpaceSize | undefined) => {
  if (typeof size === 'number') return size
  if (size === 'small') return 8
  if (size === 'large') return 24
  if (size === 'middle') return 16
  return 8 // antd 默认 small
}

export function Space({
  orientation = 'horizontal',
  direction,
  size,
  wrap,
  align,
  justify,
  split,
  className,
  style,
  children,
  ...rest
}: SpaceProps) {
  const vertical = (direction ?? orientation) === 'vertical'
  const items = React.Children.toArray(children).filter(Boolean)
  return (
    <div
      className={cn('ant-space flex', vertical ? 'ant-space-vertical flex-col' : 'ant-space-horizontal flex-row', wrap && 'flex-wrap', className)}
      style={{ gap: gapOf(size), alignItems: align, justifyContent: justify, ...style }}
      {...rest}
    >
      {items.map((child, index) => (
        <React.Fragment key={index}>
          {split && index > 0 ? split : null}
          {child}
        </React.Fragment>
      ))}
    </div>
  )
}

/* ------------------------------- Alert ------------------------------- */

type AlertType = 'info' | 'success' | 'warning' | 'error'

const ALERT_ICON: Record<AlertType, React.ComponentType<{ className?: string }>> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
}

const ALERT_TONE: Record<AlertType, string> = {
  info: 'bg-sky-50 border-sky-200 text-sky-800',
  success: 'bg-green-50 border-green-200 text-green-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  error: 'bg-rose-50 border-rose-200 text-rose-800',
}

export interface AlertProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  type?: AlertType
  showIcon?: boolean
  /** antd v6 以 title 承载正文；v5 的 message 一并兼容 */
  title?: React.ReactNode
  message?: React.ReactNode
  description?: React.ReactNode
}

export function Alert({ type = 'info', showIcon, title, message, description, className, style, ...rest }: AlertProps) {
  const Icon = ALERT_ICON[type] ?? ALERT_ICON.info
  const text = title ?? message
  return (
    <div
      className={cn('ant-alert flex items-start gap-2 rounded-xl border-[1.5px] px-3 py-2 text-sm', `ant-alert-${type}`, ALERT_TONE[type], className)}
      style={style}
      {...rest}
    >
      {showIcon ? <Icon className="mt-0.5 h-4 w-4 shrink-0" /> : null}
      <div className="min-w-0 flex-1">
        {text ? <div className="leading-6">{text}</div> : null}
        {description ? <div className="mt-1 text-xs opacity-80">{description}</div> : null}
      </div>
    </div>
  )
}

/* ------------------------------- Divider ------------------------------- */

export interface DividerProps extends React.HTMLAttributes<HTMLDivElement> {
  dashed?: boolean
}

export function Divider({ dashed, className, ...rest }: DividerProps) {
  return (
    <div
      className={cn('ant-divider ant-divider-horizontal my-6 w-full', dashed ? 'border-t border-dashed' : 'border-t', 'border-slate-200', className)}
      {...rest}
    />
  )
}
