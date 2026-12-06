# 业务流图谱（指南针文档）

> 本文档是项目的**阵列图**：全链通路、数据流、API 映射、测试图谱一图在手。
> 维护铁律：**改路由/改存储/改业务流，必须同步改本文档**——不同步等于没改。
> 快速拉脉络：`rg "\[TAG:" src/ server/` 可一键抽出全部业务线埋点。
> 最近校验：2026-12-01（文档回写至实态；哨兵体系已于 2026-12-02 删除）。
> **2026-12-05 复验（R2 施工后）**：死端点已清除——`GET /api/screenshot`（只留 POST）、`POST /api/tts/batch`、`GET /api/handoff/list`、`GET /api/deliverable/list`、`POST /api/deliverable/update-sync`、`/update-layout`、文件路由 `/handoff/<name>`；`GET /api/tts` 根路径已修复 200，`GET /api/tts` 与 `/api/tts/info` 保留为部署自检项（见 `DEPLOY.md` §七）。全仓 route 文件 13 个（12 条 /api + `/deliverable` 1 条档服务路由）；改动明细见 `doc/变更树.md` R2。
> **2026-12-06 R5 复验**：上表 13 条路由、16 个 handler、四处超时、TTS 无超时、CORS 反射逐项与实码比对全部成立；「58 断言」过期口径改 122；页面/触发点视角见 `doc/页面与API分析.md`；哨兵注释清理与文档校准见 `doc/变更树.md` R5。
> **2026-12-06 R6/R7 复验**：handler 16→17（新增 runtimeStorage 存储真源，R6）；全部落盘路径改由 runtimeStorage 三形态判定（env→cwd→/tmp），写读同根不漂移；七步勘探总账见 `doc/勘探报告-2026-12-06.md`。

---

## 0. 架构总览

```mermaid
graph TB
    subgraph 前端["前端 · 浏览器（src/components/teaching/）"]
        UI1[Step1Entry 上传识别]
        UI2[AgentBDirect 五字段工作台]
        UI3[BoardPreviewApp 画布预览]
        CFG[Agent 配置抽屉<br/>localStorage 持久化]
    end

    subgraph 路由层["Next.js 16 App Router（src/app/）"]
        R1["/api/* 路由壳 12 条<br/>[TAG:ROUTE] 埋点"]
        BR["compat.ts 桥<br/>[TAG:BRIDGE]<br/>Web Request → Node req/res"]
        R2["静态服务 2 条<br/>/deliverable/* /board-preview"]
    end

    subgraph 业务层["server/*.js 业务 handler（16 个，standalone 全 trace）"]
        H1[recognitionHandler 识别]
        H2[agentBV2Handler 分镜生成]
        H3[checkAgentHandler 审校]
        H4[fishAudioHandler TTS]
        H5[deliverableStoreHandler 交付]
        H6[handoffStoreHandler 交接档]
        H7[knowledgeRefineHandler 知识修缮]
        H8[cleanupHandler 清理]
    end

    subgraph 真源["数据真源 = 文件系统（无数据库，Prisma 已拆除）"]
        D1["var/handoff/<br/>交接档 + current.json 指针"]
        D2["var/deliverable/<br/>交付 JSON/HTML + current 指针"]
        D3["public/board-result/<br/>分镜执行表"]
        D4["public/audio-cache/<br/>TTS 音频 md5 命名"]
        D5["public/pic/<br/>题目截图"]
        D6["doc/knowledge-a.compact.json<br/>领域知识库"]
    end

    EXT1["用户配置的 LLM endpoint<br/>(识别/生成/审校/修缮)"]
    EXT2["api.fish.audio<br/>TTS 合成（3 key 轮询）"]

    UI1 & UI2 & UI3 --> R1
    R1 --> BR --> H1 & H2 & H3 & H4 & H5 & H6 & H7 & H8
    R2 --> D1 & D2
    H1 --> D6
    H1 & H2 & H3 & H7 --> EXT1
    H4 --> EXT2
    H2 --> D3
    H3 --> D3
    H4 --> D4
    H5 --> D2
    H6 --> D1
    H8 -.清理.-> D1 & D2 & D3 & D4 & D5
    CFG -.供密钥.-> EXT1
```

## 1. 黄金路径时序（三步出片）

