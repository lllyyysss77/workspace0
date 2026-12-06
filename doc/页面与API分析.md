# 页面与 API 交互分析（页面视角 · 施工初始化交付物）

> 基准：`qinghuabu-teaching-workbench 1.0.0` · commit `34e5a5c` 后工作树（R7 勘探复验）· 2026-12-06
> 事实口径：以实际代码为唯一事实。行号为 **R5 施工后**口径，会随施工漂移，**以符号名为准**。
> R6/R7 影响核对：R6 只动 server 侧存储推导（runtimeStorage 唯一真源，前端零改动），本文档全部行号与触发口径 R7 复验仍成立；存储落盘位置按运行形态分流（见 `doc/BUSINESS_FLOW.md` §5）。
> 文档分工：本文档管「页面/组件/触发」视角；`doc/BUSINESS_FLOW.md` 管服务/API 视角；`doc/sop/*.mmd` 管流程图；`doc/问题清单.md` 管问题；`doc/勘探报告-2026-12-06.md` 管七步勘探总账。

---

## 0. 页面总览（4 个"页面"，1 个双态壳）

| 页面 | 入口文件 | 体量 | 形态 |
|---|---|---|---|
| `/` 主工作台 | `src/app/page.tsx`（61 行） | 壳 + Step1Entry 1582 行 + AgentBDirect 2944 行 | **单页双态壳**：`step1 ↔ agent-b` 两态切换，无路由跳转 |
| `/board-preview` 画布预览 | `src/app/board-preview/page.tsx`（13 行） | BoardPreviewApp 1433 行 | 三模式：`deliverable`（交付参数单页）/ `fullscreen` / `canvas` |
| `/deliverable/<name>` 交付播放页 | `src/app/deliverable/[[...name]]/route.ts`（159 行） | 文件路由 | 按扩展名分流静态档；HTML 实体 = 注入数据后的 row-player |
| row-player 交付单页运行形态 | `public/row-player.html`（2993 行） | 纯原生 JS 单文件 | 离线播放器：1 播放 → 2 批注 → 3 录制 → WebM |

全站无路由导航（`page.tsx:4-9` 注释：1:1 复刻原 DirectFlow.vue 二态切换）；`/board-preview` 与 `/deliverable/*` 从主工作台 `window.open` / 按钮跳入。

## 1. 页面与 API 交互全景图

```mermaid
flowchart TB
    subgraph PAGE1["/ 主工作台 · 二态壳"]
        SHELL["page.tsx 二态壳"]
        S1["Step1Entry 贴题识别"]
        AB["AgentBDirect 五字段"]
        SHELL --> S1
        SHELL --> AB
    end
    subgraph PAGE2["/board-preview"]
        BPA["BoardPreviewApp 参数单页"]
        RBP["RealBoardPreview 画布"]
        BPA --> RBP
    end
    subgraph PAGE3["/deliverable/:name"]
        DR["route.ts 档服务"]
    end
    subgraph PLAYER["row-player.html"]
        RP["播放/批注/录制"]
    end
    subgraph API["/api 12 条 + compat 桥"]
        A1["recognition/problem"]
        A2["screenshot"]
        A3["handoff"]
        A4["agent-b-v2/generate"]
        A5["tts synthesize 等"]
        A6["check-agent 两步"]
        A7["knowledge 两步"]
        A8["deliverable 三action"]
        A9["cleanup"]
    end
    S1 -->|点识别或传图| A1
    S1 -->|落位自动截图| A2
    S1 -->|确定进入生成表| A3
    SHELL -->|enterAgentB 回读| A3
    AB -->|点生成| A4
    AB -->|一键语音 并发3| A5
    AB -->|Check 到应用| A6
    AB -->|优化题目分析| A7
    AB -->|交付单页与ZIP| A8
    AB -->|清理垃圾| A9
    BPA -->|mount或刷新| A8
    BPA -->|切板书字体| A8
    A8 -->|写 html 实体| DR
    DR -->|返回注入页| RP
    AB -.->|window.open 预览| BPA
```

