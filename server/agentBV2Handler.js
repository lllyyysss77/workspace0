import fs from 'node:fs'
import path from 'node:path'
import { AGENT_B_V2_SYSTEM_PROMPT } from '../src/agent-b-v2/prompt.js'
import { getSkillById, DEFAULT_SKILL_ID } from '../src/agent-b-v2/skills/index.js'
import { parseAgentBV2Response, normalizeAgentBV2BoardCells, sanitizeRowLayout } from '../src/agent-b-v2/contract.js'
import { DEFAULT_TEMPERATURE } from '../src/agent-b-v2/service.js'
import { writeResultFile } from './boardResultStore.js'
// 目录推导唯一真源 runtimeStorage（2026-12-06 部署病根修复）：附图读盘与截图写盘同根
import { publicDir } from './runtimeStorage.js'
// 画布参数唯一真源：src/services/stepHandoff.js
import { CANVAS_SIZE, QUESTION_FONT_SIZE, BOARD_FONT_RATIO_TEXT } from '../src/services/stepHandoff.js'
import {
  isOptions,
  readJsonBody,
  requestAnthropicMessage,
  requestChatCompletion,
  resolveUserCredentials,
  sendJson,
  getChatMessageText,
} from './http.js'

// ---------- 软降级：尽量从模型输出中提取可用的 rows ----------
// ponytail: 唯一真源已抽到 src/lib/parseLLMJson.js
import { parseLLMJson } from '../src/lib/parseLLMJson.js'

function parseJsonObjectLoose(text) {
  return parseLLMJson(text)
}

function tryExtractFallbackRows(text) {
  const parsed = parseJsonObjectLoose(text)
  if (!parsed || typeof parsed !== 'object') return null
  if (!Array.isArray(parsed.rows) || !parsed.rows.length) return null

  // 用 contract 的归一化函数提取能用的行
  // 非法 stage 会被兜底修正，非法 actionSpec 会被过滤掉
  const normalized = normalizeAgentBV2BoardCells(parsed.rows)
  return normalized.length ? normalized : null
}

const AGENT_B_SYSTEM_MESSAGE = AGENT_B_V2_SYSTEM_PROMPT
// ⚠️⚠️⚠️ 发给 Agent B 的白名单字段，只有这里列出的字段才会发给 B ⚠️⚠️⚠️
// 排除前端纯界面控制或时间戳字段（confirmedAt, showGrid, agentPageName, agentCapability）
const HANDOFF_TEXT_FIELDS = [
  'handoffVersion',
  'problemText',
  'problemType',
  'boardFocus',
  'relatedKnowledge',
  'knowledgeAnalysis',
  'suggestedGrade',
  'uncertainItems',
  'suggestedLayout',
  'imageKind',
  'keepOriginal',
  'coordinateSpec',
  'zoneAnchors',
  'topicLayout',
  'boardPlan',
  'canvasParams',
  'essence',
  'stageRatioSuggestion',
  '环节配比占比',
  'screenshotUrl',
  // ★ 2026-12-05 补入白名单：原题图（用户上传原图）此前只进播放器不进 B 提示词——
  //   纯图片题的题目内容真源缺席，B 只能看带网格的画布快照，几何细节易糊。
  'sourceImageUrl',
  'knowledgeBasePath',
]

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

// ★ 2026-12-05 二次裁定（指桑骂槐严禁）：发给 B 的 handoff 不再携带任何错误描述类数据
//   （commonMistakes / 易错点 / 知识库紧凑记录的 m 字段）——弱模型读到错误描述仍可能照着演错，
//   讲解只走正确路径。易错数据仅供人（UI 展示）与 Check Agent（数学核验）消费，不入 B 输入。
const MISTAKE_DATA_KEYS = new Set(['commonMistakes', '易错点'])
function isKnowledgeRecordLike(obj) {
  return 'k' in obj || 'knowledgePoint' in obj
}
function stripMistakeData(value) {
  if (Array.isArray(value)) return value.map(stripMistakeData)
  if (!isRecord(value)) return value
  const out = {}
  for (const [key, val] of Object.entries(value)) {
    if (MISTAKE_DATA_KEYS.has(key)) continue
    if (key === 'm' && isKnowledgeRecordLike(value)) continue
    out[key] = stripMistakeData(val)
  }
  return out
}

