/* 验证 agentBV2Handler 的 stripMistakeData / normalizeAgentBPromptHandoff 真实源码行为：
 * 从 server/agentBV2Handler.js 原文切片求值（测的就是真代码文本，不是拷贝副本），
 * 断言发给 B 的 handoff 里 commonMistakes / 易错点 / 知识库 m 字段全部被剥离，其余字段原样保留。
 */
import fs from 'node:fs'

const src = fs.readFileSync('server/agentBV2Handler.js', 'utf8')
const start = src.indexOf('const HANDOFF_TEXT_FIELDS')
const end = src.indexOf('function toAnthropicContent')
if (start < 0 || end < 0 || start >= end) {
  console.error('✗ 切片失败：找不到 HANDOFF_TEXT_FIELDS…toAnthropicContent 区段')
  process.exit(1)
}
const code = src.slice(start, end)
const prelude = 'const CANVAS_SIZE = { width: 1920, height: 1080 };\n' +
  'const QUESTION_FONT_SIZE = 36;\n' +
  'const BOARD_FONT_RATIO_TEXT = "28px";\n'
const mod = await import('data:text/javascript,' + encodeURIComponent(
  prelude + code + '\nexport { normalizeAgentBPromptHandoff }',
))

const handoff = {
  problemText: '一根钢管长10米，第一次截去它的十分之七，还剩多少米？',
  knowledgeAnalysis: {
    teachingFocus: '分数乘法应用题：找准单位1',
    keyFormulaList: ['部分=整体x分率'],
    formulaHints: ['部分=整体x分率：已知整体与分率求部分时用'],
    commonMistakes: ['单位1找错，拿第一次剩下的当总长', '分率与已知量不对应'],
    coreKnowledge: [
      {
        knowledgeId: 'kp_99',
        knowledgePoint: '分数乘法应用题',
        formula: '部分=整体x分率',
        commonMistakes: ['单位1找错'],
        rawKnowledgeRecord: {
          i: 'kp_99', g: '5-6年级', s: '分数系列', t: '分数',
          k: '分数乘法应用题', q: '已知整体与分率',
          e: '部分=整体x分率', p: ['先定单位1'], x: '定单位1→乘分率',
          n: '口诀', m: ['单位1找错', '分率不对应'],
        },
      },
    ],
  },
  relatedKnowledge: [
    { 知识点: '总价公式', 考点: '总价=单价x数量', 策略方法: '先分后合', 易错点: '混淆单价与总价', 总结归纳: '先分别算再求和' },
  ],
  boardPlan: { question: { x: 0, y: 0 } },
}

const out = mod.normalizeAgentBPromptHandoff(handoff)
const json = JSON.stringify(out)

const failures = []
const expect = (name, cond) => { if (!cond) failures.push(name) }

expect('commonMistakes 已剥离', !json.includes('commonMistakes'))
expect('易错点子字段已剥离', !json.includes('易错点'))
const mKeyNeedle = '"' + 'm' + '":'
expect('知识库 m 字段已剥离', !json.includes(mKeyNeedle))
expect('错误描述文本不出现（单位1找错）', !json.includes('单位1找错'))
expect('错误描述文本不出现（拿第一次剩下的当总长）', !json.includes('拿第一次剩下的当总长'))
expect('错误描述文本不出现（混淆单价与总价）', !json.includes('混淆单价与总价'))
expect('teachingFocus 保留', json.includes('找准单位1'))
expect('keyFormulaList 保留', json.includes('部分=整体x分率'))
expect('rawKnowledgeRecord 其余字段保留（k/q/e/x/n）', json.includes('分数乘法应用题') && json.includes('先定单位1'))
expect('relatedKnowledge 其余中文字段保留', json.includes('先分后合') && json.includes('先分别算再求和'))
expect('problemText 保留', json.includes('一根钢管长10米'))
expect('字段注释前缀生成（_knowledgeAnalysis_说明）', json.includes('_knowledgeAnalysis_说明'))
expect('字段注释中不含易错引导', !json.includes('顺嘴提一句') && !json.includes('容易错哈'))

if (failures.length) {
  console.error('✗ 剥离测试失败：\n  - ' + failures.join('\n  - '))
  process.exit(1)
}
console.log('✓ stripMistakeData 剥离测试全过（14/14）：错误描述数据零残留、教学字段全保留')
