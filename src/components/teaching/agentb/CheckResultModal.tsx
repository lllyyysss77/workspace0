'use client'


import { CheckCircleOutlined, WarningOutlined } from '@ant-design/icons'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { checkFieldLabels } from './agentBShared'

export interface CheckResultModalProps {
  open: boolean
  checkSource: string
  checkFailedFallback: boolean
  checkChanges: any[]
  /** 原 @cancel="discardCheckChanges" */
  onDiscard: () => void
  /** 原 footer 应用按钮 @click="applyCheckChanges" */
  onApply: () => void
}

export default function CheckResultModal({
  open,
  checkSource,
  checkFailedFallback,
  checkChanges,
  onDiscard,
  onApply,
}: CheckResultModalProps) {
  const hasChanges = Array.isArray(checkChanges) && checkChanges.length > 0

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onDiscard() }}>
      <DialogContent className="max-w-[820px] w-full max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden shadow-2xl border">
        {/* 固定顶部 Header */}
        <DialogHeader className="p-5 px-6 pb-4 border-b shrink-0 bg-muted/10">
          <DialogTitle className="text-base sm:text-lg font-semibold flex items-center justify-between pr-8">
            <span className="truncate">
              {checkSource === 'math_asr' ? 'ASR 纯前端数学算式语音转换建议' : 'Check Agent 独立督导润色结果'}
            </span>
            {hasChanges && (
              <Badge variant="outline" className="qh-badge-primary-soft text-xs font-normal ml-2 shrink-0">
                共 {checkChanges.length} 处润色建议
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* 可滚动滑动的内容主区域：超长内容时内部顺畅滑动，底部按钮始终固定 */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-4 min-h-0">
          {checkFailedFallback ? (
            <div className="qh-check-empty p-6 border rounded-lg bg-amber-50/50 border-amber-200">
              <WarningOutlined style={{ color: '#d97706', fontSize: 28 }} />
              <div>
                <strong className="text-amber-800 text-sm sm:text-base">Check Agent 返回格式异常，已回退原表</strong>
                <p className="text-amber-700/80 text-xs mt-1">当前五字段执行表保持原样，未做任何修改。</p>
              </div>
            </div>
          ) : !hasChanges ? (
            <div className="qh-check-empty p-6 border rounded-lg bg-emerald-50/50 border-emerald-200">
              <CheckCircleOutlined style={{ color: '#059669', fontSize: 28 }} />
              <div>
                <strong className="text-emerald-800 text-sm sm:text-base">未发现需要润色的内容</strong>
                <p className="text-emerald-700/80 text-xs mt-1">当前五字段执行表各字段均符合教研与口播规范，保持原样。</p>
              </div>
            </div>
          ) : (
            <div className="qh-check-list border rounded-lg overflow-hidden divide-y divide-gray-100 bg-white">
              {checkChanges.map((item: any, index: number) => (
                <div key={index} className="qh-check-change p-4 hover:bg-slate-50/60 transition-colors">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <Badge variant="default" className="qh-badge-primary text-white font-medium text-xs px-2 py-0.5">
                      第 {item.row || '?'} 行
                    </Badge>
                    <Badge variant="secondary" className="bg-slate-100 text-slate-700 text-xs font-medium">
                      {checkFieldLabels[item.field] || item.field}
                    </Badge>
                    {item.reason && (
                      <span className="text-muted-foreground text-xs leading-relaxed break-words flex-1 min-w-[200px]">
                        {item.reason}
                      </span>
                    )}
                  </div>
                  <div className="qh-check-diff grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 text-xs">
                    <div className="p-3 border rounded-md bg-slate-50 border-slate-200">
                      <span className="block text-slate-400 font-medium mb-1">原文</span>
                      <p className="text-slate-700 font-mono text-xs whitespace-pre-wrap break-all select-text">
                        {item.before || '（空）'}
                      </p>
                    </div>
                    <div className="p-3 border rounded-md bg-emerald-50/70 border-emerald-200">
                      <span className="block text-emerald-600 font-medium mb-1">修正后</span>
                      <p className="text-emerald-900 font-mono text-xs whitespace-pre-wrap break-all select-text font-medium">
                        {item.after || '（空）'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 固定底部 Footer 操作按钮栏：永不被挤出屏幕 */}
        <DialogFooter className="p-4 px-6 border-t bg-slate-50/90 shrink-0 flex flex-row items-center justify-between sm:justify-between gap-3">
          <div className="text-xs text-muted-foreground hidden sm:block">
            {hasChanges ? `共 ${checkChanges.length} 项修改，确认后将一次性应用至执行表` : '当前内容无需修改'}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <DialogClose asChild>
              <Button variant="outline" size="sm" className="h-9 px-4 text-xs sm:text-sm">
                保留原文
              </Button>
            </DialogClose>
            {hasChanges && (
              <Button
                onClick={onApply}
                size="sm"
                className="h-9 px-4 text-xs sm:text-sm qh-btn-primary text-white font-medium shadow-sm"
              >
                应用 {checkChanges.length} 处修改
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