```mermaid
sequenceDiagram
    autonumber
    participant U as 用户(老师)
    participant FE as 工作台前端
    participant API as Next 路由层
    participant SRV as server/*.js
    participant FS as 文件系统真源
    participant LLM as 用户配置 LLM
    participant TTS as api.fish.audio

    rect rgb(235,245,255)
    Note over U,FS: 第 1 步 · 上传与识别
    U->>FE: 拍照/上传题目图
    FE->>API: POST /api/screenshot
    API->>SRV: screenshotStoreHandler
    SRV->>FS: 写 public/pic/shot-*.jpg
    FE->>API: POST /api/recognition/problem
    API->>SRV: recognitionHandler(110s超时)
    SRV->>FS: 读 doc/knowledge-a.compact.json
    SRV->>LLM: 多模态识别 + 知识检索
    SRV-->>FE: 题干文本 + 知识点 + 板书布局预览
    FE->>API: POST /api/handoff
    API->>FS: 写 var/handoff/handoff-*.json(交接档)
    end

    rect rgb(235,255,235)
    Note over U,FS: 第 2 步 · 生成执行表(五字段分镜)
    U->>FE: 点「生成」
    FE->>API: POST /api/agent-b-v2/generate
    API->>SRV: agentBV2Handler(OpenAI/Anthropic双协议)
    SRV->>LLM: system+user 单轮(失败重试≤2 同请求内)
    SRV->>FS: 写 public/board-result/board-result-*.json
    SRV-->>FE: rows[五字段: 环节/口播稿/板书/动作/时长]
    opt 审校(可选)
        FE->>API: POST /api/check-agent/check(25s超时)
        API->>SRV: checkAgentHandler(失败降级本地ASR)
        SRV-->>FE: 修正建议 changes[]
        FE->>API: POST /api/check-agent/apply
        API->>FS: 原地覆写 board-result 当前档
    end
    end

    rect rgb(255,245,235)
    Note over U,TTS: 第 3 步 · 配音与交付
    loop 每缺音频的行(并发3)
        FE->>API: POST /api/tts/synthesize
        API->>SRV: fishAudioHandler(key轮询)
        SRV->>TTS: POST /v1/tts(⚠无超时)
        SRV->>FS: 写 public/audio-cache/<md5>.mp3
    end
    U->>FE: 点「生成交付单页」
    FE->>API: POST /api/deliverable
    API->>FS: 写 var/deliverable/deliverable-*.{json,html}
    FE->>API: GET /api/deliverable/export
    API->>FS: 打包 ZIP(音频/题图/清单 md5)
    U->>FE: 打开交付页 → 播放/批注/录制 → WebM 讲题视频
    end
```

## 2. 数据流图（字段 → 目录归属）

```mermaid
flowchart LR
    subgraph 请求字段
        F1["imageDataUrl / problemText"]
        F2["handoff{题目,知识点,画布}"]
        F3["rows[五字段]"]
        F4["text(口播稿)"]
        F5["imageBase64(截图)"]
    end
    subgraph 落盘产物
        P1["public/pic/shot-*.jpg"]
        P2["var/handoff/*.json<br/>current.json 指针"]
        P3["public/board-result/*.json<br/>current.json 指针"]
        P4["public/audio-cache/<md5>.mp3<br/>public/audio/row-*.mp3"]
        P5["var/deliverable/*.{json,html}"]
    end
    F5 --> P1
    F1 -.识别时引用.-> P1
    F2 --> P2
    F2 -->|生成消费| P3
    F3 --> P3
    F4 --> P4
    P3 -->|交付时序列化| P5
    P4 -.相对路径引用.- P5
    P1 -.相对路径引用.- P5
```

**指针约定**：`current.json` 存指针；handoff / board-result 为 `{projectCode, filename, createdAt}` 三字段且指针失效时 GET 幂等回写自愈；**deliverable 是例外**——指针含 `htmlFilename` 与内嵌 `deliverable` 全量数据共 5 字段，且指针失效时只扫描最新实体兑底读取、**不回写指针**（差异登记问题清单 2-14）。各读取端解析指针后回读实体档。

## 3. API 通路映射表（12+1 条，2026-12-05 复验）

| 路由 | 方法/action | handler | 读写 | 外呼 | 状态 |
|---|---|---|---|---|---|
| `/api/health` | GET | 内联 | 无 | 无 | ✓ |
| `/api/recognition/problem` | POST | recognitionHandler | 读 doc/ 知识库 | 用户 LLM(110s) | ✓ |
| `/api/screenshot` | POST | screenshotStoreHandler | 写 public/pic | 无 | ✓（仅 POST） |
| `/api/agent-b-v2/generate` | POST | agentBV2Handler | 写 board-result | 用户 LLM(90s/300s) | ✓ |
| `/api/check-agent/check` | POST | checkAgentHandler | 读 board-result+handoff | 用户 LLM(25s) | ✓ |
| `/api/check-agent/apply` | POST | checkAgentHandler | 覆写 board-result | 无 | ✓ |
| `/api/tts/[[...action]]` | GET / 或 /info（部署自检）; POST synthesize/save-local | fishAudioHandler | 写 audio-cache | api.fish.audio ⚠无超时 | ✓ |
| `/api/knowledge/[action]` | POST refine/apply | knowledgeRefineHandler | 读写 var/handoff | 用户 LLM(60s) | ✓ |
| `/api/handoff/[[...action]]` | GET; POST | handoffStoreHandler | 读写 var/handoff | 无 | ✓ |
| `/api/deliverable/[[...action]]` | GET 当前/export(ZIP); POST 保存/update-font | deliverableStoreHandler | 读写 var/deliverable | 无 | ✓ |
| `/api/asset/[...path]` | GET/HEAD | 内联 | 读 public/ 4 目录 | 无 | ✓ 双层防穿越 |
| `/api/cleanup` | POST | cleanupHandler | 删 6 目录过期物 | 无 | ⚠破坏性 |
| `/deliverable/:name` | GET | 内联+store | 读 var/deliverable+fonts | 无 | ✓ 路径穿越已修 |