> 触发语义（何时、由谁、什么条件下打哪个接口）的逐行明细见 §2-§5 各页表格；服务端行为见 `doc/BUSINESS_FLOW.md` §3 API 映射表。

## 2. `/` 主工作台（二态壳 + 两大组件）

### 2.1 长什么样
- **step1 态**：`QhPageHeader`（页头品牌「✏️ 教学板书」+ 步骤徽标 + 右侧「全屏画布预览」「本页 Agent 配置」入口）+ 左侧「创建一道题」卡片（题干大输入框 / 题型·侧重·年级三选项 / 上传题目图片 / 绿色「识别并贴上画布」/「确定进入生成表」）+ 中部小黑板缩略图（题目块 + 网格 + 四角标签）+ 底部知识便签墙。
- **agent-b 态**：`QhPageHeader`（返回第 1 步）+ Agent B 工具卡 + 交接资产链接 + 五字段执行表（六列：排序/环节/口播稿/板书/动作/操作）+ `VisualTimeline` 时序轴 + 一键语音/Check/交付菜单。

### 2.2 引用组件
`RootLayout`（`layout.tsx`：TeachingProviders + Toaster + fetch 守卫脚本 + 字体加载脚本 + snapdom）→ `page.tsx` → `Step1Entry` | `AgentBDirect`。Step1Entry 内嵌 `RealBoardPreview`（真画布）+ `ApiConfigModal`；AgentBDirect 内嵌 `VisualTimeline`、`ProcessLoadingModal`×2、`agentb/` 全部 8 个子模块（见 §6）。

### 2.3 怎么写的
- **二态壳**（page.tsx）：仅 2 个 state（`page`、`handoff`）；`enterAgentB`（page.tsx:27-46）**忽略 Step1 传来的 payload**，只信文件——先 `GET /api/handoff`，`ok && handoff` 才切态（「文件是唯一真相来源」page.tsx:9）。
- **useSyncedRef 镜像模式**（Step1Entry/AgentBDirect/BoardPreviewApp 三处同款）：state 管渲染 + ref 镜像同步写，异步流程内读 ref 不读闭包 state，等价 Vue ref.value。
- **localStorage 键**：`agent-b-voice-reference-id`（音色）、`agent-b-voice-model`（模型）、Agent 三路 API 配置（`userApiConfig`/`agentBApiConfig`/`checkAgentApiConfig` 各自单例，useSyncExternalStore 订阅）、`qinghuabu.customTopicLayout`（Step1 自定义落位）、Agent B `bCache`（生成结果缓存，Shift 绕过）。
- **CSS**：组件文件内 import 自研 CSS（Step1Entry.css 939 行 / AgentBDirect.css 1966 行）+ tailwind 原子类 + antd 6 组件（Table/Button/Card/Descriptions/Popover 等）+ `components/ui/` shadcn 系弹窗与 `antd-compat`（.ant-* 类名壳层）。

### 2.4 API 调用点（何时触发）

