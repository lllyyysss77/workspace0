
import { BASE_CHAR_WRITE_MS } from '../agent-b-v2/timing.js'
/**
 * 第1步 → 板书参数书稿页 交接
 * 信号：用户点击「确定进入生成表」
 * 核心：题目内容、题型、板书侧重 + 第1步已定题目坐标
 */
/* 画布参数【唯一真源】
 * 全项目画布尺寸 / 题目字号 / 板书字号 / 字体族 / 颜色 / 行高口径只在此定义，其余位置一律 import。
 * 禁止再写字面值（30 / 38 / 1726 / 980 / 微软雅黑栈 / #dc2626 / #000000）；发现别处硬编码 = 那处是 bug。
 * 注意 skills/ 下的 html 是测试草稿，不是本文件的依据。
 *
 * ★ Task 10 修复 (2026-09-21)：恢复甲方原始要求（row-player.html v1.1 2026-09-17 拍板版）
 *   - 板书字号 38px → 40px（2026-10-22 夏夏实测「还是小了一点」；38 为 2026-09-17 的 35/42 折中）
 *   - 字距 0-2px 微小随机 → 三路抖动（字号/基线/字距）+ 位置抖动（⚠ 2026-10-17 夏夏拍板书写抖动全拔：三路+位置+逐字旋转+整行微倾均已归零退役，手写感只由手写字体+rough笔触承载）
 *
 * ★ 字体宪法 v2.4（2026-10-25 夏夏令「默认的板书手写字体换成这个」——fonts.zeoseven.com/items/490 页
 *   实测数字+中文间距舒适）：默认主字体复位栗壳坚坚体 LikeJianJianTi(490)（2026-09-17 曾换乔木 507，
 *   2026-10-25 复位）；2 选 1 扩为 3 选 1：lijian 栗坚（默认）/ qiaomu 乔木 / shaohua 韶华。
 *   旧 localStorage/旧档的 'qiaomu' 仍是合法显式选择（数据随档走不弃档）；新默认只对无选择值生效。
 *   分数字号教义（同日）：分数分子/分母 = 板书字号的 3/5（0.6，40px→24px，夏夏原话「5分3大小，不要太小」），
 *   DOM 端 superFilter renderBoardSegmentHtml .6em / 画布端 rowImage 0.6 档同源（旧 .82em/0.66 废止）。
 *
 * ★ 字体宪法 v2（2026-10-15 夏夏拍板，全库归一）：
 *   - 画布 1726×980px（以实际硬编码画布尺寸为准）
 *   - 题目：微软雅黑 30px（印刷体）；题目之外：板书 40px 手写体
 *   - 板书字体 2 种可选：默认平方乔木体(507)；备选链 157韶华→511上上谦→510三生→509韶拓→490栗坚（按栈自动降级）
 *   - ★ v2.1（2026-10-15 同日）：UI 下拉切换器接入。选择值 = uiSettings.handwritingFontChoice
 *     （数据键，随档走），全消费端用 resolveHandwritingFont(choice) 派生，禁止手写字面量；
 *     备选态 = 韶华(157)主链（157→511→510→509→490→楷体，不含乔木 507——选了韶华就不要乔木）
 *   - 颜色：分析区红色，其余全部黑色（渲染端色值唯一真源 = ANALYSIS_TEXT_COLOR / BOARD_TEXT_COLOR）
 *   - 行高 = 自然行高（CSS line-height: normal / 字体自身度量），不设强制行高规范（旧 1.65 / 1.7± 已废止）
 *   - 每个标签区域内 CSS 流动自适应：行内段落自然间距、自然换行；布局由渲染层编译期度量排版（唯一布局权威）
 */
export const CANVAS_SIZE = { width: 1726, height: 980, unit: 'px', origin: '左上角(0,0), X向右Y向下' }
export const COORDINATE_SYSTEM = '百分比坐标 0-100'
export const QUESTION_FONT_SIZE = 30
// ★ 字体宪法 v2：题目印刷体 = 微软雅黑（夏夏 2026-10-15 拍板；旧 Segoe UI 优先栈已废止）
export const QUESTION_FONT_FAMILY = '"Microsoft YaHei"'
export const QUESTION_FONT_FAMILY_TEXT = '微软雅黑（印刷体，本地字体）'

