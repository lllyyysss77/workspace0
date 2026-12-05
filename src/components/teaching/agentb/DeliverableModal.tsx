'use client'

// 顺手修正迁移期过期文案（实体存档在 var/deliverable/，经 /deliverable/ 路由访问，非 public/deliverable/）。
import { CheckCircle2, Eye, FileArchive, Download } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { CANVAS_SIZE } from '@/services/stepHandoff.js'

export interface DeliverableModalProps {
  open: boolean
  deliverableResult: any
  rowsCount: number
  /** 原 @click="openDeliverablePage" */
  onOpenDeliverablePage: () => void
  /** 原 @click="downloadDeliverableJson" */
  onDownloadDeliverableJson: () => void
  /** 下载标准交付包 ZIP（播放页+音频+题目图+manifest 验收清单） */
  onDownloadReleasePackage: () => void
  /** 原 @click="deliverableModalOpen = false" */
  onClose: () => void
}

export default function DeliverableModal({
  open,
  deliverableResult,
  rowsCount,
  onOpenDeliverablePage,
  onDownloadDeliverableJson,
  onDownloadReleasePackage,
  onClose,
}: DeliverableModalProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-w-[640px] w-full max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden shadow-2xl border">
        <DialogHeader className="p-5 px-6 pb-4 border-b shrink-0 bg-muted/10">
          <DialogTitle className="text-base sm:text-lg font-semibold">🎉 教学视频素材参数产物单页已生成</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto overscroll-contain p-6 min-h-0 deliverable-modal-body">
          <div className="text-center py-6">
            <CheckCircle2 className="mx-auto h-16 w-16 text-green-500 mb-4" />
            <h3 className="text-xl font-semibold mb-2">参数已固化为最终交付单页</h3>
            <p className="text-muted-foreground text-sm mb-6">
              已归档至交付物档案（var/deliverable/）· HTML 落地实体页面与 JSON 规格成对生成
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Button size="lg" className="btn-modal-open-deliverable" onClick={onOpenDeliverablePage}>
                <Eye className="h-4 w-4" /> 立即打开 HTML 产物单页
              </Button>
              <Button size="lg" variant="outline" onClick={onDownloadReleasePackage}>
                <FileArchive className="h-4 w-4" /> 下载标准交付包 (ZIP)
              </Button>
              <Button size="lg" variant="outline" onClick={onDownloadDeliverableJson}>
                <Download className="h-4 w-4" /> 下载配套 JSON 文件
              </Button>
              <Button size="lg" variant="ghost" onClick={onClose}>
                留在当前页面
              </Button>
            </div>
          </div>
          <div className="deliverable-modal-meta">
            <div className="meta-item">
              <span className="meta-label">交付项目编号:</span>
              <span className="meta-value code-font">{deliverableResult?.projectCode}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">实体 HTML 页面:</span>
              <span className="meta-value text-emerald font-mono">deliverable-{deliverableResult?.projectCode}.html（经 /deliverable/ 路由访问）</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">配套 JSON 文件:</span>
              <span className="meta-value text-slate font-mono">deliverable-{deliverableResult?.projectCode}.json（工程规格，随 ZIP data/ 同源）</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">真画布规格:</span>
              <span className="meta-value">{CANVAS_SIZE.width} × {CANVAS_SIZE.height} (16:9 标准比例锁定)</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">已固化时序:</span>
              <span className="meta-value">{rowsCount} 步 (含五字段完整时序、纯净口播与动作规范)</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