// ★ 2026-12-05 四次裁定：提示词与 handoff 一律不出现 ① 式圈号排序（程序不支持该字形，
//   模型照抄会在板面渲染成缺字）。知识库 x（讲解要点举例）大量使用 ①②③，进 B 输入前统一
//   归一为 1) 2) 3)；只替换字符串，不动数据结构。
const CIRCLED_NUMBER_CHARS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳'
function sanitizeCircledNumbers(value) {
  if (typeof value === 'string') {
    return value.replace(/[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳]/g, (ch) => `${CIRCLED_NUMBER_CHARS.indexOf(ch) + 1})`)
  }
  if (Array.isArray(value)) return value.map(sanitizeCircledNumbers)
  if (!isRecord(value)) return value
  const out = {}
  for (const [key, val] of Object.entries(value)) out[key] = sanitizeCircledNumbers(val)
  return out
}

// handoff 字段注释：和数据一起发给模型，模型读 JSON 时第一眼就看到每个字段干嘛的
// 注释字段以 _ 开头，放在对应数据字段的紧前面（像代码注释一样）
const HANDOFF_FIELD_NOTES = {
  problemText: '题目原文，一字不改，所有分析的基础',
  problemType: '【题目类型】分类指南（计算确定/方法确定/答案不确定/建模推导/概念确定等），指导解题策略',
  boardFocus: '【板书侧重点】本题板书必须重点书写的核心步骤、关键算式与推导结论',
  relatedKnowledge: '【参考】关联知识点清单（每项含「知识点/考点/策略方法/总结归纳」等中文字段，知识点字段是名称），按需取用，不要硬塞不要照抄；和本题无关的不用；用的时候用自己的话讲出来',
  knowledgeAnalysis: '【重要】A 侧深度知识点分析\n' +
    '  · teachingFocus：教学方向锚点，整道题的讲解和总结围绕这个核心展开，别因为口语化就把重点讲散了\n' +
    '  · keyFormulaList：关键公式清单，解题真正用到的公式，分析区至少写一次\n' +
    '  · formulaHints：公式提示（公式名+内容+适用场景），cue 公式时参考\n' +
    '  · coreKnowledge：知识库完整匹配记录，参考用',
  knowledgeBasePath: '【知识库基准】知识库文件路径（如 doc/knowledge-a.compact.json），作为官方知识点映射基准',
  boardPlan: '【四个标签区域】四区布局规划：题目区、分析区、解答区、总结区。（重要：板书不可以溢出画布，区域坐标仅仅为大概区域，实际遇到题目内容多，板书可以自己调节一下，整体风格像老师上课草算演示，微微达芬奇手稿的style）',
  zoneAnchors: '区域锚点【区域感知 + 动作落点】：只用于感知各区位置与 actionSpec 落点；板书文字不输出起手坐标，由渲染层按区域自然排版（可超出本区，但不得与其他板书重叠、不得溢出画布）',
  canvasParams: `【画布舞台参数】尺寸画布 ${CANVAS_SIZE.width}×${CANVAS_SIZE.height}px，题目字号 ${QUESTION_FONT_SIZE}px 微软雅黑，正文板书（分析/解答/总结）字号${BOARD_FONT_RATIO_TEXT}。以此为绝对物理基准感知舞台规格与垂直跨度`,
  screenshotUrl: '【题目截图地址】本次画布舞台的截图地址/URL（画布整版快照：题目+四区+网格，主要做布局/排版参考）。注意：实际是否附图以【画布舞台感知】区块的附图状态说明为准——已附图请直接看图识别；未附图时请纯靠 problemText 文本理解题目，不要假装能看图（具体落点由渲染层排版）',
  sourceImageUrl: '【原题图片地址】用户上传的原题图片（图片题才有，比画布快照更清晰的题目内容第一真源）。实际是否附图以【画布舞台感知】区块说明为准——已附图时几何图形/示意图/小字标注以本图为准',
  coordinateSpec: '坐标系说明（百分比坐标 0—100，原点左上），实际输出格式由 coordinateMode 决定',
  suggestedGrade: '【建议年级】建议学段（1~3年级注重启蒙温柔引导与短问题链；4~6年级加深逻辑探究与问题链深度）',
  suggestedLayout: '建议布局，仅参考，以 boardPlan 为准',
  essence: '【核心精髓与教学灵魂】整道题的讲解主线与灵魂定位（如：解答绝对主体、分析≈解答试错链、边画边讲等），必须贯穿全题始终',
  stageRatioSuggestion: '【环节配比占比（重要！）】题型分类配比建议（含 cuCode、置信度与题型分类；四槽=分析、解答、总结、开收场，随题型 a/b/c/d/e 动态不同，每题一套），必须严格依本题 handoff 真实值安排讲解深度与行数规模，禁止套用固定比例',
  '环节配比占比': '【环节配比占比（重要！）】题型分类配比建议（含 cuCode、置信度与题型分类；四槽=分析、解答、总结、开收场，随题型 a/b/c/d/e 动态不同，每题一套），必须严格依本题 handoff 真实值安排讲解深度与行数规模，禁止套用固定比例',
  topicLayout: '【冗余兼容字段】题目区布局，优先用 boardPlan.question 和 zoneAnchors.question',
}