export const BOARD_FONT_SIZE = 40
export const BOARD_FONT_RATIO_TEXT = '约题目的1.2~1.5倍，推荐40px'
// ★ 字体宪法 v2.4（2026-10-25 夏夏令复位）：主手写体 = 栗壳坚坚体 LikeJianJianTi (CDN 490，CSS 族名

//   「2 选 1」扩为「3 选 1」：lijian（默认）/ qiaomu / shaohua；未知值一律兑底默认 lijian。
export const HANDWRITING_FAMILY = 'LikeJianJianTi'
export const HANDWRITING_FAMILY_ALT = '平方韶华体'
export const HANDWRITING_FAMILY_QIAOMU = '平方乔木体'


//   除号 .-. / 分数横杆画布绘制按 measureText 墨芯锚定，CDN 不可达时按回退印刷体度量即坏象。
//   本地 css 同时注册三枚字体（栗坚 + 韶华双注册名 + 乔木），cssHrefs 元数据与真实加载源同步名实一致。
export const BOARD_FONT_LOCAL_CSS = '/fonts/board-local.css'
export const HANDWRITING_CSS_HREF = BOARD_FONT_LOCAL_CSS
// ★ v2.1→v2.4 字体切换器（UI 下拉 3 选 1）：选择值全链路唯一键 = uiSettings.handwritingFontChoice
//   注册表/解析器/字体源构造器是选择态唯一派生口，消费端禁止手写备选栈字面量
export const HANDWRITING_FONT_CHOICES = [
  { id: 'lijian', label: '栗壳坚坚体（默认）', family: HANDWRITING_FAMILY },
  { id: 'qiaomu', label: '平方乔木体', family: HANDWRITING_FAMILY_QIAOMU },
  { id: 'shaohua', label: '平方韶华体', family: HANDWRITING_FAMILY_ALT },
]
export const HANDWRITING_FONT_CHOICE_DEFAULT = 'lijian'
// ★ v2.4 完整字体栈（与 row-player.html HAND_FONT_STACKS 块同步镜像；值级一致由
//   test-font-single-source H2 哨兵 noWs 压缩比对锁死，改栈先跑哨兵）
//   默认态（lijian）顺序：490 栗壳坚坚体（主）→ 507 平方乔木体 → 157 平方韶华体 → 511 平方上上谦体
//   → 510 平方三生体 → 509 平方韶拓体 → 系统楷体
export const HANDWRITING_FONT_STACK = [
  '"LikeJianJianTi"',
  '"平方乔木体"',
  '"平方韶华体"',
  '"平方上上谦体"',
  '"平方三生体"',
  '"PingFangSaTuoTi"',
  'KaiTi',
  'STKaiti',
  '"PingFang SC"',
  'serif',
].join(', ')
// ★ 字体源 2026-12-02 全量本地归一（夏夏令）：唯一加载源 = 本地 /fonts/board-local.css
//   （栗坚 + 韶华双注册名 + 乔木三枚 @font-face，TTF 全英文路径）；CDN 511/510/509 已移除，
//   栈内上上谦/三生/韶拓三个族名已无任何 @font-face——备选档缺字时按 CSS 栈序静默落回
//   栗坚字形（混排），而非系统楷体；用户 UI 本就 3 选 1，三死名不影响可选能力。
export const HANDWRITING_CSS_HREF_FALLBACKS = [
  BOARD_FONT_LOCAL_CSS,                                // 主：栗壳坚坚体 + 韶华 + 乔木（本地源）
]

export const HANDWRITING_FONT_STACK_QIAOMU = [
  '"平方乔木体"',
  '"平方韶华体"',
  '"平方上上谦体"',
  '"平方三生体"',
  '"PingFangSaTuoTi"',
  '"LikeJianJianTi"',
  'KaiTi',
  'STKaiti',
  '"PingFang SC"',
  'serif',
].join(', ')

