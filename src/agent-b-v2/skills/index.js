/* @qh-core LANE=B-V2 POINT=SKILLS-REGISTRY 讲课风格（技能）注册表
 * 服务端 agentBV2Handler.getSkillById(skillId) 取风格系统提示词；前端下拉经 listSkills() 渲染。
 * ★ 2026-12-04 单文件归一（用户拍板「一份固定 prompt.js，不要拼接」）：
 *   - 默认风格全文 = src/agent-b-v2/prompt.js（一份完整文件，原 prompt/ 三层拼装已并入并删除）；
 *   - 李永乐风格全文 = skills/liyongle-elementary/index.js（一份完整文件，原七模块已并入并删除）；
 *   - default-fallback/ 目录已删，注册表内联直出。
 *   两份完整文件里的契约段与附录段是同一段文本的两份拷贝——改契约/附录必须两处同步改，
 *   scripts/export-agentb-prompts.mjs 逐字节对拍防漂移（改一漏一 = 红灯），改后必跑。
 */
import { AGENT_B_V2_SYSTEM_PROMPT } from '../prompt.js'
import { buildLiyongleElementarySkill } from './liyongle-elementary/index.js'

export const DEFAULT_SKILL_ID = 'default-fallback'

const SKILLS = [
  {
    id: 'default-fallback',
    name: '系统标准',
    description: '基座标准风格：src/agent-b-v2/prompt.js 单文件直出（人设 + 契约 + 21 行样例 + 毛料附录）',
    buildSystemPrompt() {
      return AGENT_B_V2_SYSTEM_PROMPT
    },
  },
  buildLiyongleElementarySkill(),
]

export function listSkills() {
  return SKILLS.slice()
}

export function getSkillById(id) {
  if (!id) return null
  return SKILLS.find((s) => s.id === id) || null
}