function normalizeAgentBPromptHandoff(payload = {}) {
  const source = isRecord(payload) ? payload : {}
  const entries = []
  for (const key of HANDOFF_TEXT_FIELDS) {
    if (source[key] === undefined) continue
    // 在数据字段前面加注释字段（像代码注释一样，第一眼就能看到）
    if (HANDOFF_FIELD_NOTES[key]) {
      entries.push([`_${key}_说明`, HANDOFF_FIELD_NOTES[key]])
    }
    entries.push([key, sanitizeCircledNumbers(stripMistakeData(source[key]))])
  }
  return Object.fromEntries(entries)
}

function toAnthropicContent(content) {
  return content.flatMap((item) => {
    if (item.type === 'text') return [{ type: 'text', text: item.text }]
    const url = item.image_url?.url
    const dataUrl = typeof url === 'string' && url.match(/^data:([^;]+);base64,(.+)$/)
    if (dataUrl) {
      return [{
        type: 'image',
        source: { type: 'base64', media_type: dataUrl[1], data: dataUrl[2] },
      }]
    }
    if (typeof url === 'string') {
      return [{ type: 'image', source: { type: 'url', url } }]
    }
    return []
  })
}

// ---------- 画布截图读取：多形态路径解析（2026-12-04 修复三处串联病根） ----------
// screenshotUrl 有两种上游形态：
//   ① 第 1 步 handoff 现写：站点根形态 /pic/shot-xxx.jpg
//   ② deliverable/流水线 JSON 回灌：归一形态 ../pic/shot-xxx.jpg（deliverableAssetPaths 决策 #017）
// 旧实现只认 ①（剥开头 / 拼 public/），② 会被 path.resolve 拼到 cwd/pic/ → existsSync 落空。
// 另剥 ?query（破缓存时间戳参数同样会让 existsSync 落空）。
// 未命中不再静默：高声告警并打印已尝试路径，图被吞终于有人知道。
function resolveLocalScreenshotPath(rawUrl) {
  const bare = String(rawUrl || '').trim().split('?')[0]
  if (!bare) return null
  // /pic/x、../pic/x、./pic/x、pic/x 一律落 public/pic/x；其余（外链/异形）不属于本地文件
  const m = bare.match(/^(?:\.\.\/|\.\/|\/)?(pic\/.+)$/)
  if (!m) return null
  // 运行期存储根唯一真源：与截图写方（screenshotStoreHandler）同根，Vercel 等
  // 只读 cwd 形态下写读都落 /tmp，不再 resolve(process.cwd(),'public') 漂移到只读区
  return path.resolve(publicDir(), m[1])
}