export const HANDWRITING_FONT_STACK_ALT = [
  '"平方韶华体"',
  '"平方上上谦体"',
  '"平方三生体"',
  '"PingFangSaTuoTi"',
  '"LikeJianJianTi"',
  'KaiTi',
  'STKaiti',
  '"PingFang SC"',
  'serif',
].join(', ')
// ★ 选择态 CSS 链（2026-12-02 全量本地归一：各态唯一加载源 = 本地 board-local.css）

const HANDWRITING_CSS_LIST_QIAOMU = [
  BOARD_FONT_LOCAL_CSS,
]
const HANDWRITING_CSS_LIST_SHAOHUA = [
  BOARD_FONT_LOCAL_CSS,
]
// 选择值解析器（唯一派生口）：未知值一律兑底默认 lijian（旧档/手改 JSON 防污染）
//   ★ 注意：旧档显式存 'qiaomu'/'shaohua' 是当时用户态数据，继续按字面兑现（数据随档走）；
//   旧默认时代的「未选择」档不带此键 → 落到兑底默认 = 新默认栗坚。
export function resolveHandwritingFont(choice) {
  if (choice === 'shaohua') {
    return {
      choice: 'shaohua',
      family: HANDWRITING_FAMILY_ALT,
      cdn: '157',
      fontStack: HANDWRITING_FONT_STACK_ALT,
      cssHrefs: HANDWRITING_CSS_LIST_SHAOHUA,
    }
  }
  if (choice === 'qiaomu') {
    return {
      choice: 'qiaomu',
      family: HANDWRITING_FAMILY_QIAOMU,
      cdn: '507',
      fontStack: HANDWRITING_FONT_STACK_QIAOMU,
      cssHrefs: HANDWRITING_CSS_LIST_QIAOMU,
    }
  }
  return {
    choice: 'lijian',
    family: HANDWRITING_FAMILY,
    cdn: '490',
    fontStack: HANDWRITING_FONT_STACK,
    cssHrefs: [...HANDWRITING_CSS_HREF_FALLBACKS],
  }
}
// fontSource.handwriting 完整对象唯一构造器（buildCanvasParams 与消费端覆写共用，不出现第二份拼装）
export function handwritingFontSourceFor(fontChoice) {
  const sel = resolveHandwritingFont(fontChoice)
  return {
    family: sel.family,
    choice: sel.choice,
    fontStack: sel.fontStack,
    label: `手写体（分析/解答/总结板书，主字体=${sel.family} CDN ${sel.cdn}）`,
    fontWeight: 'normal',
    cssHref: sel.cssHrefs[0],
    cssHrefFallbacks: sel.cssHrefs,
    loadSnippet: `<link href="${sel.cssHrefs[0]}" onload="this.rel='stylesheet'" rel="preload" as="style" crossorigin />`,

    loadSnippetFallbacks: sel.cssHrefs.slice(1).map(
      href => `<link rel="stylesheet" href="${href}" media="print" onload="this.media='all'" />`
    ).join('\n        '),
    fallbackSnippet: `<noscript><link rel="stylesheet" href="${sel.cssHrefs[0]}" /></noscript>`,
    usage: `渲染前必须先加载该 CSS（font-family: "${sel.family}"; font-weight: normal），字体栈 fallback 顺序见 fontStack；${sel.cdn} 不可用时按栈降级`,
  }
}
// ★ 字体宪法 v2.2（v2 2026-10-15 拍板自然行高；v2.2 2026-10-16 夏夏追加 +2px 分数余量）：自然行高，不设强制行高规范。
//   渲染口径：DOM 用 line-height: normal；画布用字体度量（fontBoundingBoxAscent+Descent），两者同源。
//   分数余量：分数记法（分子在上/分母在下——画布 frac 真排版 + 题目层 KaTeX 行内公式）会越出字体自然行盒，
//   纯 normal 相邻行视觉贴死，自然行高之上统一再加 NATURAL_LINE_HEIGHT_EXTRA_PX（px，设计坐标系 1726×980）：
//   画布直接加 px（row-player 镜像常量 NATURAL_LH_EXTRA_PX）；DOM 用 src/lib/naturalLineHeight.js 度量比数 + 2px 折算无单位 line-height。
//   估算口径（B 感知垂直跨度 / 服务端换行预判）= 字号 × LINE_HEIGHT_ESTIMATE_RATIO + NATURAL_LINE_HEIGHT_EXTRA_PX。
//   旧 QUESTION_LINE_HEIGHT=1.65 / BOARD_LINE_HEIGHT 1.7±(1.55~1.85) 已全库废止拔除。
export const LINE_HEIGHT_POLICY_TEXT = '题目层：自然行高（CSS line-height: normal / 字体自身度量）+2px 分数余量，不设强制行高规范；板书层（分析/解答/总结，2026-12-03 拍板）：固定比行高——普通行 = 字号×1.2、分数堆叠行 = 字号×1.6，不再叠任何像素余量；区域内行内段落自然间距、自然换行，内容不得溢出所在区框'
export const LINE_HEIGHT_POLICY_SHORT = '自然+2px 分数余量（无强制行高规范）'
export const LINE_HEIGHT_ESTIMATE_RATIO = 1.2
export const NATURAL_LINE_HEIGHT_EXTRA_PX = 2
// ★ 板书固定比行高（2026-12-03 拍板，v2.2/v2.3 的「自然行高 + 2px 分数余量 + 2px 行距呼吸 = 4px」整条退役，别再回填）：
//   普通行 = 字号×1.2（40→48、35→42）；分数堆叠行 = 字号×1.6（40→64、35→56）。
//   消费端：row-player 镜像 TUNING.NORMAL_LH_RATIO / TUNING.FRAC_LH_RATIO（行距推进/换列判定/换列预判同一入口 boardRowAdvance）；
//   DOM 板书层（RealBoardPreview）直接用同一对比数折算无单位 line-height，两端不再各自叠 px。
export const BOARD_LH_RATIO_NORMAL = 1.2
export const BOARD_LH_RATIO_STACKED = 1.6
export const BOARD_LINE_HEIGHT_POLICY_SHORT = '固定比：普通行 1.2 / 分数行 1.6（无像素余量）'
// ★ 字体宪法 v2：颜色唯一真源——分析区红色，其余全部黑色（画布/ DOM 渲染端色值从这里派生）
export const ANALYSIS_TEXT_COLOR = '#dc2626'
export const BOARD_TEXT_COLOR = '#000000'
// ★ 板书速度真相源（timing.js BASE_CHAR_WRITE_MS=240ms/字 为唯一代码真源）：1秒4~5字 + ±30ms 抖动 + 超音频窗口自适应加速
export const BOARD_SPEED_CHARS_PER_SEC = Math.round((1000 / BASE_CHAR_WRITE_MS) * 10) / 10  // 从 timing.js 派生（240ms/字 → 4.2 字/秒），禁止再写字面值
export const BOARD_SPEED_JITTER = 0.12       // ±30ms/240ms ≈ ±12% 轻微抖动（timing.js jitter ±30ms 真源换算）
export const BOARD_SPEED_ADAPTIVE_COMPRESS = true  // 书写时长超出音频窗口时自适应加速压进音频内

