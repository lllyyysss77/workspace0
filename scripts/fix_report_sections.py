#!/usr/bin/env python3
"""Replace the SOP diagram blocks and the API table in the page-analysis doc."""
from __future__ import annotations

import re
from pathlib import Path

DOC = Path("/home/z/my-project/work/proj/workspace-1fdcd4d5-9086-4089-8842-fc3bdb9a4ea2/doc/页面分析-20261204.md")

STEP1 = '''```mermaid
sequenceDiagram
    participant U as 用户
    participant S as Step1Entry
    participant R as /api/recognition/problem
    participant K as 本地知识库
    participant P as /api/screenshot
    participant H as /api/handoff
    participant A as AgentBDirect

    U->>S: 输入题文 / 上传题图
    S->>S: 压缩图片 / 判断横竖
    U->>S: 点识别
    S->>R: POST {problemText, imageDataUrl, model, endpoint, apiKey}
    alt 成功
        R-->>S: result{题文, 题型, 侧重, 知识}
        S->>S: 题文回填 / 画布落位 / 知识映射
    else 失败且有文本
        S->>K: 本地 suggestFromText + 知识匹配
        K-->>S: 题型 / 知识
    else 失败且仅图
        S-->>U: error toast，停留
    end
    U->>S: 拖拽调整 / 规划四标签
    S->>P: POST {imageBase64}
    P-->>S: {ok, urlPath}
    U->>S: 点「确定进入生成表」
    S->>H: POST {handoff}
    H-->>S: {ok, projectCode, filename}
    S->>H: GET /api/handoff（唯一真相）
    H-->>S: {ok, handoff}
    S-->>A: setPage('agent-b') + initialHandoff
```'''

AGENTB = '''```mermaid
sequenceDiagram
    participant U as 用户
    participant B as AgentBDirect
    participant G as /api/agent-b-v2/generate
    participant T as /api/tts/synthesize
    participant C as /api/check-agent
    participant K as /api/knowledge
    participant D as /api/deliverable
    participant P as /deliverable/name

    U->>B: 点开始生成
    B->>G: POST {handoff, canvasParams, skillId}
    G-->>B: rows
    B->>B: setRows + bCacheSet
    U->>B: 编辑 / 排序 / 动作
    U->>B: 点「一键语音」
    loop 并发 3，逐行补位
        B->>T: POST {text, referenceId}
        T-->>B: {audioUrl, cached}
        B->>B: setRowAudioUrl + 实测时长
    end
    U->>B: 点 Check Agent
    B->>C: POST {currentRows}
    C-->>B: rows + changes（失败则本地 ASR）
    B-->>U: CheckResultModal
    U->>B: 应用 / 保留
    B->>C: POST /apply（非 ASR）
    opt 优化题目分析
        B->>K: POST /refine
        K-->>B: 知识提案
        B->>K: POST /apply
    end
    U->>B: 点「生成交付单页」
    B->>D: POST {deliverable}
    D-->>B: {ok, url, projectCode}
    B-->>U: DeliverableModal
    U->>P: window.open(url)
```'''

