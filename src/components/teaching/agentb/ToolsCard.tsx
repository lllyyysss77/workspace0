'use client'


// 整块搬出（纯静态：只读共享 toolReferenceRows 与颜色常量，无组件状态绑定）。
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { BOARD_MARK_COLORS } from '@/board-tools/roughNotationTool.js'
import { toolReferenceRows } from './agentBShared'

export default function ToolsCard() {
  return (
    <Card className="qh-surface-card qh-tool-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">可用工具说明</CardTitle>
          <span className="text-muted-foreground text-sm">
            单手串行 · 随口播触发 · 锚定已有文字
          </span>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid gap-3">
          {toolReferenceRows.map((item: any) => (
            <Card key={item.key} className="qh-tool-item p-3">
              <div className="flex gap-3 items-start">
                <div className="w-[25%] qh-tool-preview">
                  {item.key === 'underline' && (
                    <svg viewBox="0 0 120 40" width="100%" height={40}>
                      <text x="10" y="18" fontSize="14" fill="#263238" fontFamily="serif">标记的文字</text>
                      <path
                        d="M8 26 Q 60 38 112 26"
                        stroke={BOARD_MARK_COLORS.red}
                        strokeWidth={2}
                        fill="none"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </div>
                <div className="flex-1">
                  <div className="qh-tool-title">
                    <Badge variant="default" className="qh-badge-primary">{item.label}</Badge>
                    <span className="qh-tool-tool-id">{item.tool}</span>
                  </div>
                  <div className="qh-tool-summary">{item.summary}</div>
                  <div className="qh-tool-fields">
                    {item.fields.map((f: any) => (
                      <div key={f.name} className="qh-tool-field">
                        <code className="qh-field-name">{f.name}</code>
                        <span className="qh-field-value">{f.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              {item.example && (
                <div className="qh-tool-example">
                  <div className="qh-tool-example-label">示例</div>
                  <pre className="qh-tool-example-code">{item.example}</pre>
                </div>
              )}
            </Card>
          ))}
        </div>

        <Separator className="my-3" />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <h5 className="font-semibold text-sm mb-2">通用参数</h5>
            <div className="qh-tool-common">
              <div><b>action.order</b>：全表唯一正整数，按播放顺序递增</div>
              <div><b>标记颜色</b>：动作 1.0 颜色统一红（下划线/画圈）</div>
            </div>
          </div>
          <div>
            <h5 className="font-semibold text-sm mb-2">可用区域</h5>
            <div className="qh-tool-common">
              <div className="flex flex-wrap gap-2 mb-1">
                <Badge variant="outline">question 题目区</Badge>
                <Badge variant="outline">analysis 分析区</Badge>
              </div>
              <div className="flex flex-wrap gap-2 mb-1">
                <Badge variant="outline">solution 解答区</Badge>
                <Badge variant="outline">summary 总结区</Badge>
              </div>
              <div className="mt-1.5 text-muted-foreground text-xs">
                文字标记只能标记已有的文字
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