/** 生成 handoff 的 canvasParams：stepHandoff 生成与 server 兜底补全共用同一份
 *  v2.1：可选 fontChoice 参数（默认 qiaomu）——A→B 交接契约永远默认态；
 *  用户态选择（B 工作台下拉）由消费端用 handwritingFontSourceFor(choice) 覆写 fontSource.handwriting */
export function buildCanvasParams(fontChoice = HANDWRITING_FONT_CHOICE_DEFAULT) {
  const fontSel = resolveHandwritingFont(fontChoice)
  const boardFamily =
    `${fontSel.family}（手写体，网络字体 fontSource.handwriting 主 CDN ${fontSel.cdn}，font-weight: normal，${BOARD_FONT_RATIO_TEXT}）`
  return {
    canvasSize: { ...CANVAS_SIZE },
    coordinateSystem: COORDINATE_SYSTEM,
    fontSource: {
      // ★ v2.1：handwriting 字段唯一构造点 = handwritingFontSourceFor（默认/备选双态共用拼装器）
      handwriting: handwritingFontSourceFor(fontChoice),
      question: {
        family: QUESTION_FONT_FAMILY_TEXT,
        stack: QUESTION_FONT_FAMILY,
        label: '印刷体（题目层，微软雅黑本地字体，不加载网络字体）',
        fontWeight: 'normal',
      },
    },
    fontSize: {
      question: { px: QUESTION_FONT_SIZE, family: `微软雅黑（印刷体，${QUESTION_FONT_SIZE}px）`, color: '黑色' },
      analysis: { px: BOARD_FONT_SIZE, family: boardFamily, color: '红色' },
      solution: { px: BOARD_FONT_SIZE, family: boardFamily, color: '黑色' },
      summary: { px: BOARD_FONT_SIZE, family: boardFamily, color: '黑色' },
    },
    lineHeight: {
      // ★ 2026-12-03：题目 自然+2px 分数余量；板书 固定比（普通 1.2 / 分数 1.6，无像素余量）。
      //   estimateRatio/extraPx 仅供 B 估算题目层垂直跨度；normalRatio/stackedRatio 是板书层唯一行高口径（旧 boardExtraPx=4 已退役）。
      policy: LINE_HEIGHT_POLICY_TEXT,
      question: LINE_HEIGHT_POLICY_SHORT,
      others: BOARD_LINE_HEIGHT_POLICY_SHORT,
      estimateRatio: LINE_HEIGHT_ESTIMATE_RATIO,
      extraPx: NATURAL_LINE_HEIGHT_EXTRA_PX,
      normalRatio: BOARD_LH_RATIO_NORMAL,
      stackedRatio: BOARD_LH_RATIO_STACKED,
    },
    letterSpacing: {
      question: '0',
      others: '下游渲染参数：字距均匀无随机（2026-10-17 书写抖动全拔，B 不需要处理）',
    },
    style: '老师上课草算演示，微微达芬奇手稿style（草稿推演质感，轻盈生动；板书不可溢出所在区域——区即容器，内容必须留在各区框内）',

    boardSpeed: `下游渲染参数：1秒约${BOARD_SPEED_CHARS_PER_SEC}个汉字，每行±${BOARD_SPEED_JITTER * 100}%轻微抖动；书写时长超出音频窗口时自适应加速压进音频内（音频=行时长唯一主时钟）`,
    boardSpeedCharsPerSec: BOARD_SPEED_CHARS_PER_SEC,
    boardSpeedJitter: BOARD_SPEED_JITTER,
    boardSpeedAdaptiveCompress: BOARD_SPEED_ADAPTIVE_COMPRESS,
    actionSpeed: 'rough-notation underline/circle',
    lineHeightPolicy: LINE_HEIGHT_POLICY_TEXT,
  }
}

