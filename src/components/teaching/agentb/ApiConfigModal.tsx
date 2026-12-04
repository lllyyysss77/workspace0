'use client'


import { useState, useSyncExternalStore } from 'react'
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
import { Input } from '@/components/ui/input'
import {
  agentBApiConfig,
  isAgentBApiReady,
  isUsingPresetAgentBApiConfig,
  parseApiKeys as parseAgentBApiKeys,
} from '@/lib/agentBApiConfig.js'
import { getReactiveVersion, subscribeReactive } from '@/lib/vueShim.js'

export interface ApiConfigModalProps {
  open: boolean
  /** 原 @ok="onSaveApiConfig" */
  onSave: () => void
  /** 原 v-model:open 关闭（X / mask / Cancel） */
  onClose: () => void
}

export default function ApiConfigModal({ open, onSave, onClose }: ApiConfigModalProps) {
  const [showEndpoint, setShowEndpoint] = useState(false)
  const [showApiKey, setShowApiKey] = useState(false)

  useSyncExternalStore(
    (onStoreChange) => subscribeReactive(agentBApiConfig, onStoreChange),
    () => getReactiveVersion(agentBApiConfig),
    // 第三参 getServerSnapshot：SSR 水合必需（缺省 SSR 渲染会抛 Missing getServerSnapshot）
    () => getReactiveVersion(agentBApiConfig),
  )

  const isPreset = isUsingPresetAgentBApiConfig()
  const ready = isAgentBApiReady()
  const keyCount = parseAgentBApiKeys(agentBApiConfig.apiKey).length || (isPreset ? 1 : 0)

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-w-[600px] w-full max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden shadow-2xl border">
        <DialogHeader className="p-5 px-6 pb-4 border-b shrink-0 bg-muted/10">
          <DialogTitle className="text-base sm:text-lg font-semibold">Agent B · API 服务与多密钥配置</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto overscroll-contain p-6 space-y-4 min-h-0">
          <div className="mb-1">
            <p className="text-muted-foreground text-xs leading-relaxed">
              在此配置生成板书五字段所调用的上游大模型 API。内置系统预设兜底，亦支持自定义与多密钥自动轮询故障重试。
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium leading-none">
                  接口地址（Chat Completions URL）
                </label>
                <button
                  type="button"
                  onClick={() => setShowEndpoint(!showEndpoint)}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer select-none"
                >
                  {showEndpoint ? '👁 隐藏地址' : '👁 显示地址'}
                </button>
              </div>
              <Input
                type={showEndpoint ? 'text' : 'password'}
                value={agentBApiConfig.endpoint}
                placeholder="https://••••••••/chat/completions"
                onChange={(e) => { agentBApiConfig.endpoint = e.target.value }}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium leading-none">
                  API Key（留空自动使用系统内置默认密钥）
                </label>
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer select-none"
                >
                  {showApiKey ? '👁 隐藏密钥' : '👁 显示密钥'}
                </button>
              </div>
              <Input
                type={showApiKey ? 'text' : 'password'}
                value={agentBApiConfig.apiKey}
                placeholder={isPreset ? '系统预设密钥（已就绪，可留空使用默认）' : '输入 API Key，多填用英文小写逗号,隔开'}
                autoComplete="off"
                onChange={(e) => { agentBApiConfig.apiKey = e.target.value }}
              />
              <div style={{ marginTop: 6, fontSize: 12 }}>
                {parseAgentBApiKeys(agentBApiConfig.apiKey).length > 1 ? (
                  <span style={{ color: '#10b981', fontWeight: 600 }}>
                    ✓ 已识别到 {parseAgentBApiKeys(agentBApiConfig.apiKey).length} 个密钥：请求时自动轮询负载均衡，遇限流/失效无缝故障转移！
                  </span>
                ) : isPreset ? (
                  <span style={{ color: '#059669', fontSize: 11 }}>
                    ✓ 当前使用系统内置预设密钥（无需单独填写，开箱即用）
                  </span>
                ) : (
                  <span style={{ color: '#64748b', fontSize: 11 }}>
                    💡 填入多个密钥（用英文小写逗号 <code>,</code> 隔开），系统发起请求时将自动轮询并处理限流重试。
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium leading-none">
                模型名称（Model）
              </label>
              <Input
                value={agentBApiConfig.model || ''}
                placeholder="输入模型名"
                onChange={(e) => { agentBApiConfig.model = e.target.value }}
              />
              {isPreset ? (
                <div style={{ color: '#059669', fontSize: 11, marginTop: 4 }}>
                  ✓ 试用演示预设：当前使用系统内置默认模型（留空时用于开箱演示体验）
                </div>
              ) : (
                <div style={{ color: '#2563eb', fontSize: 11, marginTop: 4, fontWeight: 500 }}>
                  ✓ 用户自定义优先：当前已采用自定义模型 <b>{agentBApiConfig.model}</b>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-between items-center mt-3 pt-2">
            <Badge variant={ready ? 'default' : 'secondary'} className={ready ? 'bg-green-600 text-white' : ''}>
              {ready ? `✓ 就绪 (${isPreset ? '系统预设默认' : `可用 ${keyCount} 个 Key`})` : '请填写完整接口地址、API Key 与模型'}
            </Badge>
            <span style={{ fontSize: 11, color: '#94a3b8' }}>配置即时生效并保存至浏览器</span>
          </div>
        </div>

        <DialogFooter className="p-4 px-6 border-t bg-slate-50/90 shrink-0 flex flex-row items-center justify-end gap-2">
          <DialogClose asChild>
            <Button variant="outline" size="sm">取消</Button>
          </DialogClose>
          <Button onClick={onSave} size="sm" className="qh-btn-primary text-white">确定</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