| 端点 | 方法/body | 调用位置 | 触发时机 | 失败处理 |
|---|---|---|---|---|
| `/api/recognition/problem` | POST `{problemText, imageDataUrl, model, endpoint, apiKey}`（前端 AbortController 130s） | `recognitionClient.js:40` ← `Step1Entry.recognizeProblem`（点「识别并贴上画布」/ 上传图 autoRecognize） | 用户点识别按钮或上传图片 | 有题文 → 本地兜底引擎（题型猜测+本地知识匹配）置 done；仅图 → error 态停留 |
| `/api/screenshot` | POST `{imageBase64[, kind:'source']}` | `Step1Entry.tsx:713`（规划四标签自动截图、手动「截取快照」）、`:737`（原图落盘）、`:763`（确认时无截图补拍） | 落位规划完成 / 手动 / 确认前兜底 | toast 报错，不阻断确认 |
| `/api/handoff` | POST `{handoff}`（写档） | `Step1Entry.tsx:803` `confirmStep1` | 用户点「确定进入生成表」，`confirming` loading | toast + 停留 |
| `/api/handoff` | GET（读档） | `page.tsx:31` `enterAgentB`；`AgentBDirect.tsx:195`（mount 兜底，缺 canvasParams/zoneAnchors/screenshotUrl 时补读） | POST 成功回调；AgentB 挂载 | message.error 人话（page.tsx:32-44） |
| `/api/agent-b-v2/generate` | POST `{temperature, endpoint, model, apiKey, handoff, canvasParams, skillId}`（前端 650s） | `agent-b-v2/service.js:28` ← `AgentBDirect.tsx:1626` `generateAgentBV2Rows` | 空态「开始生成」/「更多操作→重新生成」（Shift=绕过 bCache） | `state:'error'` 红条 + console.warn；bCache 命中直接 ready |
| `/api/tts/synthesize` | POST `{text, referenceId, model[, forceRefresh]}`（120s） | `AgentBDirect.tsx:1231`（行内试听）、`:1270`（重新生成 +forceRefresh）、`:1373`（一键语音 worker×3，`CONCURRENCY=3` :1359） | 用户点行内试听/重新生成/一键语音 | 单行失败记清单不中断，行内 ↻ 重试 + 汇总提示 |
| `/api/tts/save-local` | POST `{text, referenceId, model, stepIndex, audioUrl, projectCode}` | `AgentBDirect.tsx:1309` | 语音菜单「保存音频到本地」 | toast |
| `/api/check-agent/check` | POST `{endpoint, model, apiKey, currentRows}`（前端 120s） | `check-agent/service.js:74` ← `AgentBDirect.tsx:1652` `checkRows` | 用户点「Check Agent 内容检查」 | LLM 失败 → 本地 ASR 兜底 200 + note；checkState:'error' |
| `/api/check-agent/apply` | POST `{rows}` | `check-agent/service.js:109` ← `AgentBDirect.tsx:1684` `applyCheckChanges` | CheckResultModal 点「应用 N 处修改」（非 ASR 路径） | 失败回退原表 + toast |
| `/api/knowledge/refine` | POST `{endpoint, model, apiKey}`（100s） | `AgentBDirect.tsx:2140` | 用户点「优化题目分析」 | 200 + refineOk:false + warning，保留原档 |
| `/api/knowledge/apply` | POST `{handoff}`（30s） | `AgentBDirect.tsx:2172` | RefineCompareModal 点「应用修缮」 | toast，保留原档 |
| `/api/deliverable` | POST `{deliverable}`（两处）/ 裸 payload（一处） | `AgentBDirect.tsx` `generateDeliverablePage`（:1961，菜单「生成交付单页/更新」）、`openDeliverablePage`（:2042，弹窗「立即打开」重新落盘再开）、`openHanddrawPlayer`（≈:2079，「演播录制」裸 body 形） | 用户点交付与导出菜单 / 弹窗按钮 | safeJsonFetch 转人话；openDeliverablePage 失败回退上次归档 URL |
| `/api/deliverable/export` | GET `?projectCode=`（`<a>` 导航下载 ZIP） | `AgentBDirect.tsx:2023` `downloadReleasePackage` | 交付弹窗「下载标准交付包 (ZIP)」 | a.click 后乐观 success 提示（见问题清单 2-17） |
| `/api/cleanup` | POST（无 retries） | `AgentBDirect.tsx:280` | 页头「清理垃圾」Popconfirm 确认 | toast |
| `HEAD /pic/*`（站内资产，非 /api） | — | `agentb/HandoffAssetLink.tsx:29`（mount 探测） | 交接台「画布截图/原题图」链接挂载 | 显示 ✗ 域名不可达 |

无网络调用的组件：BoardContentLayer、VisualTimeline、ProcessLoadingModal、GlobalPulseLoading、QhPageHeader、TeachingProviders、agentb/ 弹窗组（ToolsCard/CheckResult/RefineCompare/KnowledgeDetail/DeliverableModal）；Step1 的「抽取知识小便签」与 AgentB 的「数学口播优化」均为纯前端本地逻辑。

## 3. `/board-preview`（BoardPreviewApp 三模式）