export function hasUsableAgentAKnowledge(analysis) {
  return Array.isArray(analysis?.coreKnowledge) && analysis.coreKnowledge.length > 0
}

/* relatedKnowledge 每项取可读文本的唯一真源读取口（第八轮 2026-10-13 契约归一）
 * A 链真源形状 = 中文字段对象（Step1Entry 从 coreKnowledge 映射：知识点/考点/策略方法/易错点/总结归纳/_formula）
 * 历史兼容：字符串（旧档/人工编辑）与英文字段（knowledgePoint/name/title）
 * 全仓读 relatedKnowledge 项文本一律 import 此函数，禁止再写 k.xxx || k.yyy 的局部猜测链 */
export function knowledgeItemText(item) {
  if (typeof item === 'string') return item
  if (item && typeof item === 'object') {
    return String(item['知识点'] ?? item.knowledgePoint ?? item.name ?? item.title ?? '').trim()
  }
  return ''
}

/* 题型比例判断（SK-06 绑定CU）
 * 根据题型、知识点、题目文本判断属于 a/b/c/d/e 哪类，给出各stage时间占比建议
 * a 计算确定：整数/小数/分数计算、竖式、口算 → 解答50-78%为主
 * b 方法确定：图形面积/周长、植树、鸡兔同笼、归一、税率、利率、比和比例 → 解答55-65%
 * c 答案不确定：最值、规律、列举组合、开放应用 → 分析≈解答25-50%
 * d 建模推导：行程、工程、浓度、等量代换、列方程 → 边画边讲，解答55-70%
 * e 概念确定：图形认识、概念辨析、单位换算、定义判定 → 读题+直接判定，分析可近0
 */
