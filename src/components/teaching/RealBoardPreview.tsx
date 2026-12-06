'use client'


/**
 * 1:1 移植自 /home/z/teaching-board/src/components/RealBoardPreview.vue
 *
 * 契约核对：worklog「共享组件固定契约」props { problemText, topicLayout, boardPlan,
 * showAllLabels, showGrid, showZoneGuides, sourceImageUrl, keepOriginal, interactive }
 * 与源 SFC defineProps 完全一致；源码另含超集 prop（canvasImageUrl/zoneEditable/
 * backgroundImageUrl/actionSpec/boardRows/autoPlay/canvasParams）与 emit 'pick-coord'，
 * 按转换规则以源码为准全部保留。回调映射：
 *   emit('pick-coord')          → onPickCoord(payload)
 *   emit('topic-measured',p)    → onTopicMeasured(p)
 *   emit('update:topic-layout') → onUpdateTopicLayout(layout)
 *   emit('layout-change')       → onLayoutChange(layout)
 *   emit('update:problem-text') → onUpdateProblemText(text)
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import BoardContentLayer from './BoardContentLayer'
import {
  CANVAS_W as DESIGN_W,
  CANVAS_H as DESIGN_H,
} from '@/utils/canvasCoords.js'
import { BOARD_FONT_SIZE, HANDWRITING_FONT_STACK, ANALYSIS_TEXT_COLOR, BOARD_TEXT_COLOR, BOARD_LH_RATIO_NORMAL, BOARD_LH_RATIO_STACKED } from '@/services/stepHandoff.js'
 // 板书行高改为固定比后本组件不再需要自然行高度量（度量工具仍服务于题目层）
import { createBoardToolRuntime } from '@/board-tools/boardToolCatalog.js'
// ponytail: parseBoardContent 归并到 contract.js#normalizeBoard 唯一真源
// （原 SFC 此 import 位于脚本中部，TSX 统一提升至顶部，注释随行保留）
import { normalizeBoard } from '@/agent-b-v2/contract.js'
// ponytail: 板书文字渲染前过 superFilter 12 步清洗 + DOM 堆叠渲染真源
//   ²³→1/3 字号右上角上标；堆叠行按 2 行高度排（防换行重影）。
import { normalizeBoardLine, renderBoardSegmentHtml, hasStackGlyph } from '@/utils/superFilter.js'
import './RealBoardPreview.css'

export interface RealBoardPreviewProps {
  canvasImageUrl?: string
  problemText?: string
  /** 完整规划：四标签+区+题目；没有则只显示题目标签/题文默认位 */
  boardPlan?: Record<string, any> | null
  /** 兼容只传 topicLayout */
  topicLayout?: Record<string, any> | null
  showGrid?: boolean
  showAllLabels?: boolean
  showZoneGuides?: boolean
  
  zoneEditable?: boolean
  interactive?: boolean
  sourceImageUrl?: string
  keepOriginal?: boolean
  
  backgroundImageUrl?: string
  /** Agent B 输出的动作数组，自动在 L3 层播放 */
  actionSpec?: any[]
  /** 当前交付物的五字段行，供 L3 板书文本和 exactText 锚点使用 */
  boardRows?: any[]
  /** 是否自动播放 actionSpec，默认 true */
  autoPlay?: boolean
  
  canvasParams?: Record<string, any> | null
  // —— emits → 回调 props ——
  onPickCoord?: (payload: Record<string, any>) => void
  onTopicMeasured?: (payload: { bottomPct: number; heightPct: number }) => void
  onUpdateTopicLayout?: (layout: any) => void
  onLayoutChange?: (layout: any) => void
  onUpdateProblemText?: (text: string) => void
  /** 原 <slot name="playback" /> */
  playback?: React.ReactNode
}