### 3.1 长什么样（deliverable 模式为默认）
- 顶部导航条：品牌 + 项目编号 Badge +「已固化存档」绿标；网格线/四标签/分区辅助线 3 个 toggle-chip；板书字体下拉（附「解方程推荐：平方韶华体」提示）；布局编辑 + 保存布局修订按钮；录屏交付按钮；分享链接 / 复制流水线 JSON / 纯画布全屏。
- 主展示区：`RealBoardPreview` 画布（题目层 + 四区 + 板书）。
- 参数看板：4 个 metric 卡（总时长/步数/字数/…）+ 自研 tabs（rows 五字段时序执行表 原生 table / coords 四区坐标对照 + 题目 KaTeX / json 下游流水线 JSON 实时序列化）。
- fullscreen 模式：全屏画布 + 浮动工具栏（2.5s 自动隐藏）+ ESC 提示。
- 弹窗：录屏前置就绪检查（题目识别/TTS 音轨两模块卡）；录屏中浮动条（结束并下载/取消）。

### 3.2 引用组件与写法
`BoardPreviewApp` → `RealBoardPreview` → `BoardContentLayer`（四层画布：L1 底图/L2 题目与分区/L3 板书与动作/L4 越界 HUD）。UI 以 shadcn 系（Button/Dialog/Badge/Select/Alert）+ antd icons 为主，antd 组件本体基本不用（与 Step1/AgentB 相反）。`useSyncedRef` 镜像 + `viewMode` 三态（URL `mode=canvas|embed|bg`→canvas、`fullscreen`、缺省 deliverable）。localStorage：`qinghuabu.live-board-preview`（跨窗同步，监听 `storage` 事件）+ `qinghuabu.layout-revision`（布局修订）。录屏：`getDisplayMedia`（失败退无音轨重试）→ MediaRecorder vp9→vp8→webm → Blob 下载。

### 3.3 API 调用点
| 端点 | 触发 | 位置 |
|---|---|---|
| `GET /api/deliverable`（`?id=` 变体） | mount（:469）/ 录前检查「刷新就绪状态」（:738 → `fetchDeliverableData` :351） | 失败：console.warn + localStorage 回退 + URL 参数回退 |
| `POST /api/deliverable/update-font` body `{projectCode, canvasParams, uiSettings}` | 板书字体下拉切换（:407 `applyBoardFontChoice`，裸 fetch） | 失败 warning「字体已切换（仅本页预览）」 |

本地导出无网络：downloadPipelineJson / copyPipelineJson / copyPageUrl / exportSpeechMarkdown / exportElementsMarkdown（Blob）。

## 4. `/deliverable/<name>`（档服务路由）与 row-player 运行形态

### 4.1 路由行为（route.ts）
- 缺省名 = `current.html`；`*.json` 命中 → attachment 下载（未命中 404 绝不回退）；`*.html` 命中返回；`row-player.html` 未命中回退 `public/row-player.html`；`*.md` → text/markdown；`fonts/*` 回退 `public/fonts/*`。
- 双层防穿越：逐段 `isSafeSegment` 拒 `..`/斜杠/控制字符 + resolve 后前缀校验（Windows 反斜杠折算）。

### 4.2 HTML 实体怎么来
`server/renderDeliverableHtml.js`：读 row-player.html 模板 → `ensureDoctype` → `normalizeDeliverableAssetPaths`（/audio-cache/ → ../audio-cache/）→ **`</head>` 前注入 `window.__INITIAL_DELIVERABLE__ = <json>`**（`<` 转义）→ `<title>` 换题名。