const STAGE_RATIO_TABLE = {
  a: {
    cuCode: 'CU-02',
    category: '计算确定',
    topicExamples: '整数计算、小数宝典(加减乘除)、分数计算、竖式/口算',
    analysisPct: '4-12%',
    solutionPct: '50-78%',
    summaryPct: '15-28%',
    introPct: '7%',
    essence: '解答绝对主体+收尾必做法则/方法大总结；读题/寒暄极短',
    keywords: ['计算', '整数', '小数', '分数', '竖式', '口算', '加减乘除', '四则运算'],
  },
  b: {
    cuCode: 'CU-03',
    category: '方法确定',
    topicExamples: '长方形&正方形(面积/周长)、平行四边形/梯形(面积)、植树、鸡兔同笼(假设)、归一、税率、利润利率、比和比例',
    analysisPct: '5-15%',
    solutionPct: '55-65%',
    summaryPct: '5-10%',
    introPct: '23%',
    essence: '解答绝对主体，标准结构',
    keywords: ['长方形', '正方形', '平行四边形', '梯形', '面积', '周长', '植树', '鸡兔同笼', '归一', '税率', '利润', '利率', '比和比例', '比例'],
  },
  c: {
    cuCode: 'CU-01',
    category: '答案不确定',
    topicExamples: '最值(开放)、规律&算式规律(探索)、列举与组合(方案)、开放应用',
    analysisPct: '25-40%',
    solutionPct: '38-50%',
    summaryPct: '8-14%',
    introPct: '13%',
    essence: '分析≈解答，试错链承载决策（分析=试错探索含否定/重选；解答=收敛结论）',
    keywords: ['最值', '最大', '最小', '规律', '找规律', '列举', '组合', '开放', '至少', '至多', '可能'],
  },
  d: {
    cuCode: 'CU-04',
    category: '建模推导',
    topicExamples: '行程、工程、浓度、等量代换与应用、列方程解应用',
    analysisPct: '5-15%',
    solutionPct: '55-70%',
    summaryPct: '5-10%',
    introPct: '20%',
    essence: '边画边讲，模型即分析载体',
    keywords: ['行程', '相遇', '追及', '工程', '浓度', '等量代换', '列方程', '解方程', '方程'],
  },
  e: {
    cuCode: 'CU-05',
    category: '概念确定',
    topicExamples: '图形认识与分类、概念辨析(质数合数/奇偶/因数倍数)、单位换算判定、定义判定',
    analysisPct: '0-8%',
    solutionPct: '55-65%',
    summaryPct: '5-10%',
    introPct: '29%',
    essence: '读题+直接判定，分析可近0',
    keywords: ['图形认识', '分类', '概念辨析', '单位换算', '定义', '判断', '比较', '辨认'],
  },
}

export function detectStageRatio(problemType, relatedKnowledge, problemText) {
  const text = `${problemType || ''} ${(relatedKnowledge || []).map(knowledgeItemText).join(' ')}` + ` ${problemText || ''}`
  let bestMatch = null
  let bestScore = 0
  for (const [key, rule] of Object.entries(STAGE_RATIO_TABLE)) {
    let score = 0
    for (const kw of rule.keywords) {
      if (text.includes(kw)) score += 1
    }
    if (score > bestScore) {
      bestScore = score
      bestMatch = key
    }
  }
  if (!bestMatch) return null
  const rule = STAGE_RATIO_TABLE[bestMatch]
  return {
    type: bestMatch,
    cuCode: rule.cuCode,
    category: rule.category,
    topicExamples: rule.topicExamples,
    suggestedRatio: {
      analysis: rule.analysisPct,
      solution: rule.solutionPct,
      summary: rule.summaryPct,
      introAndClosing: rule.introPct,
    },
    essence: rule.essence,
    confidence: bestScore >= 2 ? 'high' : 'medium',
  }
}

