/* @qh-core LANE=B-V2 POINT=SKILL-DEFAULT default-fallback：基座标准风格（运行时默认）
 * buildSystemPrompt 直接返回 AGENT_B_V2_SYSTEM_PROMPT（契约 + 标准风格 + 附录，prompt.js 唯一真源）——
 * 与 agentBV2Handler 无 skill 兜底 AGENT_B_SYSTEM_MESSAGE 同物，保证默认链路行为字节级等价。
 */
import { AGENT_B_V2_SYSTEM_PROMPT } from '../../prompt.js'

export function buildDefaultFallbackSkill() {
  return {
    id: 'default-fallback',
    name: '系统标准',
    description: '基座标准风格：契约 + 标准风格层 + 附录（prompt.js 同源直出，无第二份拷贝）',
    buildSystemPrompt() {
      return AGENT_B_V2_SYSTEM_PROMPT
    },
  }
}
