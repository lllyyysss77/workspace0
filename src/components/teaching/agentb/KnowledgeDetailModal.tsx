'use client'


import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { ReactNode } from 'react'

export interface KnowledgeDetailModalProps {
  selectedKnowledge: any
  /** 原 @cancel="selectedKnowledge = null" */
  onClose: () => void
}

export default function KnowledgeDetailModal({ selectedKnowledge, onClose }: KnowledgeDetailModalProps): ReactNode {
  return (
    <Dialog open={Boolean(selectedKnowledge)} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="max-w-[760px] w-full max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden shadow-2xl border">
        <DialogHeader className="p-5 px-6 pb-4 border-b shrink-0 bg-muted/10">
          <DialogTitle className="text-base sm:text-lg font-semibold">{selectedKnowledge?.knowledgePoint || '知识点详情'}</DialogTitle>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto overscroll-contain p-6 min-h-0">
          {selectedKnowledge && (
            <div className="border rounded-md overflow-hidden text-sm">
              {[
                { label: '编号', value: selectedKnowledge.knowledgeId || '未提供' },
                { label: '学段 / 系列 / 类型', value: [selectedKnowledge.rawKnowledgeRecord?.['学段'], selectedKnowledge.rawKnowledgeRecord?.['系列'], selectedKnowledge.rawKnowledgeRecord?.['类型']].filter(Boolean).join(' / ') || '未提供' },
                { label: '经典样题', value: selectedKnowledge.rawKnowledgeRecord?.['经典样题'] || '未提供' },
                { label: '考点', value: selectedKnowledge.examinationPoint || selectedKnowledge.rawKnowledgeRecord?.['考点'] || '未提供' },
                { label: '策略方法', value: selectedKnowledge.strategy || selectedKnowledge.rawKnowledgeRecord?.['策略方法'] || '未提供' },
                { label: '讲解要点', value: selectedKnowledge.rawKnowledgeRecord?.['讲解要点举例'] || '未提供' },
                { label: '易错点', value: selectedKnowledge.commonMistakes?.join('；') || selectedKnowledge.rawKnowledgeRecord?.['易错点'] || '未提供' },
                { label: '公式', value: selectedKnowledge.formula || '按本题判断' },
                { label: '总结归纳', value: selectedKnowledge.summary || selectedKnowledge.rawKnowledgeRecord?.['总结归纳'] || '未提供' },
              ].map((item, i) => (
                <div key={item.label} className={`grid grid-cols-[180px_1fr] border-b last:border-b-0 ${i % 2 === 0 ? 'bg-muted/30' : ''}`}>
                  <div className="px-3 py-2 font-medium text-muted-foreground bg-muted/50 border-r">
                    {item.label}
                  </div>
                  <div className="px-3 py-2 break-words">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