export function buildStep1Handoff(input = {}) {
  const problemText = String(input.problemText || '').trim()
  const problemType = input.problemType || null
  const boardFocus = input.boardFocus || null
  const imageKind = input.imageKind || (input.keepOriginal ? 'has_diagram' : 'text_only')
  const topicLayout = roundLayoutNumbers(input.topicLayout ? JSON.parse(JSON.stringify(input.topicLayout)) : null)
  const relatedKnowledge = Array.isArray(input.relatedKnowledge)
    ? JSON.parse(JSON.stringify(input.relatedKnowledge))
    : null

  // Agent A 深度知识点分析结果（识别时 LLM 直接产出）
  const knowledgeAnalysis = hasUsableAgentAKnowledge(input.knowledgeAnalysis)
    ? JSON.parse(JSON.stringify(input.knowledgeAnalysis))
    : null

  // 从 knowledgeAnalysis 提取参考年级（供 Agent B 参考）
  const suggestedGrade = String(input.suggestedGrade || knowledgeAnalysis?.suggestedGrade || '').trim()

  // Agent A 与 Agent B 只使用同一套百分比坐标。
  const coordinateSpec = {
    coordinateSystem: '百分比坐标（0—100），原点左上',
    format: {
      region: '区域：[左%, 上%, 宽%, 高%]，所有百分比最多保留 2 位小数',
      point: '起点/终点：[x%, y%]',
    },
    example: '若分析区动作锚点为 [6, 40.62]，则动作参考点为 [6, 40.62]（40.62 = 默认分析区 y，见 boardLayout.js DEFAULT_BOARD_PLAN 派生）',
  }

  // 从 boardPlan 提取各区域定位锚点（落座标签 + 区域参考起点，板书由渲染层自然排版）
  const boardPlan = roundLayoutNumbers(input.boardPlan ? JSON.parse(JSON.stringify(input.boardPlan)) : null)
  const zoneAnchors = extractZoneAnchors(boardPlan, topicLayout)

  // 画布参数（Agent B 动作坐标与渲染区域参考，固定值不随题目变化）
  const ratioResult = detectStageRatio(problemType, relatedKnowledge, problemText)

  const canvasParams = buildCanvasParams()

  return {
    handoffVersion: 1,
    confirmedAt: new Date().toISOString(),
    problemText,
    problemType,
    boardFocus,
    relatedKnowledge,
    knowledgeAnalysis,
    suggestedGrade,
    uncertainItems: Array.isArray(input.uncertainItems) ? JSON.parse(JSON.stringify(input.uncertainItems)) : [],
    suggestedLayout: input.suggestedLayout || null,
    imageKind,
    keepOriginal: Boolean(input.keepOriginal),
    // 两张图严格分家：
    //   screenshotUrl = 画布整版快照（题目+四区+网格），只给 Agent B 做视觉/布局参考；
    //   sourceImageUrl = 用户上传的原题图片（/pic/source-*.jpg），给播放器题目区贴图。
    // 旧档只有 screenshotUrl；播放器必须优先用 sourceImageUrl，禁止把画布快照当原题图。
    sourceImageUrl: input.sourceImageUrl || null,
    sourceImageName: input.sourceImageName || null,
    hasSourceImage: Boolean(input.hasSourceImage),
    coordinateSpec,
    zoneAnchors,
    topicLayout,
    boardPlan,
    canvasParams,
    showGrid: Boolean(input.showGrid),
    agentPageName: input.agentPageName || '',
    agentCapability: input.agentCapability || '',
    screenshotUrl: input.screenshotUrl || null,
    knowledgeBasePath: input.knowledgeBasePath || 'doc/knowledge-a.compact.json',
    essence: input.essence || ratioResult?.essence || '解答为主体，板书草算推演，启发式引导孩子形成直觉',
    // 题型比例建议（SK-06 绑定CU）：根据题型判断 a/b/c/d/e 类，给出各stage时间占比建议
    // 同时提供 stageRatioSuggestion 与 环节配比占比，供 Agent B 与下游全面直接引用
    stageRatioSuggestion: ratioResult,
    环节配比占比: ratioResult,
  }
}