### 4.3 row-player.html（2993 行，零依赖原生 JS）
- **三大功能区**（按钮 1→2→3 主流程）：① 播放（`#btnPlay` 字体门 + 进度条 + 字体下拉 3 选 1）② 批注（黑笔/红笔/橡皮，`#ink` 画布二次贝塞尔平滑，橡皮 destination-out 只擦批注墨）③ 录制（AudioContext 混音 + 合成层 canvas 60fps + MediaRecorder webm → 下载 + 转 MP4 指引）。配置类：布局微调 Tuner（四区框拖/resize + row-sticker 板书拖位 + localStorage）、清空。
- **数据装载 6 通道**：`window.__INITIAL_DELIVERABLE__`（交付实体页直开，:2493）｜`?deliverable=` URL（`loadFromUrlOrDefault` :2293，失败降 localStorage `agent-b-deliverable` → 空态）｜localStorage｜`AgentCanvas.load(json)` 控制桥（挂 window.parent）｜`#t=<ms>` 深链｜load 内 `audioEl.pause()` 换档停旧音。
- **核心流程**：`normData`（槽位归一 + 题图候选链 sourceImageUrl 优先）→ `compile`（音频时长唯一主时钟；startDelay 钳制不越行；书写时长 = 字数×`BASE_CHAR_MS=240`（:1746，真源 timing.js 镜像）超窗压缩；动作按口播文本位置比例定时；行间 GAP 1000ms）→ `load` → `warmBoardFonts`（真实语料预热，`document.fonts.load` 不带 text 不加载）→ `render` 循环。
- **关键常量**：`BASE_CHAR_MS=240`、`HAND_LIFT_MS=1000`（:1746 镜像）；TUNING 布局参数组；四区 SAFE 安全区；STAGE_COLOR 分析红其余黑。

## 5. 页面 × API 调用矩阵

| 端点 | `/`page.tsx | Step1Entry | AgentBDirect | BoardPreviewApp | row-player |
|---|---|---|---|---|---|
| `/api/handoff` GET | enterAgentB :31 | — | mount 兜底 :195 | — | — |
| `/api/handoff` POST | — | 确认按钮 :803 | — | — | — |
| `/api/recognition/problem` | — | 点识别/传图 | — | — | — |
| `/api/screenshot` | — | 落位规划/手动/兜底 :713,:737,:757 | — | — | — |
| `/api/agent-b-v2/generate` | — | — | 点生成 :1626 | — | — |
| `/api/tts/synthesize` ×3 口 | — | — | :1231,:1270,:1373 | — | — |
| `/api/tts/save-local` | — | — | :1309 | — | — |
| `/api/check-agent/check`+`apply` | — | — | :1652,:1684 | — | — |
| `/api/knowledge/refine`+`apply` | — | — | :2140,:2172 | — | — |
| `/api/deliverable` GET | — | — | — | mount :469 / 刷新 :738 | — |
| `/api/deliverable` POST | — | — | :1961,:2042,裸形:2079 | — | — |
| `/api/deliverable/update-font` | — | — | — | 切字体 :407 | — |
| `/api/deliverable/export` | — | — | ZIP :2023 | — | — |
| `/api/cleanup` | — | — | 页头 :280 | — | — |
| `/deliverable/:name` 静态档 | — | — | window.open(url) | — | `?deliverable=` 载档 :2369 |
| `/api/asset/:path`、`/api/health` | — | — | **零直调**（asset 间接服务 `<audio>/<img>` src；health 为运维自检项） | — | — |

## 6. 组件资产清单

### 6.1 teaching/ 主组件
| 组件 | 行数 | 被谁引用 | 职责 |
|---|---|---|---|
| Step1Entry.tsx | 1582 | page.tsx | 贴题识别：上传/识别/本地兜底/真画布落位/拖拽/知识便签/截图/交接 |
| AgentBDirect.tsx | 2944 | page.tsx | 五字段工作台：生成/六列表格编辑/拖拽排序/一键语音并发3/Check/知识修缮/交付导出 |
| BoardPreviewApp.tsx | 1433 | board-preview/page.tsx | 交付参数单页三模式 + 客户端录屏 + 布局修订 |
| BoardContentLayer.tsx | 1440 | RealBoardPreview | L2 层：题目块（显式 blocks/`\n+` 切段/画布内编辑/KaTeX）+ 原题图 + 四区拖拽 resize + 网格 + 越界 HUD |
| RealBoardPreview.tsx | 501 | Step1Entry、BoardPreviewApp | L1-L4 画布编排壳 + 板书/动作播放层 |
| VisualTimeline.tsx | 485 | AgentBDirect | 时序全景轴：行时长/板书起手/动作钉/试听 |
| ProcessLoadingModal.tsx | 219 | AgentBDirect ×2 | 多阶段呼吸轮询生成/质检 loading |
| GlobalPulseLoading.tsx | 180 | TeachingProviders | 全局脉冲遮罩（单例 globalLoadingState，8s 可手关） |
| QhPageHeader.tsx | 56 | Step1Entry、AgentBDirect | 页头（品牌+步骤徽标+返回+actions 插槽） |
| TeachingProviders.tsx | 49 | layout.tsx | ConfigProvider zh_CN + message 配置 + 全局 loading |