> 已知风险（原 `KNOWN_ISSUES.md` 已不在仓，明细以 `doc/问题清单.md` 为准）：TTS 外呼无超时、部分前端 fetch 无超时/静默吞错、内置明文 key（by design 的演示兜底，不可删）。

## 4. 验证口径（哨兵体系 18 项已于 2026-12-02 删除，无自动回归）

当前回归口径 = `bunx tsc --noEmit` 0 错 + `bun run build` 通过 + 起服实测关键路由 200 + 提示词侧 `node scripts/export-agentb-prompts.mjs` 122 断言全绿（`accept-agent-b.mjs` 已于 2026-12-02 同批删除，生成实测改走起服后页面/API 手跑）。存活辅助脚本另有：check-*.py ×5 自检、test_circle_animation.mjs（播放页动画冒烟）、test_agentb_dual_image.mjs（依赖运行期题图）、test-strip-mistake.mjs、verify-agentb-live.mjs、test_prompt_consistency_e2e.py。
改板书归一化（`superFilter.js`）或其镜像（`public/row-player.html`）时，必须用同一组合法小学数学板书行双端实跑对拍——两处是人工同步的镜像，无自动守卫。
原哨兵盯过的业务契约（供手测对照）：数学板书/口播一致性（3/4×20→4分之3乘以20）、板书动作白名单（仅 underline/circle）、题目字体 30px、行间 1s 停顿、字体服务穿越拒绝、handoff 路由穿越拒绝。

```mermaid
graph LR
    subgraph 业务线覆盖
        A[识别]:::gap
        B[分镜生成]:::part
        C[审校 Check]:::ok
        D[TTS 合成]:::gap
        E[交付导出]:::ok
        F[播放]:::ok
        G[录制]:::gap
        H[清理]:::ok
    end
    classDef gap fill:#fdd,stroke:#c00
    classDef part fill:#ffd,stroke:#b80
    classDef ok fill:#dfd,stroke:#0a0
```

**红区缺口（下轮测试补位方向）**：识别 prompt 构建（纯函数可测）、TTS 服务端契约（假上游桩）、录制链路（浏览器侧，需 e2e）。

## 5. 运行形态速查

| 形态 | 启动 | cwd | 写盘指向 |
|---|---|---|---|
| 本机 / 沙箱 dev（唯一口径） | `npm run dev`（`next dev --webpack`，R4 起显式回退 Turbopack） | 项目根 | 同目录直写（project 模式，路径与历史口径零迁移） |
| 本机生产 | `npm run build`（standalone；`start`=`node .next/standalone/server.js`——`next start` 与 output:standalone 冲突已实测废弃，条目 65） | 项目根 | 同目录直写（project 模式） |
| 发布部署 | `node server.js`（release 包内 standalone） | 包内 standalone | 包内目录（首次为快照副本，project 模式） |
| 无服务器（Vercel/Bolt 等） | 平台托管函数 | **只读**（如 /var/task） | **/tmp/qinghuabu-runtime**（tmp 模式；跨实例不共享、冷启动失忆，见 DEPLOY §六） |

> 目录推导唯一真源 = `server/runtimeStorage.js`：① env `RUNTIME_DATA_ROOT` 显式覆盖 → ② cwd 真实写探测（可写且含 package.json）→ ③ /tmp 兜底。读方（asset 路由/AgentB 附图/cleanup/releasePackage）与写方同源取目录，任何形态不漂移。repo 只读资产（fonts/row-player/知识库/package.json）走 `repoAssetPath()`（cwd 相对）+ `outputFileTracingIncludes` 入函数包。
> 2026-10-30 收口：`scripts/prod-serve.sh` / `daemonize_prod.py` 已删除，禁止任何 bash 包装启动或第二套 Next 进程。