export default function RealBoardPreview({
  canvasImageUrl = '/canvas.png',
  problemText = '',
  boardPlan = null,
  topicLayout = null,
  showGrid = false,
  showAllLabels = false,
  showZoneGuides = false,
  zoneEditable = false,
  interactive = true,
  sourceImageUrl = '',
  keepOriginal = false,
  backgroundImageUrl = '',
  actionSpec = [],
  boardRows = [],
  autoPlay = true,
  canvasParams = null,
  onPickCoord,
  onTopicMeasured,
  onUpdateTopicLayout,
  onLayoutChange,
  onUpdateProblemText,
  playback,
}: RealBoardPreviewProps) {
  // 题目区由 BoardContentLayer 固定印刷字体；此处仅处理手写板书三区。
  const boardFontSize = (() => {
    // analysis / solution / summary 都用同一个 BOARD_FONT_SIZE
    const px = Number(canvasParams?.fontSize?.analysis?.px)
    return px > 0 ? px : BOARD_FONT_SIZE
  })()
  // ★ v2.1 板书字体切换：fontStack 从 canvasParams.fontSource.handwriting 派生（上游按用户选择
  //   用真源构造器 handwritingFontSourceFor 填入）；旧档/未传则兜底默认栈。单一控制点不变。
  const handwritingFontStack = (() => {
    const stack = canvasParams?.fontSource?.handwriting?.fontStack
    return (typeof stack === 'string' && stack.includes('"')) ? stack : HANDWRITING_FONT_STACK
  })()

  // ★ 板书行高（2026-12-03 拍板）：固定比，不再吃字体自然行高、不再叠像素余量——
  //   普通行 = 字号×1.2、分数堆叠行 = 字号×1.6（比数真源 stepHandoff.BOARD_LH_RATIO_NORMAL/STACKED，
  //   与 row-player TUNING.NORMAL_LH_RATIO/FRAC_LH_RATIO 同口径）。无单位 line-height 自动跟随字号缩放。
  const BOARD_LH_NORMAL_CSS = String(BOARD_LH_RATIO_NORMAL)
  const BOARD_LH_STACKED_CSS = String(BOARD_LH_RATIO_STACKED)

  // 板书字号两档自适应（不再逐像素缩放）：
  //   - 默认 boardFontSize（40px）；内容溢出时降到 35px（只有 40 / 35 两档，与 row-player TUNING.FONT_MAX/FONT_MIN 同口径，
  //     不再 1px 步进）
  //   - 35px 还溢出 → 标记 overflowed，显示 warn 角标提示用户拖大区框
  //   - 三个区独立计算各自的有效字号
  const MIN_FONT_SIZE = 35
  const [regionFontSizes, setRegionFontSizes] = useState<Record<string, number>>({
    analysis: boardFontSize,
    solution: boardFontSize,
    summary: boardFontSize,
  })
  const [regionOverflowed, setRegionOverflowed] = useState<Record<string, boolean>>({
    analysis: false,
    solution: false,
    summary: false,
  })
  const regionRefs = useRef<Record<string, HTMLDivElement | null>>({})

  function checkRegionOverflow(region: string) {
    const el = regionRefs.current[region]
    if (!el) return
    const baseSize = boardFontSize
    let size = baseSize
    let overflowed = false

    // 找到内容锚点（board-text-anchor），字号是设在这里的
    const anchors = el.querySelectorAll('.board-text-anchor')
    if (!anchors.length) return

    // 设置字号辅助函数
    function setFontSize(px: number) {
      anchors.forEach((a: any) => { a.style.fontSize = `${px}px` })
    }
    // 两档试排：先 40（基础档）；溢出退 35；35 仍溢出 → 保持 35 并标记 overflowed
    function fits(px: number) {
      setFontSize(px)
      return el.scrollHeight <= el.clientHeight + 0.5
    }
    if (fits(baseSize)) {
      size = baseSize
      overflowed = false
    } else {
      size = MIN_FONT_SIZE
      overflowed = !fits(MIN_FONT_SIZE)
    }

    setRegionFontSizes((prev) => {
      if (prev[region] === size) return prev
      return { ...prev, [region]: size }
    })
    setRegionOverflowed((prev) => {
      if (prev[region] === overflowed) return prev
      return { ...prev, [region]: overflowed }
    })
  }

  // 行高跟字号走（比数固定，不随字号变）：分数堆叠行 1.6 / 普通行 1.2
  function getRegionLineHeight(region: string, stacked: boolean) {
    return stacked ? BOARD_LH_STACKED_CSS : BOARD_LH_NORMAL_CSS
  }

  // 2026-12-03：板书行高改为固定比后不再依赖字体度量，原 document.fonts 重测监听整块退役
  // （题目层自然行高度量仍在 BoardContentLayer / naturalLineHeight.js，与本组件无关）。


  // （源 SFC 中此二 computed 未被模板消费，按 1:1 原样保留）
  const canvasWidth = (() => {
    const w = Number(canvasParams?.canvasSize?.width)
    return w > 0 ? w : DESIGN_W
  })()
  const canvasHeight = (() => {
    const h = Number(canvasParams?.canvasSize?.height)
    return h > 0 ? h : DESIGN_H
  })()
  void canvasWidth
  void canvasHeight

  const [hover, setHover] = useState<Record<string, any> | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)
  const roughSvgRef = useRef<SVGSVGElement | null>(null)
  // 原 setup 内 let runtime = null → 组件实例级 ref
  const runtimeRef = useRef<any>(null)

  function resolveCanvas() {
    return roughSvgRef.current
  }

  function resolveRegion(region: string) {
    if (!boardRef.current) return null
    return boardRef.current.querySelector(`[data-board-region="${region}"]`)
  }

  function resolveRegionBounds(region: string) {
    const zone = boardPlan?.[region]
    if (!zone) return null
    return {
      x: (zone.x / 100) * DESIGN_W,
      y: (zone.y / 100) * DESIGN_H,
      width: (zone.w / 100) * DESIGN_W,
      height: (zone.h / 100) * DESIGN_H,
    }
  }

  function initRuntime() {
    if (runtimeRef.current) return
    runtimeRef.current = createBoardToolRuntime({
      resolveCanvas,
      resolveRegion,
      resolveRegionBounds,
      boardPlan,
    })
  }

  // 动作项归一只做结构解包、不排时长；完整排期在 row-player.html compile（真源 timing.js 同构镜像）。预览只保结构一致性。
  function normalizeActionSpecItem(item: any) {
    // B 输出格式：{ action: { tool, order, ... } } 或 { capabilityGap: {...} }
    // 代码期望格式：{ tool, order, ... }
    if (item?.capabilityGap) return null
    if (item?.action && typeof item.action === 'object') {
      // entry 级字段 triggerKeyword / stage 并入解包结果（runtime 不消费也无害，保留可保结构不丢失——导出/Check/编辑器链路同款字段）
      return {
        ...item.action,
        ...(item.triggerKeyword != null ? { triggerKeyword: item.triggerKeyword } : {}),
        ...(item.stage != null ? { stage: item.stage } : {}),
      }
    }
    return item
  }

  // ponytail: 板书文字渲染前过 superFilter 12 步清洗 (÷→.-., ×→x, a/b→\frac, $删除等)
  function parseBoardContent(board: any) {
    return { content: normalizeBoard(board).content }
  }

  function resolveBoardRegion(row: any) {
    const stage = String(row?.stage || '')
    if (stage === '解答' || stage === '解答过程') return 'solution'
    if (stage === '总结' || stage === '总结提升') return 'summary'
    return 'analysis'
  }

  function regionStyle(region: string) {
    const zone = boardPlan?.[region]
    if (!zone) return {}
    return {
      left: `${zone.x}%`,
      top: `${zone.y}%`,
      width: `${zone.w}%`,
      minHeight: `${zone.h}%`,
    }
  }

  // ponytail: 板书文字渲染前过 superFilter 12 步清洗 (÷→.-., ×→x, a/b→\frac, $删除等)
  const boardTextRows = useMemo(
    () =>
      (boardRows || [])
        .map((row, index) => {
          const board = parseBoardContent(row?.board)
          if (!board.content.trim()) return null
          // 每行板书内容过 superFilter，拆行级条目（行高需逐行判定，见模板 stacked 逻辑）
          const lines = board.content
            .split('\n')
            .map((line: string) => normalizeBoardLine(line))
            .filter((line: string) => line.length)
            .map((line: string) => ({ text: line, stacked: hasStackGlyph(line) }))
          if (!lines.length) return null
          const region = resolveBoardRegion(row)

          return { id: `${region}-${index}`, region, lines }
        })
        .filter(Boolean),
    [boardRows],
  )

  // ★ 软容器：监听每个 region 的尺寸变化（区框被拖拽/内容变化时触发溢出重算）
  //   放在 boardTextRows 之后，避免 TDZ（暂时性死区）报错
  useEffect(() => {
    const observers: ResizeObserver[] = []
    const regions = ['analysis', 'solution', 'summary']
    regions.forEach((region) => {
      const el = regionRefs.current[region]
      if (!el) return
      const obs = new ResizeObserver(() => {
        // 下一帧检测（等 DOM 更新完成）
        requestAnimationFrame(() => checkRegionOverflow(region))
      })
      obs.observe(el)
      observers.push(obs)
    })
    // 初始检测
    requestAnimationFrame(() => {
      regions.forEach((r) => checkRegionOverflow(r))
    })
    return () => observers.forEach((o) => o.disconnect())
  }, [boardTextRows, boardFontSize]) // 内容/基准字号变化时重新计算


  function playActionSpec() {
    if (!runtimeRef.current || !autoPlay) return
    runtimeRef.current.clear()
    if (actionSpec?.length) {
      const normalized = actionSpec.map(normalizeActionSpecItem).filter(Boolean)
      if (normalized.length) {

        // 不炸整场播放，也不再向全局抛 unhandled rejection。
        runtimeRef.current.enqueueAll(normalized).forEach((task: any) => {
          task?.catch?.((err: any) => {
            console.warn('[RealBoardPreview] 动作已隔离（单步失败/取消不阻断播放）:', err?.message || err)
          })
        })
      }
    }
  }

  // 原 onMounted(() => nextTick(() => { initRuntime(); playActionSpec() })) — nextTick → rAF
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      initRuntime()
      playActionSpec()
    })
    return () => cancelAnimationFrame(raf)
  }, [])

  // 原 watch(() => props.actionSpec, () => nextTick(playActionSpec), { deep: true })
  // → deep 监听以 JSON 快照为依赖（内容变更才重播；规避 React 每渲染新数组引用引发的无谓重播）；
  //   Vue watch 无 immediate → 跳过首帧（挂载播放由上面 onMounted effect 负责）
  const actionSpecKey = useMemo(() => JSON.stringify(actionSpec ?? []), [actionSpec])
  const actionSpecWatchFirstRunRef = useRef(true)
  useEffect(() => {
    if (actionSpecWatchFirstRunRef.current) {
      actionSpecWatchFirstRunRef.current = false
      return
    }
    const raf = requestAnimationFrame(playActionSpec)
    return () => cancelAnimationFrame(raf)
  }, [actionSpecKey])

  // 原 onBeforeUnmount(() => { runtime?.clear(); runtime = null })
  useEffect(() => {
    return () => {
      runtimeRef.current?.clear()
      runtimeRef.current = null
    }
  }, [])

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!interactive) return
    const rect = e.currentTarget.getBoundingClientRect()
    const xPct = ((e.clientX - rect.left) / rect.width) * 100
    const yPct = ((e.clientY - rect.top) / rect.height) * 100
    const px = Math.round((xPct / 100) * DESIGN_W)
    const py = Math.round((yPct / 100) * DESIGN_H)
    setHover({
      xPct: xPct.toFixed(1),
      yPct: yPct.toFixed(1),
      px,
      py,
    })
  }
  function onLeave() {
    setHover(null)
  }
  function onClick() {
    if (!interactive || !hover) return
    onPickCoord?.({ ...hover })
  }

  return (
    <div className="real-board-wrap">
      <div
        ref={boardRef}
        className={`board${interactive ? ' interactive' : ''}`}
        data-board-canvas="true"
        style={
          {
            aspectRatio: `${DESIGN_W} / ${DESIGN_H}`,
            // ★ 字体宪法 v2：区域文字颜色真源派生（分析红 / 其余黑）
            '--board-analysis-color': ANALYSIS_TEXT_COLOR,
            '--board-ink-color': BOARD_TEXT_COLOR,
          } as CSSProperties
        }
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        onClick={onClick}
      >
        <div className="board-layer board-layer-l1" data-board-layer="L1">
          {}
          <img
            className="board-paper"
            src={backgroundImageUrl || canvasImageUrl}
            alt="甲方画布"
            draggable={false}
          />
        </div>

        {}
        {!backgroundImageUrl && (
          <BoardContentLayer
            problemText={problemText}
            boardPlan={boardPlan}
            topicLayout={topicLayout}
            showGrid={showGrid}
            showAllLabels={showAllLabels}
            showZoneGuides={showZoneGuides}
            zoneEditable={zoneEditable}
            sourceImageUrl={sourceImageUrl}
            keepOriginal={keepOriginal}
            canvasParams={canvasParams}
            onTopicMeasured={(p) => onTopicMeasured?.(p)}
            onUpdateTopicLayout={(l) => onUpdateTopicLayout?.(l)}
            onLayoutChange={(l) => onLayoutChange?.(l)}
            onUpdateProblemText={(t) => onUpdateProblemText?.(t)}
          />
        )}

        {/* L3 生成内容播放层：Agent B 输出在这里播放 */}
        <div className="board-layer board-layer-l3" data-board-layer="L3">
          <svg
            ref={roughSvgRef}
            className="rough-drawing-layer"
            data-board-overlay="rough-drawings"
            viewBox={`0 0 ${DESIGN_W} ${DESIGN_H}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          />

          {['analysis', 'solution', 'summary'].map((region) => (
            <div
              key={region}
              ref={(el) => { regionRefs.current[region] = el }}
              className={`board-region-layer board-region-layer-${region}${regionOverflowed[region] ? ' is-overflowed' : ''}`}
              style={{
                ...regionStyle(region),
                overflow: 'hidden',
              }}
              data-board-region={region}
            >
              {boardTextRows
                .filter((entry: any) => entry.region === region)
                .map((item: any) => (
                  <span
                    key={item.id}
                    className="board-text-anchor"
                    style={{
                      fontSize: `${regionFontSizes[region] || boardFontSize}px`,
                      fontFamily: handwritingFontStack,
                    }}
                  >
                    {/* v-html 真源渲染：\frac 上下堆叠分数 / .-. 点-横-点除号 / ²³ 1/3 字号上标（零 KaTeX）。
                         ★ 夏夏教义「算作2行高度，防止换行重影」：堆叠行行高加倍；
                         软容器：字号随区框大小动态调整（下限 35px） */}
                    {item.lines.map((line: any, li: number) => (
                      <span
                        key={li}
                        className="board-line-html"
                        style={{
                          display: 'block',
                          lineHeight: getRegionLineHeight(region, line.stacked),
                        }}
                      >
                        {/* 原 v-html（eslint-disable-next-line vue/no-v-html）→ dangerouslySetInnerHTML */}
                        <span dangerouslySetInnerHTML={{ __html: renderBoardSegmentHtml(line.text) }} />
                      </span>
                    ))}
                  </span>
                ))}
              {/* ★ 软容器溢出警告：字号压到 35px 还装不下时显示 */}
              {regionOverflowed[region] && (
                <div className="region-overflow-warn" title="内容超出区域，请拖拽调大区框大小">
                  ⚠️ 内容超出，请拖大区框
                </div>
              )}
            </div>
          ))}
          <div className="annotation-layer" data-board-overlay="annotations" aria-hidden="true" />
          {playback}
        </div>

        {/* L4 用户画笔层：只保留边界，交互由下一步 Agent C 实现 */}
        <div className="board-layer board-layer-l4" data-board-layer="L4" aria-hidden="true" />

        {hover && (
          <div className="hover-readout">
            画布: ({hover.px}, {hover.py})px · ({hover.xPct}%, {hover.yPct}%)
            <span className="hint">点击复制</span>
          </div>
        )}
      </div>
    </div>
  )
}