### 6.2 agentb/ 子模块（8 文件）
agentBShared.ts（173，共享常量与工具）/ ApiConfigModal（158，配置弹窗）/ RefineCompareModal（135）/ CheckResultModal（135）/ KnowledgeDetailModal（54）/ HandoffAssetLink（59，mount HEAD 探测）/ DeliverableModal（92）/ ToolsCard（102）。

### 6.3 服务层模块（前端侧）
`services/stepHandoff.js`（509，交接契约与字体栈真源）/ `services/recognitionClient.js`（194）/ `agent-b-v2/`（service/timing/contract/skills/prompt/useBCache）/ `check-agent/`（service/asrPolish/skillViolations/prompt）/ `board-tools/` 7 文件 / `utils/`（boardLayout/superFilter/mathText/board-doctrine 等）/ `lib/`（safeJsonFetch/三配置单例/mathAsrConverter/speechMarkdown 等）。CSS：每组件配自研 CSS（AgentBDirect.css 1966 行为最大）。

## 7. 状态机核对结论（对 `doc/sop/05-页面状态机.mmd`）

R5 勘探逐值核对：`recognizeStatus / layoutStatus / knowledgeStatus / step1Confirmed / confirming / state / checkState / batchAudioState` 的取值集合、终态锁定语义、失败分支（含本地兜底不落 error）**全部与 05-页面状态机.mmd 一致，零不一致**。唯一软差异（登记问题清单 2-25）：`onTextInput` 改文本时不重置 `recognizeStatus`（error/done 态残留到下次识别），因 `canConfirm` 不读该值而无功能影响。

## 8. 逆向推导：这套代码在为谁、为什么服务（勘探第 7 步）

1. **用户是小学数学老师/家长，不是技术人员**——零配置开箱即用（内置密钥 P0 兜底）、说明书面向"完全不懂技术的你"（doc/user-guide.md）、界面文案全人话化（safeJsonFetch 把网关 HTML 错误页转人话）。
2. **单机文件即数据库**——无数据库（Prisma 已拆），`var/` + `public/` 即状态，指针自愈；部署形态 = 一个 Node 进程 + 一个端口（反代可选）。
3. **交付物是"离线单题微课"**——row-player 单文件零依赖 + ZIP 相对路径（http/file:// 双协议）+ 字体本地化随包 = 客户拿到包双击即播，不依赖任何服务器。
4. **生产质量口径**——音画同步铁律（音频时长唯一主时钟）、三把尺单一真源（timing.js）、提示词与代码同源（122 断言对拍）、镜像纪律人工维护（哨兵删除后的代价已在注释中如实声明）。
5. **真实需求链**：拍题 → AI 备课（五字段分镜）→ 配音（TTS 并发）→ 审校（Check）→ 录制成视频（WebM→MP4）——每一环都为"老师只做最后把关"设计（user-guide 场景三：机构统一讲法）。

## 9. 相关文档索引

`doc/BUSINESS_FLOW.md`（API 映射/时序/数据流）· `doc/sop/00-系统全景设计规划图.mmd` · `doc/sop/01~06`（SOP 流程/状态机/降级）· `doc/sop/07-施工进展图.mmd` · `doc/问题清单.md` · `doc/变更树.md` · `doc/user-guide.md`（面向最终用户）· `DEPLOY.md`（部署）· `README.md`（使用+调参总地图）
