'use client'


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
import {
  Alert,
  AlertTitle,
  AlertDescription,
} from '@/components/ui/alert'
import { AlertTriangle } from 'lucide-react'
import { formatRefineField, isRefineFieldEqual } from './agentBShared'

export interface RefineCompareModalProps {
  open: boolean
  refineResult: any
  /** 原模板直读的 handoff（computed → localHandoff） */
  handoff: any
  refineApplying: boolean
  /** 原 footer @click="applyRefine" */
  onApply: () => void
  /** 原 footer @click="keepOriginalRefine" */
  onKeep: () => void
  /** 原 v-model:open 关闭（X / mask） */
  onClose: () => void
}

export default function RefineCompareModal({
  open,
  refineResult,
  handoff,
  refineApplying,
  onApply,
  onKeep,
  onClose,
}: RefineCompareModalProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-w-[900px] w-full max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden shadow-2xl border-slate-200 bg-white text-slate-900">
        <DialogHeader className="p-5 px-6 pb-4 border-b border-slate-200 shrink-0 bg-white">
          <DialogTitle className="text-base sm:text-lg font-semibold text-slate-900">知识点修缮对比</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto overscroll-contain p-6 min-h-0">
          {refineResult?.refineOk === false ? (
            <Alert variant="default" className="mb-4 border-amber-200 bg-amber-50/70 text-amber-800">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertTitle>{refineResult?.warning || 'AI 这次没返回标准格式，已保留原内容，可重试'}</AlertTitle>
            </Alert>
          ) : (
            <div>
              <div className="mb-3 text-xs text-slate-500">
                左侧为 Agent A 自动匹配结果，右侧为教研 Agent 提炼优化。对比后选择是否应用。
              </div>
            <div className="border border-slate-200 rounded-lg overflow-hidden text-sm">
              {[
                {
                  label: '关联知识点',
                  original: formatRefineField(handoff?.relatedKnowledge),
                  refined: formatRefineField(refineResult?.handoff?.relatedKnowledge),
                  changed: !isRefineFieldEqual(handoff?.relatedKnowledge, refineResult?.handoff?.relatedKnowledge),
                },
                {
                  label: '教学重点',
                  original: formatRefineField(handoff?.knowledgeAnalysis?.teachingFocus),
                  refined: formatRefineField(refineResult?.handoff?.knowledgeAnalysis?.teachingFocus),
                  changed: !isRefineFieldEqual(handoff?.knowledgeAnalysis?.teachingFocus, refineResult?.handoff?.knowledgeAnalysis?.teachingFocus),
                },
                {
                  label: '关键公式',
                  original: formatRefineField(handoff?.knowledgeAnalysis?.keyFormulaList),
                  refined: formatRefineField(refineResult?.handoff?.knowledgeAnalysis?.keyFormulaList),
                  changed: !isRefineFieldEqual(handoff?.knowledgeAnalysis?.keyFormulaList, refineResult?.handoff?.knowledgeAnalysis?.keyFormulaList),
                },
                {
                  label: '公式提示',
                  original: formatRefineField(handoff?.knowledgeAnalysis?.formulaHints),
                  refined: formatRefineField(refineResult?.handoff?.knowledgeAnalysis?.formulaHints),
                  changed: !isRefineFieldEqual(handoff?.knowledgeAnalysis?.formulaHints, refineResult?.handoff?.knowledgeAnalysis?.formulaHints),
                },
                {
                  label: '常见错误',
                  original: formatRefineField(handoff?.knowledgeAnalysis?.commonMistakes),
                  refined: formatRefineField(refineResult?.handoff?.knowledgeAnalysis?.commonMistakes),
                  changed: !isRefineFieldEqual(handoff?.knowledgeAnalysis?.commonMistakes, refineResult?.handoff?.knowledgeAnalysis?.commonMistakes),
                },
              ].map((item, i) => (
                <div key={item.label} className={`grid grid-cols-[140px_1fr] border-b border-slate-200 last:border-b-0 ${i % 2 === 0 ? 'bg-slate-50/60' : 'bg-white'}`}>
                  <div className="px-3 py-2 font-medium text-slate-600 bg-slate-100/80 border-r border-slate-200">
                    {item.label}
                  </div>
                  <div className="px-3 py-2">
                    <div className="refine-compare-row">
                      <div className="refine-compare-col refine-col-original">
                        <div className="refine-compare-label">
                          机筛原文
                        </div>
                        <pre className="refine-compare-content">{item.original}</pre>
                      </div>
                      <div className="refine-compare-col refine-col-refined">
                        <div className="refine-compare-label">
                          教研修缮
                          {item.changed && <Badge variant="default" className="qh-badge-primary text-white ml-1.5">已优化</Badge>}
                        </div>
                        <pre className="refine-compare-content">{item.refined}</pre>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>

        <DialogFooter className="p-4 px-6 border-t border-slate-200 bg-white shrink-0 flex flex-row items-center justify-end gap-2">
          <DialogClose asChild>
            <Button variant="outline" size="sm" className="border-slate-300 text-slate-700" onClick={onKeep}>保留原文</Button>
          </DialogClose>
          <Button disabled={refineApplying} onClick={onApply} size="sm" className="qh-btn-primary text-white">
            应用修缮
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