API_TABLE = '''### 5.2 API 总表

| Method | Path | 定义（route → handler） | 调用页面 / 触发 | 请求 → 响应 | 超时 | 落盘 / 外呼 |
|---|---|---|---|---|---|---|
| POST | `/api/recognition/problem` | `api/recognition/problem/route.ts` → `recognitionHandler.js:60` | Step1 · 识别按钮/上传自动 | `problemText,imageDataUrl,model,endpoint,apiKey` → `result{...},cached` | 110s | 无（LRU）/ 用户 LLM |
| POST | `/api/agent-b-v2/generate` | `api/agent-b-v2/generate/route.ts` → `agentBV2Handler.js:145` | AgentB · 开始生成/重新生成 | `handoff,canvasParams,skillId,endpoint,model,apiKey` → `rows,model,projectCode,degraded?` | 300s×≤4key×≤3轮 | `public/board-result` / 用户 LLM |
| POST | `/api/check-agent/check` | `api/check-agent/check/route.ts` → `checkAgentHandler.js:210` | AgentB · Check Agent | `currentRows,endpoint,model,apiKey` → `rows,changes,usage,checkStatus?` | 25s×≤4key | 无 / 用户 LLM |
| POST | `/api/check-agent/apply` | `api/check-agent/apply/route.ts` → `checkAgentHandler.js:393` | AgentB · 应用 Check | `rows` → `ok,filename,rows` | — | 覆写 board-result / 无 |
| POST | `/api/tts/synthesize` | `api/tts/[[...action]]/route.ts` → `fishAudioHandler.js:118` | AgentB · 小喇叭/重新生成/一键语音 | `text,referenceId,model,forceRefresh` → `audioUrl,cached,hash,usedKey?` | 客户端 120s；服务端无 | `public/audio-cache` / Fish |
| POST | `/api/tts/save-local` | 同上 → `fishAudioHandler.js:224` | AgentB · 保存音频到本地 | `text,referenceId,model,stepIndex,audioUrl` → `filename,urlPath,audioUrl,companionPicUrl` | 120s | `public/audio`+`pic` / Fish |
| POST | `/api/tts/batch` | 同上 → `fishAudioHandler.js:301` | 无消费者 | `items[],referenceId,model,concurrency` → `items[]` | — | `audio-cache` / Fish |
| GET | `/api/tts` | 同上 → handler 只匹配 `''`/`'/info'` | 无消费者 | — → 实际 404 | — | — |
| GET | `/api/tts/info` | 同上 → `:328` | 无 src 消费者 | — → `provider,model,referenceId,keyCount,keys` | — | — |
| POST | `/api/screenshot` | `api/screenshot/route.ts` → `screenshotStoreHandler.js:33` | Step1 · 规划后/截图/确认补截 | `imageBase64` → `filename,urlPath,size` | — | `public/pic` / 无 |
| GET | `/api/screenshot` | 同上 | 死分支 | — → 404 | — | — |
| POST | `/api/handoff` | `api/handoff/[[...action]]/route.ts` → `handoffStoreHandler.js:145` | Step1 · 确定进入生成表 | `handoff` → `projectCode,filename` | — | `var/handoff` / 无 |
| GET | `/api/handoff` | 同上 | page.tsx / AgentB · 切页/挂载兜底 | — → `projectCode,filename,createdAt,handoff` | — | `var/handoff` / 无 |
| GET | `/api/handoff/list` | 同上 | 无消费者 | — → `files[],current` | — | `var/handoff` / 无 |
| POST | `/api/knowledge/refine` | `api/knowledge/[action]/route.ts` → `knowledgeRefineHandler.js:48` | AgentB · 优化题目分析 | `endpoint,apiKey,model` → `handoff,refineOk,warning?` | 60s | 无 / 用户 LLM |
| POST | `/api/knowledge/apply` | 同上 → `:61` | AgentB · 应用修缮 | `handoff` → `filename,handoff` | — | 覆写 `var/handoff` / 无 |
| POST | `/api/deliverable` | `api/deliverable/[[...action]]/route.ts` → `deliverableStoreHandler.js:623` | AgentB · 生成交付单页/立即打开/演播录制 | `deliverable` 或裸 → `projectCode,filename,htmlFilename,url,deliverable` | — | `var/deliverable` / 无 |
| GET | `/api/deliverable` | 同上 → `:404` | BoardPreview · 挂载/刷新 | `?id=` 或 `?file=` → `projectCode,filename,createdAt,deliverable` | — | `var/deliverable` / 无 |
| GET | `/api/deliverable/list` | 同上 → `:435` | 无消费者 | — → `files[],current` | — | `var/deliverable` / 无 |
| GET | `/api/deliverable/export` | 同上 → `releasePackage.js:103` | AgentB · 下载 ZIP | `?projectCode=` 或 `?id=` → ZIP 流 | — | 读 4 目录 / 无 |
| POST | `/api/deliverable/update-sync` | 同上 → `:491` | 无消费者 | `projectCode,rows` → 同保存 | — | 覆写 / 无 |
| POST | `/api/deliverable/update-layout` | 同上 → `:529` | 无消费者 | `projectCode,topicLayout,boardPlan,rows` → 同保存 | — | 覆写 / 无 |
| POST | `/api/deliverable/update-font` | 同上 → `:583` | BoardPreview · 字体下拉 | `projectCode,canvasParams,uiSettings` → 同保存 | — | 覆写 / 无 |
| POST | `/api/cleanup` | `api/cleanup/route.ts` → `cleanupHandler.js:104` | AgentB · 清理垃圾 | — → `count,bytes,files[]` | — | 删 6 目录 / 无 |
| GET/HEAD | `/api/asset/<root>/...` | `api/asset/[...path]/route.ts` | 播放器/浏览器 · 音频/图片加载 | Range 可选 → 200/206 二进制 | — | 读 `public/` / 无 |
| GET | `/deliverable/<name>` | `app/deliverable/[[...name]]/route.ts` | AgentB · `window.open` | — → html/json/md | — | `var/deliverable`+`fonts` / 无 |
| GET | `/handoff/<name>` | `app/handoff/[name]/route.ts` | 无 src 消费者 | — → JSON | — | `var/handoff` / 无 |
| GET | `/api/health` | `api/health/route.ts` | 部署验收 | — → `ok,status,service,timestamp` | — | 无 / 无 |

'''


def replace_section(text: str, heading: str, next_heading: str, replacement: str) -> str:
    pattern = re.compile(
        rf"### {re.escape(heading)}\n\n```mermaid\n.*?\n```\n",
        re.S,
    )
    new_text, count = pattern.subn(replacement + "\n", text, count=1)
    if count != 1:
        raise SystemExit(f"failed to replace {heading}: {count}")
    return new_text


def replace_api_table(text: str) -> str:
    pattern = re.compile(
        r"### 5\.2 API 总表\n\n.*?(?=### 5\.3 关键契约细节)",
        re.S,
    )
    new_text, count = pattern.subn(API_TABLE, text, count=1)
    if count != 1:
        raise SystemExit(f"failed to replace API table: {count}")
    return new_text


def main() -> None:
    text = DOC.read_text(encoding="utf-8")
    text = replace_section(text, "6.2 Step1 页面 SOP", "6.3 AgentB 页面 SOP", STEP1)
    text = replace_section(text, "6.3 AgentB 页面 SOP", "6.4 交付链 SOP", AGENTB)
    text = replace_api_table(text)
    DOC.write_text(text, encoding="utf-8")
    print("OK", DOC)


if __name__ == "__main__":
    main()