export async function handleAgentBV2Request(req, res) {
  if (isOptions(req, res)) return true
  if (req.method !== 'POST') return false

  try {
    const body = await readJsonBody(req)
    let credentials
    try {
      credentials = resolveUserCredentials(body)
    } catch (error) {
      return sendJson(req, res, 400, {
        ok: false,
        error: error.message,
      })
    }
    const handoff = body.handoff || {}

    // 讲课风格：收敛到 skills/index.js 注册表（按 skillId 取）；自定义提示词因前端弹窗无 UI 入口而恒不传。
    const skillId = body.skillId || DEFAULT_SKILL_ID
    const skill = getSkillById(skillId)
    const systemMessage = skill ? skill.buildSystemPrompt() : AGENT_B_SYSTEM_MESSAGE
    const promptHandoff = normalizeAgentBPromptHandoff(handoff)
    const userContent = [
      { type: 'text', text: `【Agent A handoff】\nfile: handoff.json\n${JSON.stringify(promptHandoff, null, 2)}` },
    ]
    // coordinateMode 只约束 actionSpec 的绘图坐标，板书文字由渲染层排版。
    if (body.canvasParams?.coordinateMode) {
      userContent.push({ type: 'text', text: `【动作坐标格式】\ncoordinateMode: ${body.canvasParams.coordinateMode}\n说明：仅 actionSpec 的 start/end 坐标按此模式输出；board 只输出 content（以及兼容的 startDelay）。percentage = 百分比 0-100，pixel = 像素。` })
    }

    // ★ 先读图、后写话术（2026-12-04 重排）：话术诚实化的前提是先知道到底附没附上图。
    // 多形态解析：/pic/x 与 ../pic/x（deliverable 归一形态回灌）一律落 public/pic/x，
    // 剥 ?query；未命中高声告警并打印已尝试路径——不再静默吞图。
    let screenshotDataUrl = null
    let screenshotAttached = false
    // ★ 2026-12-05 原题图随请求附上（纯图片题内容真源）：画布快照带着网格/四区标签且原图
    //   在快照里已被缩放过一轮，几何细节（角度、小字标注）容易糊；原图（source-*.jpg）
    //   才是题目内容第一真源。与快照同一套多形态路径解析，读不到如实告警不静默。
    let sourceImageDataUrl = null
    let sourceAttached = false
    const readLocalImageAsDataUrl = (rawUrl, label) => {
      const bare = String(rawUrl || '').trim()
      if (!bare) return null
      if (bare.startsWith('data:image/')) return bare
      const fullPath = resolveLocalScreenshotPath(bare)
      if (!fullPath) return null
      if (!fs.existsSync(fullPath)) {
        console.warn(`[Agent B] ⚠️ ${label}未命中，本请求不附该图！url=${bare}，已尝试路径：${fullPath}（existsSync=false）`)
        return null
      }
      const ext = path.extname(fullPath).toLowerCase().slice(1) || 'jpeg'
      const mime = ext === 'png' ? 'image/png' : 'image/jpeg'
      return `data:${mime};base64,${fs.readFileSync(fullPath).toString('base64')}`
    }
    if (promptHandoff.sourceImageUrl) {
      try {
        sourceImageDataUrl = readLocalImageAsDataUrl(promptHandoff.sourceImageUrl, '原题图')
      } catch (err) {
        console.warn('[Agent B] 原题图读取失败:', err.message)
      }
    }
    if (promptHandoff.screenshotUrl) {
      try {
        screenshotDataUrl = readLocalImageAsDataUrl(promptHandoff.screenshotUrl, '画布截图')
        if (screenshotDataUrl && !String(promptHandoff.screenshotUrl).startsWith('data:')) {
          // 外链/异形路径形态提示保留（readLocalImageAsDataUrl 对非本地形态静默返 null，此处补可见告警）
          if (!/^(?:\.\.\/|\.\/|\/)?pic\//.test(String(promptHandoff.screenshotUrl).trim().split('?')[0])) {
            console.warn(`[Agent B] ⚠️ screenshotUrl 不是本地 /pic/ 或 ../pic/ 形态（${promptHandoff.screenshotUrl}），外链/异形路径不做本地附图`)
            screenshotDataUrl = null
          }
        }
      } catch (err) {
        console.warn('[Agent B] 截图读取失败:', err.message)
      }
    }

    // 明确告知本次画布舞台配置与视觉参考（canvasParams, boardPlan, zoneAnchors, screenshotUrl）
    const stageSummary = []
    stageSummary.push(`- 画布舞台规格(canvasParams)：尺寸画布 ${CANVAS_SIZE.width}×${CANVAS_SIZE.height}px，题目字号 ${QUESTION_FONT_SIZE}px 微软雅黑，正文板书（分析/解答/总结）字号${BOARD_FONT_RATIO_TEXT}（以此为准感知舞台物理边界）`)
    if (promptHandoff.boardPlan) {
      stageSummary.push(`- 四个标签区域规划(boardPlan)：题目区(question)、分析区(analysis)、解答区(solution)、总结区(summary)。（注意：板书不可以溢出画布，区域坐标仅仅为大概区域，实际遇到题目内容多，板书可以自己调节一下，整体风格像老师上课草算演示，微微达芬奇手稿的style）`)
    }
    if (promptHandoff.zoneAnchors) {
      stageSummary.push(`- 区域锚点(zoneAnchors)：各区位置感知与 actionSpec 落点参考；板书文字不输出坐标，由渲染层自然排版`)
    }
    if (promptHandoff.sourceImageUrl) {
      stageSummary.push(
        sourceImageDataUrl
          ? `- 原题图片(sourceImageUrl)：${promptHandoff.sourceImageUrl}【已随本请求附上用户上传原图！题目内容第一真源：几何图形/示意图/小字标注以本图为准】`
          : `- 原题图片(sourceImageUrl)：${promptHandoff.sourceImageUrl}【原图未命中，本请求未附原图；请以下方画布快照（若已附）与 problemText 为准】`,
      )
    }
    if (promptHandoff.screenshotUrl) {
      stageSummary.push(
        screenshotDataUrl
          ? `- 题目截图参考(screenshotUrl)：${promptHandoff.screenshotUrl}【已随本请求附上画布整版快照！用于感知四区布局与排版留白；题目内容细节优先看原题图片（若已附）】`
          : `- 题目截图参考(screenshotUrl)：${promptHandoff.screenshotUrl}【快照未命中，本请求未附快照！请纯靠 problemText 文本理解题目与排版避让，不要假装能看图】`,
      )
    }
    if (promptHandoff.knowledgeBasePath) {
      stageSummary.push(`- 知识库基准(knowledgeBasePath)：${promptHandoff.knowledgeBasePath}`)
    }
    if (promptHandoff.problemType) {
      stageSummary.push(`- 题目类型(problemType)：${promptHandoff.problemType}`)
    }
    if (promptHandoff.boardFocus) {
      stageSummary.push(`- 板书侧重点(boardFocus)：${promptHandoff.boardFocus}`)
    }
    if (promptHandoff.suggestedGrade) {
      stageSummary.push(`- 建议年级(suggestedGrade)：${promptHandoff.suggestedGrade}（结合学段适配启发语气与问题链层级）`)
    }
    const essenceVal = promptHandoff.essence || promptHandoff['环节配比占比']?.essence || promptHandoff.stageRatioSuggestion?.essence
    if (essenceVal) {
      stageSummary.push(`- 核心教学精髓(essence)：${essenceVal}【全题教学主线与核心灵魂】`)
    }
    const ratioData = promptHandoff['环节配比占比'] || promptHandoff.stageRatioSuggestion
    if (ratioData) {
      const sr = ratioData.suggestedRatio || ratioData
      // ★ 第八轮关联性归一：配比随题型动态判断（detectStageRatio 五类 a/b/c/d/e 各不同），
      // 摘要带 cuCode 与置信度，字段缺失诚实写"未提供"，禁止臆造固定比例（旧值 35/40/15/10 为臆造）
      const confidenceText = ratioData.confidence === 'high' ? '高置信' : ratioData.confidence === 'medium' ? '中置信' : ''
      const typeText = `${ratioData.cuCode || ''}·${ratioData.type || ratioData.category || '未分类'}${confidenceText ? `（${confidenceText}）` : ''}`
      stageSummary.push(`- 环节配比占比(重要！)：题型分类 ${typeText}，分析 ${sr.analysis || '未提供'}，解答 ${sr.solution || '未提供'}，总结 ${sr.summary || '未提供'}，开收场 ${sr.introAndClosing || '未提供'}。配比随题型动态变化，严格遵守本题实际值，禁止套用任何固定比例`)
    }
    stageSummary.push(`- 板书排版：只提供本教学时刻要写的内容；真实渲染层按 stage、自然换行和内容高度自由排版，允许超出所属领地但不得与其他板书重叠。`)
    stageSummary.push(`- 板书风格：像老师上课草算演示，带自然留白和轻微手写感，不套用固定坐标、行高或横向错位规则。`)
    stageSummary.push(`- 直播板书一致性：你是在直播板书解题讲课，本行 speech 讲什么、本行 board 就写什么；本行 board 写了什么、本行 speech 就念什么——两套内容对不上就是穿帮（输出前逐行并排自检）。`)

    userContent.push({
      type: 'text',
      text: `【画布舞台感知与内容排版提醒】\n${stageSummary.join('\n')}`,
    })

    // ★ 附图默认开（2026-12-04）：删掉按模型名猜视觉能力的白名单门禁——
    // 旧白名单（vision/4o/claude/gemini 关键词）把默认预设 agnes-3.0-flash 和 GLM 系全数拦下，
    // 图读到了也在这一步被静默丢弃，而 resolveUserCredentials 的报错文案曾写着“请填写支持
    // 多模态的模型名”，门禁与系统预期直接矛盾。现在：图在就随请求发 image_url（Anthropic
    // 通道 toAnthropicContent 自动转 base64 block）；纯文本网关若拒收附图，走上方
    // !response.ok 的 4xx 报错链——可见、可换模型，不再静默。
    const isAnthropic = body.apiType === 'anthropic-messages'
    // ★ 2026-12-05 双图有序附上：原图（题目内容第一真源）在前、画布快照（布局参考）在后，
    //   各自带身份文本标签，避免模型把网格快照当成题目本身。
    if (sourceImageDataUrl) {
      userContent.push({
        type: 'text',
        text: '【附图1·原题图片】用户上传的原题图（题目内容第一真源）：几何图形/示意图/小字标注以本图为准。',
      })
      userContent.push({
        type: 'image_url',
        image_url: { url: sourceImageDataUrl },
      })
      sourceAttached = true
      console.log(`[Agent B] 📎 已附原题图片：${promptHandoff.sourceImageUrl}（${Math.round(sourceImageDataUrl.length * 3 / 4 / 1024)}KB base64 随请求发出）`)
    }
    if (screenshotDataUrl) {
      userContent.push({
        type: 'text',
        text: '【附图2·画布整版快照】第 1 步画布截图（题目+四区+网格）：用于感知四区布局与排版留白，不是题目原图。',
      })
      userContent.push({
        type: 'image_url',
        image_url: { url: screenshotDataUrl },
      })
      screenshotAttached = true
      console.log(`[Agent B] 📎 已附画布快照：${promptHandoff.screenshotUrl}（${Math.round(screenshotDataUrl.length * 3 / 4 / 1024)}KB base64 随请求发出）`)
    }

    const MAX_RETRIES = 2
    let parsed = null
    let lastText = ''
    let lastData = null

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      // 静默重试：不把解析错误抛给用户，带上错误反馈让模型自己修正重出
      const currentUserContent = attempt === 0
        ? userContent
        : [
            ...userContent,
            {
              type: 'text',
              text: `【上一次输出解析失败，请修正后重新输出完整结果】错误：${parsed.error}。硬性要求：顶层必须是 JSON 对象 {"rows":[...]}；每行必须含 stage/speech/board/actionSpec 四字段；stage 仅限"题目""分析""解答""总结"四种值，禁止使用"思路""讲解""过程""步骤""方法""计算""答案"等同义词。`,
            },
          ]

      const { response, data } = isAnthropic
        ? await requestAnthropicMessage({
            ...credentials,
            timeoutMs: 90000,
            body: {
              system: systemMessage,
              max_tokens: 8192,
              temperature: Number(body.temperature ?? DEFAULT_TEMPERATURE),
              messages: [{ role: 'user', content: toAnthropicContent(currentUserContent) }],
            },
          })
        : await requestChatCompletion({
            ...credentials,
            timeoutMs: 300000,
            body: {
              temperature: Number(body.temperature ?? DEFAULT_TEMPERATURE),
              stream: false,
              response_format: { type: 'json_object' },
              messages: [
                { role: 'system', content: systemMessage },
                { role: 'user', content: currentUserContent },
              ],
            },
          })

      if (!response.ok) {
        return sendJson(req, res, response.status, {
          ok: false,
          error: data?.error?.message || data?.message || `上游失败 ${response.status}`,
        })
      }

      lastText = isAnthropic
        ? getChatMessageText(data)
        : getChatMessageText(data?.choices?.[0]?.message)
      lastData = data

      // problemType/boardPlan/canvasParams/coordinateMode 传入即丢（死参数噪音）
      parsed = parseAgentBV2Response(lastText, {
        allowSynonyms: attempt === MAX_RETRIES,
      })

      if (parsed.ok) break
      // 所有解析失败（JSON 格式错、缺 rows、非法 stage 等）都带错误反馈静默重试
      console.warn(`[Agent B] 第 ${attempt + 1} 次输出解析失败(${parsed.code || 'CONTRACT_INVALID'})，${attempt < MAX_RETRIES ? '带错误反馈重试' : '进入软降级提取'}`)
    }

    if (!parsed.ok) {
      // 软降级：解析失败时尽量提取能用的 rows，不直接报错
      // 只有完全拿不到 rows 时才返回错误
      const rawFallback = tryExtractFallbackRows(lastText)
      if (rawFallback && rawFallback.length) {

        const fallbackRows = sanitizeRowLayout(rawFallback)
        const resultPayload = {
          rows: fallbackRows,
          model: credentials.model,
          skillId: body.skillId || DEFAULT_SKILL_ID,
          handoff: handoff || null,
          usage: lastData?.usage || null,
          finishReason: lastData?.stop_reason || lastData?.choices?.[0]?.finish_reason || '',
          createdAt: new Date().toISOString(),
          degraded: true,
          degradeReason: parsed.error,
          degradeCode: parsed.code || 'AGENT_B_V2_CONTRACT_INVALID',
        }
        const { projectCode, filename } = writeResultFile(resultPayload)
        return sendJson(req, res, 200, {
          ok: true,
          model: credentials.model,
          rows: fallbackRows,
          projectCode,
          filename,
          imageAttached: screenshotAttached,
          sourceImageAttached: sourceAttached,
          finishReason: lastData?.stop_reason || lastData?.choices?.[0]?.finish_reason || '',
          usage: lastData?.usage || null,
          degraded: true,
          degradeReason: parsed.error,
          degradeCode: parsed.code || 'AGENT_B_V2_CONTRACT_INVALID',
          warning: 'Agent B 输出格式不完全符合规范，已尽力提取可用内容，建议检查或重新生成',
        })
      }
      // 完全提取不出来才返回错误
      return sendJson(req, res, 422, {
        ok: false,
        code: parsed.code || 'AGENT_B_V2_CONTRACT_INVALID',
        error: parsed.error,
        imageAttached: screenshotAttached,
        sourceImageAttached: sourceAttached,
        finishReason: lastData?.stop_reason || lastData?.choices?.[0]?.finish_reason || '',
        usage: lastData?.usage || null,
        diagnostic: { rawTextHead: lastText.slice(0, 500), retried: parsed.code === 'INVALID_STAGE' },
      })
    }
    // 写入实体文件存档（B 生成结果的唯一真相源）
    const resultPayload = {
      rows: parsed.value,
      model: credentials.model,
      skillId: body.skillId || DEFAULT_SKILL_ID,
      handoff: handoff || null,
      usage: lastData?.usage || null,
      finishReason: lastData?.stop_reason || lastData?.choices?.[0]?.finish_reason || '',
      createdAt: new Date().toISOString(),
    }
    const { projectCode, filename } = writeResultFile(resultPayload)
    return sendJson(req, res, 200, {
      ok: true,
      model: credentials.model,
      rows: parsed.value,
      projectCode,
      filename,
      imageAttached: screenshotAttached,
      sourceImageAttached: sourceAttached,
      finishReason: lastData?.stop_reason || lastData?.choices?.[0]?.finish_reason || '',
      usage: lastData?.usage || null,
    })
  } catch (error) {
    // 三层超时分工（文案不再写死单一时长，避免与任一层矛盾）：
    //   前端 AbortController 650000ms（src/agent-b-v2/service.js 出站超时）；
    //   Chat Completions 通道 300000ms（本文件 requestChatCompletion timeoutMs）；
    //   Anthropic 通道 90000ms（本文件 requestAnthropicMessage timeoutMs）。
    const status = error?.name === 'AbortError' ? 504 : 500
    return sendJson(req, res, status, {
      ok: false,
      error: error?.name === 'AbortError' ? 'Agent B 上游大模型响应超时，请检查网络或更换响应更快的大模型' : error?.message || String(error),
    })
  }
}
