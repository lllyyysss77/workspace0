/* Agent B / Check Agent 提示词唯一导出入口 + 语义哨兵（2026-12-04 单文件版）
 * 背景：三层拼装（prompt/{contract,style,appendix}.js + 李永乐七模块）已按用户拍板合并为两份完整单文件：
 *   src/agent-b-v2/prompt.js（默认风格全文）与 src/agent-b-v2/skills/liyongle-elementary/index.js（李永乐风格全文）。
 *   两份文件里的契约段与附录段是同一段文本的两份拷贝——本脚本逐字节对拍两份的契约段与附录段，
 *   改一漏一 = 红灯（防漂移，接棒原「import 唯一真源」机制）。
 * 同时承接全部语义断言（宪法级 / 铁律 / keyFormulaList / 附录毛料 / §5 起笔口径 / 样例 JSON 与预算），
 * 全绿才导出三份完整提示词 md 到 download/；改动提示词后跑本脚本 = 导出 + 复检一次完成。
 * 用法：node scripts/export-agentb-prompts.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'download')

const { AGENT_B_V2_SYSTEM_PROMPT } = await import('../src/agent-b-v2/prompt.js')
const { getSkillById } = await import('../src/agent-b-v2/skills/index.js')
const { CHECK_AGENT_SYSTEM_PROMPT } = await import('../src/check-agent/prompt.js')

const liyongle = getSkillById('liyongle-elementary')
const defaultSkill = getSkillById('default-fallback')
const prompts = {
  'default-fallback': { title: '系统标准（default-fallback）', text: defaultSkill.buildSystemPrompt() },
  'liyongle-elementary': { title: '李永乐小学风格（liyongle-elementary）', text: liyongle.buildSystemPrompt() },
  'check-agent': { title: 'Check Agent 校对（check-agent）', text: CHECK_AGENT_SYSTEM_PROMPT },
}

// ---------- 切分：契约段 / 风格段 / 附录段（分隔符 \n\n---\n\n，首尾各一） ----------
const SPLIT = '\n\n---\n\n'
function splitSections(text) {
  const first = text.indexOf(SPLIT)
  const last = text.lastIndexOf(SPLIT)
  if (first < 0 || last < 0 || first === last) return null
  return {
    contract: text.slice(0, first),
    style: text.slice(first + SPLIT.length, last),
    appendix: text.slice(last + SPLIT.length),
  }
}

// ---------- 语义哨兵 ----------
const failures = []
const pass = []
function assert(name, cond, detail = '') {
  if (cond) { pass.push(name) } else { failures.push(name + (detail ? ` —— ${detail}` : '')) }
}

for (const [id, { text }] of Object.entries(prompts)) {
  // 1) 零控制字符（历史病灶：\frac 单反斜杠被当换页符，板面剩 rac{7}{10}）
  const ctrl = text.match(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g)
  assert(`[${id}] 零控制字符`, !ctrl, ctrl ? `出现 ${ctrl.length} 个控制字符` : '')
  assert(`[${id}] 无 rac{ 换页残骸`, !text.includes('rac{7}{10}') || text.includes('\\frac{7}{10}'))
}

// Agent B 两套单文件：结构与防漂移 + 铁律与 keyFormulaList
const SECTIONS = {}
for (const id of ['default-fallback', 'liyongle-elementary']) {
  const { text } = prompts[id]
  const sec = splitSections(text)
  SECTIONS[id] = sec
  assert(`[${id}] 单文件三段结构（契约 --- 风格 --- 附录）`, Boolean(sec))
  if (!sec) continue

  // 结构：契约段前置且全文唯一（防止风格层再抄一份契约）
  assert(`[${id}] 契约段以系统契约标题开头`, sec.contract.startsWith('\n# 小学数学讲题 Agent B · 系统契约'))
  assert(`[${id}] 契约标题全文唯一`, text.indexOf('# 小学数学讲题 Agent B · 系统契约') === text.lastIndexOf('# 小学数学讲题 Agent B · 系统契约'))
  assert(`[${id}] 附录段以高毛料附录开头且收尾`, sec.appendix.startsWith('\n## 附录：高毛料') && text.trimEnd().endsWith(sec.appendix.trimEnd()))

  // 宪法级条款在位
  assert(`[${id}] 宪法级·边念边写`, text.includes('边念边写') || text.includes('口播节奏 = 板书节奏') || text.includes('口播节奏就是板书节奏'))
  assert(`[${id}] 宪法级·不演错`, text.includes('严禁故意') || text.includes('绝不故意'))
  assert(`[${id}] 宪法级·读题一字不差`, text.includes('读题原文一字不差') || text.includes('一字不差'))
  // ★ 2026-12-05 三次裁定：板书与口播是同一套内容（直播板书，不许穿帮）——
  //   speech 讲到的条件/算式/结论必须落板，板上写的必须被念到；输出前逐行并排自检。
  assert(`[${id}] 宪法级·最高规则置顶`, text.includes('### 1.1 最高规则'))
  assert(`[${id}] 宪法级·每一行板书必须在口播里边写边念`, text.includes('每一行板书必须在对应 row 的口播稿里边写边念'))
  assert(`[${id}] §8·板书与口播一致性自检在位`, text.includes('13. **板书与口播同一套内容'))
  // 清除「指桑骂槐」式反例/错误写法示范：只留正确路径正例
  assert(`[${id}] 无「反例 vs 正例」示范残留`, !text.includes('反例 vs 正例'))
  assert(`[${id}] 无「错误写法」示范残留`, !text.includes('错误写法'))
  // ★ 2026-12-05 四次裁定：提示词内不得出现 ① 式排序（程序不支持该字形）
  assert(`[${id}] 无 ① 式排序`, !/[①②③④⑤⑥⑦⑧⑨⑩]/.test(text))

  // 铁律 3.3 与 keyFormulaList（输出规则核心）
  assert(`[${id}] 铁律3.3·关键公式写进分析区（必须，不是可选项）`, text.includes('关键公式写进分析区（必须，不是可选项）'))
  assert(`[${id}] 铁律3.3·分析区固定三行骨架`, text.includes('分析区固定三行骨架'))
  assert(`[${id}] keyFormulaList·字段表读取要求`, text.includes('keyFormulaList 是参考清单'))
  assert(`[${id}] keyFormulaList·调用旧知识`, text.includes('结合 relatedKnowledge、keyFormulaList'))
  // ★ 2026-12-05 用户二次裁定：指桑骂槐式引导整体禁止——第三人称归因（「好多小朋友容易
  //   这么做」）与第一人称试错提案一律删除，讲解只走正确路径。断言旧话术零残留。
  assert(`[${id}] 环2·只走正确路径口径在位`, text.includes('讲解只走正确路径'))
  assert(`[${id}] 错误预判/防坑/指桑骂槐零残留`,
    !text.includes('错误预判') && !text.includes('防坑') && !text.includes('好多小朋友') && !text.includes('很多小朋友'))
  assert(`[${id}] 「易错」字样零残留`, !text.includes('易错'))
  assert(`[${id}] 样例与板书无错误对比残留`, !text.includes('易错：') && !text.includes('不是10米'))
  assert(`[${id}] §8·每个公式都在分析区被 cue 过`, text.includes('都在分析区被 cue 过并写出来'))
  assert(`[${id}] 分式口径·JSON 双反斜杠条款`, text.includes('frac 的反斜杠在 JSON 字符字符串里必须写两次') || text.includes('frac 的反斜杠在 JSON 字符串里必须写两次'))

  // §6 起笔口径（2026-12-04 用户拍板：落笔只做微调，时间轴交给程序）
  assert(`[${id}] §6·落笔时间只做微调`, text.includes('落笔时间只做微调，时间轴交给程序'))
  assert(`[${id}] §6·短句一律 0`, text.includes('短句（≤14 字）一律 0'))
  assert(`[${id}] §6·不许用 0 掩盖超窗`, text.includes('不许把 startDelay 硬写成 0 来掩盖超窗'))

  // 2026-12-04 用户拍板：删除「列式一行、等号结果另起一行」错误规则，一步算式连写合法
  assert(`[${id}] 无「另起一行」拆行规则残留`, !text.includes('另起一行'))
  assert(`[${id}] 无「列式与结果绝不同板」错误规则`, !text.includes('列式与结果绝不同板'))
  assert(`[${id}] 一步算式连写口径在位`, text.includes('一步计算的完整算式连同等号与结果写在同一行'))

  // 附录（四环高毛料版）
  assert(`[${id}] 附录·A1—A6 六子节（四环结构）`, ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].every((t) => sec.appendix.includes(`### ${t} `)))
  assert(`[${id}] 附录·毛料密度 85% 天花板口径`, sec.appendix.includes('毛料密度约 85%'))
  assert(`[${id}] 附录·优先加密示例不加规则`, sec.appendix.includes('优先加密示例而不是加规则'))
  assert(`[${id}] 附录·词片重复最多一处`, sec.appendix.includes('「词片重复」最多一处'))
  assert(`[${id}] 附录毛料量达标（≥1500 字符，防缩水）`, sec.appendix.trim().length >= 1500, `当前 ${sec.appendix.trim().length} 字符`)

  // 开收场白与旧措辞清除
  assert(`[${id}] 开场白与收尾祝福`, text.includes('同学你好！很高兴为你讲解这道题！') && text.includes('路虽远，行则将至，加油！'))
  assert(`[${id}] 无「startDelay 默认 0」措辞`, !text.includes('startDelay 默认 0'))
  assert(`[${id}] 无「§5 四步」旧口径残留`, !text.includes('§5 四步'))
}

// 防漂移核心：两份单文件的契约段、附录段逐字节相同（改一漏一在这里红灯）
assert('【防漂移】契约段两份单文件逐字节相同', SECTIONS['default-fallback']?.contract === SECTIONS['liyongle-elementary']?.contract,
  `default ${SECTIONS['default-fallback']?.contract.length} 字符 vs liyongle ${SECTIONS['liyongle-elementary']?.contract.length} 字符`)
assert('【防漂移】附录段两份单文件逐字节相同', SECTIONS['default-fallback']?.appendix === SECTIONS['liyongle-elementary']?.appendix,
  `default ${SECTIONS['default-fallback']?.appendix.length} 字符 vs liyongle ${SECTIONS['liyongle-elementary']?.appendix.length} 字符`)
assert('【防漂移】默认版数据真源插值生效（契约段含画布尺寸）', prompts['default-fallback'].text.includes('尺寸画布') && /\d{3,4}×\d{3,4}/.test(prompts['default-fallback'].text))
assert('【防漂移】李永乐版数据真源插值生效（契约段含画布尺寸）', prompts['liyongle-elementary'].text.includes('尺寸画布') && /\d{3,4}×\d{3,4}/.test(prompts['liyongle-elementary'].text))

// Check Agent：ASR 不润色口径 + 连写合法口径
{
  const { text } = prompts['check-agent']
  assert('[check-agent] 保留口癖不润色成教案', text.includes('保留有用的口癖、犹豫、接话与轻微重复，不润色成教案'))
  assert('[check-agent] 行数守恒（不增删合并拆行）', text.includes('不增删、合并或拆行'))
  assert('[check-agent] 铁律3 同口径·分析区条件与公式必须落板', text.includes('分析区条件与公式必须落板'))
  assert('[check-agent] keyFormulaList 指导教学检查', text.includes('keyFormulaList') && text.includes('commonMistakes 指导教学检查'))
  // ★ 2026-12-05 二次裁定：Check 不再被引导补「防坑提醒」话术，改为清除指桑骂槐话术
  assert('[check-agent] 无防坑补句引导', !text.includes('防坑提醒') && !text.includes('很多小朋友在这里容易漏掉'))
  assert('[check-agent] 只走正确路径口径在位', text.includes('只走正确路径') && text.includes('归因式话术'))
  assert('[check-agent] 最高规则置顶', text.includes('## 0. 最高规则'))
  assert('[check-agent] 板书与口播同一套内容核对在位', text.includes('板书与口播同一套内容'))
  assert('[check-agent] 无 ① 式排序', !/[①②③④⑤⑥⑦⑧⑨⑩]/.test(text))
  assert('[check-agent] §6 同口径·短句 0 合法不误报', text.includes('短句（≤14 字）填 0 是合法口径，不要误报'))
  assert('[check-agent] 无「列式与结果绝不同板」错误规则', !text.includes('列式与结果绝不同板') && !text.includes('拆成两行（列式一行'))
  assert('[check-agent] 连写合法口径在位（不误报不拆行）', text.includes('不判挤行、不拆行、不误报'))
}

// 默认版风格段：两处 fenced JSON 样例块（可解析 + 17 行 + 首尾行 + startDelay 预算零超窗 + 解答区一步一式连写）
{
  const styleText = SECTIONS['default-fallback']?.style || ''
  assert('[default-fallback] 风格层标题在位', styleText.includes('# 标准风格层：温柔直播型小老师'))
  const blocks = [...styleText.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1])
  assert('[default-fallback] 样例块数=2（动作样例 + 完整样例）', blocks.length === 2, `实为 ${blocks.length}`)
  if (blocks.length === 2) {
    let actionOk = false
    let rows = null
    try { JSON.parse(blocks[0]); actionOk = true } catch { actionOk = false }
    try { rows = JSON.parse(blocks[1]).rows } catch { rows = null }
    assert('[default-fallback] 动作样例 JSON 合法', actionOk)
    assert('[default-fallback] 完整样例 JSON 合法', Array.isArray(rows))
    if (Array.isArray(rows)) {
      assert('[default-fallback] 完整样例 16 行（解答区一步一式连写后）', rows.length === 16, `实为 ${rows.length} 行`)
      assert('[default-fallback] 样例首行开场白', rows[0]?.speech === '同学你好！很高兴为你讲解这道题！')
      assert('[default-fallback] 样例末行祝福', rows[rows.length - 1]?.speech === '路虽远，行则将至，加油！')
      const over = []
      rows.forEach((r, i) => {
        const speech = String(r.speech || '')
        const content = String(r.board?.content || '')
        if (!content) return
        const delay = Number(r.board?.startDelay || 0)
        const budget = speech.length * 0.26
        const need = delay + content.length * 0.24 + 1
        if (need > budget + 1e-9) over.push(`第${i + 1}行 need=${need.toFixed(2)}s > budget=${budget.toFixed(2)}s`)
      })
      assert('[default-fallback] 样例 startDelay 预算零超窗（240ms/字书写+1s抬笔 vs 0.26s/字口播）', over.length === 0, over.join('；'))
      const analysis = rows.filter((r) => r.stage === '分析')
      assert('[default-fallback] 样例分析区 5 行全部带板', analysis.length === 5 && analysis.every((r) => String(r.board?.content || '').trim() !== ''), `分析区 ${analysis.length} 行`)
      const solution = rows.filter((r) => r.stage === '解答')
      assert('[default-fallback] 样例解答区 5 行全部带板（一步一式连写）', solution.length === 5 && solution.every((r) => String(r.board?.content || '').trim() !== ''), `解答区 ${solution.length} 行`)
      assert('[default-fallback] 样例解答区无单独「=结果」行（连写口径）', solution.every((r) => !/^=[\d（(]/.test(String(r.board?.content || '').trim())), '解答区仍有 = 开头的单独结果行')
    }
  }
}

// 李永乐版风格段：L0—L6 在位
{
  const styleText = SECTIONS['liyongle-elementary']?.style || ''
  assert('[liyongle-elementary] 风格层标题在位', styleText.includes('# 李永乐小学风格层'))
  for (const tag of ['## L0.', '## L1.', '## L2.', '## L3.', '## L4.', '## L5.', '## L6.']) {
    assert(`[liyongle-elementary] ${tag} 层在位`, styleText.includes(tag))
  }
}

// 附录 A1—A6 示例零违例抽检：不演错话术、无禁用符号、无第一人称试错提案、无第三人称归因指桑骂槐
{
  const appendix = SECTIONS['default-fallback']?.appendix || ''
  const banned = [/算错了/, /说错了/, /哦不对/, /重新算一遍/, /不对不对/, /讲歪了/, /差点[写算]错/, /咱们重来/, /老师(?:故意)?(?:先)?(?:算错|写错|说错)/]
  assert('[appendix] A1—A6 无演错话术', banned.every((re) => !re.test(appendix)))
  assert('[appendix] 无禁用装饰符号 ✓✗≠√σ', !/[✓✗≠√σ]/.test(appendix))
  // ★ 2026-12-05 用户二次裁定：指桑骂槐话术（第三人称归因「好多小朋友……那可不行」）与
  //   第一人称试错提案一并废除——附录示例只演示正确路径话术。
  assert('[appendix] 无第一人称试错提案',
    !/咱(?:们)?[^。？！\n]{0,16}[乘除加减算][^。？！\n]{0,8}行不行/.test(appendix)
      && !appendix.includes('提出错误做法再否定属错误预判防坑'))
  assert('[appendix] 无第三人称归因指桑骂槐话术',
    !appendix.includes('好多小朋友') && !appendix.includes('很多小朋友')
      && !appendix.includes('那可不行') && !appendix.includes('为啥不行'))
}

// ---------- 导出 ----------
const STAMP = new Date().toISOString().replace('T', ' ').slice(0, 19)
const HEADER = (id, title, text, extra) => `<!--
  ┌──────────────────────────────────────────────────────────────────────────┐
  │ Agent B / Check Agent 系统提示词 · 完整导出（自动生成，勿手改本文件）          │
  │ 导出时间：${STAMP}                                                   │
  │ 风格：${title}${' '.repeat(Math.max(0, 34 - title.length))}│
  │ 总长度：${text.length} 字符${' '.repeat(Math.max(0, 40 - String(text.length).length))}│
  ├──────────────────────────────────────────────────────────────────────────┤
  │ 单文件真源（2026-12-04 起不再拼接，打开源文件即完整提示词）：                  │
  │   默认风格全文 = src/agent-b-v2/prompt.js（本导出即其逐字节内容）             │
  │   李永乐风格全文 = src/agent-b-v2/skills/liyongle-elementary/index.js      │
  │   Check Agent = src/check-agent/prompt.js（本就是单文件）                   │
  │ 调用链：route.ts → server/agentBV2Handler.js → getSkillById(id)             │
  │   → buildSystemPrompt()（默认兜底 AGENT_B_V2_SYSTEM_PROMPT 直发）            │
  │ 防漂移：两份单文件的契约段/附录段逐字节对拍（本脚本断言），改一漏一=红灯        │
  │ 改动后复检：node scripts/export-agentb-prompts.mjs（断言全绿才交付）         │
  └──────────────────────────────────────────────────────────────────────────┘
${extra || ''}
-->

`

fs.mkdirSync(OUT, { recursive: true })
const files = {
  'AgentB系统提示词-系统标准default-fallback.md': HEADER('default-fallback', prompts['default-fallback'].title, prompts['default-fallback'].text,
    `  ※ default-fallback 为运行默认：skills/index.js 注册直出 src/agent-b-v2/prompt.js 单文件全文（无第二份拷贝、无拼接）`) + prompts['default-fallback'].text,
  'AgentB系统提示词-李永乐小学风格.md': HEADER('liyongle-elementary', prompts['liyongle-elementary'].title, prompts['liyongle-elementary'].text,
    `  ※ 李永乐风格层 L0—L6 在 skills/liyongle-elementary/index.js 单文件内（契约段/附录段与默认版逐字节同源）`) + prompts['liyongle-elementary'].text,
  'CheckAgent系统提示词.md': HEADER('check-agent', prompts['check-agent'].title, prompts['check-agent'].text,
    `  ※ Check 链路：大模型校对（本提示词）→ 本地 asrPolish.js 二次兜底（只转读音/归一板书/校时机，不润色文风）`) + prompts['check-agent'].text,
}
for (const [name, body] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, name), body, 'utf8')
}

// 导出后自验：读回逐字节比对（断言的对象 = 落盘的对象）
for (const [name, body] of Object.entries(files)) {
  const written = fs.readFileSync(path.join(OUT, name), 'utf8')
  assert(`[export] ${name} 落盘与拼装逐字节一致（含完整正文）`, written === body, `落盘 ${written.length} 字符 vs 拼装 ${body.length} 字符`)
}

// ---------- 报告 ----------
console.log('══════════════════════════════════════════════════════')
console.log(`  提示词语义哨兵：${pass.length} PASS / ${failures.length} FAIL`)
if (failures.length) {
  console.log('  ── 红灯清单 ──')
  failures.forEach((f) => console.log('  ✗ ' + f))
  console.log('══════════════════════════════════════════════════════')
  process.exit(1)
}
console.log(`  三份完整提示词已导出 → download/`)
for (const [name] of Object.entries(files)) console.log('    · ' + name)
for (const [id, { title, text }] of Object.entries(prompts)) {
  console.log(`    长度 [${id}] ${title}: ${text.length} 字符`)
}
console.log(`  附录 A1—A6 毛料：${(SECTIONS['default-fallback']?.appendix || '').trim().length} 字符（防缩水下限 1500）`)
console.log(`  契约段：${(SECTIONS['default-fallback']?.contract || '').length} 字符（两份单文件逐字节同源）`)
console.log('══════════════════════════════════════════════════════')