function roundLayoutNumbers(value) {
  if (Array.isArray(value)) return value.map(roundLayoutNumbers)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, roundLayoutNumbers(item)]))
  }
  return typeof value === 'number' && Number.isFinite(value)
    ? Number(value.toFixed(2))
    : value
}

/**
 * 从 boardPlan + topicLayout 提取各区域的标签位置和动作参考位置。
 * 这些坐标会传给 Agent B，让它在生成 draw 动作时有明确的落点参考。
 * ★ Task 60 导出：布局修订同步链需要重派生 zoneAnchors（见 applyBoardPlanRevision）。
 */
export function extractZoneAnchors(boardPlan, _topicLayout) {
  if (!boardPlan) return null
  const anchors = {}
  // 题目区
  if (boardPlan.topicLabel || boardPlan.question) {
    anchors.question = {
      label: boardPlan.topicLabel || null,
      labelStartCoord: boardPlan.topicLabel
        ? { x: boardPlan.topicLabel.x, y: boardPlan.topicLabel.y }
        : null,
      regionStartCoord: boardPlan.question
        ? { x: boardPlan.question.x, y: boardPlan.question.y, w: boardPlan.question.w, h: boardPlan.question.h || null }
        : null,
    }
  }
  // 分析区、解答区、总结区
  const zones = ['analysis', 'solution', 'summary']
  const labelZones = ['analysisLabel', 'solutionLabel', 'summaryLabel']
  for (let i = 0; i < zones.length; i += 1) {
    const zone = zones[i]
    const labelKey = labelZones[i]
    const label = boardPlan[labelKey]
    const region = boardPlan[zone]
    if (label || region) {
      anchors[zone] = {
        label: label || null,
        labelStartCoord: label
          ? { x: label.x, y: label.y }
          : null,
        regionStartCoord: region
          ? { x: region.x, y: region.y, w: region.w, h: region.h || null }
          : null,
      }
    }
  }
  return anchors
}

/**
 * ★ Task 60 归一（2026-10-22 夏夏拍板「不能回老路坑」）：布局修订三处同步唯一入口。
 * 病理（60-a 子代理实测揪出）：布局修订只覆写 boardPlan 时，handoff.zoneAnchors
 * （LLM actionSpec 落点参考，agentBV2Handler 与 boardPlan 同时进 prompt）与
 * handoff.topicLayout（BoardContentLayer 的 plan computed 对 topicLabel/question
 * 优先读取）仍持旧坐标 → 「动作按旧坐标、文字按新布局」错位 + 预览旧位置。
 * 一处覆写、三处同步：boardPlan 覆写 + zoneAnchors 重派生 + topicLayout 三键对齐。
 */
export function applyBoardPlanRevision(handoff, newBoardPlan) {
  if (!handoff || !newBoardPlan) return handoff
  const topicLayout = { ...(handoff.topicLayout || {}) }
  if (newBoardPlan.topicLabel) topicLayout.topicLabel = { ...newBoardPlan.topicLabel }
  if (newBoardPlan.question) {
    topicLayout.question = { ...(topicLayout.question || {}), ...newBoardPlan.question }
  }
  if (newBoardPlan.image !== undefined) topicLayout.image = newBoardPlan.image
  return {
    ...handoff,
    boardPlan: newBoardPlan,
    zoneAnchors: extractZoneAnchors(newBoardPlan, topicLayout),
    topicLayout,
  }
}
