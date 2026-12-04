# PROTECTED_ZONES — 改动禁区与修改流程宪法

> 效力：对本项目的任何 agent / 会话 / 工具生效。动手改任何文件前必须先读完本文。
> 制定时间：2026-11-30 · 制定人：夏夏（用户裁定）· 维护：main-agent
> 违反本文改动保护区 = 引入回归，由改动者全责修复。

---

## 0. 全局第一规矩（优先级高于一切，夏夏 2026-11-30 裁定）

**不得在没有看项目运行逻辑的前提下乱改代码运行逻辑。每个模块先明白自己的作用和意义，不得盲目瞎猜。**

动手前必须逐模块锁死任务边界，写成三行契约并留档：

1. **作用**：这个模块在整个运行逻辑里干什么，谁调用它、它调用谁
2. **入（入参）**：进来的是什么——字段、类型、来源、空值语义（空 = 穿透还是兜底？）
3. **出（出参）**：我要给出去什么——字段、类型、消费方、失败时给什么

**出入锁死 → 才许改代码。** 出入契约没写清楚就动手 = 违规，回归全责。

### 0.1 一句话总则

**用户的特殊字符、算数符号的手写字体拼凑和转义写法，任何 agent 不得乱动。**
数学符号链（· × ÷ π 上标²³ 分数口播）是本项目最深的护城河，改动半径 = 全链爆炸。

### 0.2 音画同步宪法（夏夏 2026-12-01 裁定，优先级高于本文其余条款）

**口播节奏就是板书节奏：边念边写、念到哪写到哪、话落笔收，高仿真人老师站在黑板前边说边写解题。**

- 板书不是口播讲完后补上的字幕；每一行 board 必须与该行口播同起同落，上一行没抬笔，下一行不许开写。
- `startDelay` 按口播节奏算：板面对应的话在本行第几个字被念到，就从那一刻落笔；铺垫字数 × 0.26 秒，并满足 `startDelay + 板书字数×0.24 + 1 ≤ speech 字数×0.26`（板书 240ms/字、抬笔 1000ms）。整表填 0（抢拍）或贴固定 1.5s（拖拍）都算违约。
- 拆行/拆板服从本条：过渡语并入主句、有板书的句子独立成行、一块板只对一句话；装不下就拆板到下一行，不许靠延迟硬塞。
- 任何 agent 改动提示词、播放器时序或板面渲染时，不得破坏上述同步口径；改动前先读 `src/agent-b-v2/prompt.js` §2/§3.1/§5 与 `public/row-player.html` 的 240ms/字、1000ms 抬笔常量。

---

## 1. 绝对保护区（零改动，除非夏夏明示批准）

### 1.1 手写字体资产与拼凑

| 路径 | 内容 | 禁改原因 |
| --- | --- | --- |
| `public/fonts/**`（qiaomu / lijian / shaohua / board-local.css） | 手写字体文件与字体栈拼凑 | 除号/减号/中点/上标的手写呈现全部依赖这套资产 |
| `fonts/ 与 html 同级硬契约` | ZIP 包板书字体相对引用结构 | 双场景（线上/离线）同构命中的根基，动了 ZIP 离线播放字体失效 |
| 原题印刷区规则（Microsoft YaHei 30px，D27 契约） | 题目区印刷体独立字体域 | 与三个手写区是不同字体域，禁止合并 |

### 1.2 特殊字符与转义写法（row-player 镜像内嵌常量）

`public/row-player.html` 内以下符号/常量/函数**逐字冻结**：

- `UNICODE2SAFE` / `LATEX2SAFE` / `BOARD_SAFE_RE`（字符转义三件套，· 保留分家口径）
- `DOT_SCALE 1.57` / `DOT_STACK_Y`（见下方分叉待裁）/ `DOT_BASE_Y 0.011` / `DOT_STEP 0.28`（中点墨芯锚定常数，字体轮廓解算结果）
- `tokenizeLine`（· 识别）/ `measureLine` / `rowImage` / `dotOp`（布局绘制与墨芯锚定）
- 词边界匹配口径（`cdot→·`、`div` 词边界、`×` 归一）

> ⚠ **DOT_STACK_Y 三端分叉（待夏夏裁定，任何 agent 不得擅自归一）**：
> 真源 `board-doctrine.js` = 0.349 ↔ 画布镜像 `row-player.html` = 0.254（2026-11-01 用户实锤"点太高应在中间"，画布端按 KI-048 折中改了，真源与 DOM 端未同步）。
> 裁定前**维持现状**，改任何一端都属违规。

### 1.3 上标唯一真源（双端镜像）

- `src/utils/board-doctrine.js`：`SUP_SCALE=0.6`、`SUP_BASE_Y=0.35`（旧名 `SUP_RISE` 已退役）—— 全项目唯一真源
  - 演进链（均有拍板记录，勿回退）：`1/3 → 0.36 → 0.45 → 0.6（24px@40px，2026-11-01 夏夏拍板）`
  - DOM 端 `superFilter.js` 对应硬编码 `font-size:24px; top:-14px`
- `src/utils/superFilter.js`：`x^2→x²`、`x ^ 2→x²`、中文基座
- **禁止**在运行代码再出现字面 `.3333em`；DOM/画布/测宽三端必须读同一真源
- 上标口径改法：改真源后 DOM 端 `superFilter.js` 硬编码同步改（历史上靠哨兵对拍锁，哨兵体系已于 2026-12-02 删除，现为人工同步责任）

### 1.4 数学文本与口播转换链

- `src/utils/mathText.js`、`src/lib/mathAsrConverter.js`（`·→乘以`、`π→圆周率派`、`²³` 中文基座）
- `src/check-agent/asrPolish.js`（读法补 · 双分支）
- `src/check-agent/skillViolations.js`（口播 ·/÷ 禁令、教风正则、挤行启发式）

### 1.5 提示词中的数学口径段落（冻结）

以下文件里**涉及数学符号读法/写法的段落**冻结，其余段落仅可在夏夏明示需求下改：

- `src/agent-b-v2/prompt.js`（乘号双分支、中点乘号与分数语义、开场收尾独立成行）
- `src/agent-b-v2/skills/liyongle-elementary/**`（speech-rules ·念法、board-rules 乘号双分支+一步一行、output-format、examples、four-rings、persona、coordinate-rules）
- `src/check-agent/prompt.js`（1.2 读法补 ·+X、1.3 双分支、四列对齐）
- `promptDigest` 哈希换血 = 全部 B 缓存自动失效，改提示词必须意识到这一点

### 1.6 运行时数据（只许走契约，不许手工动）

- `var/handoff/`、`var/deliverable/`、`public/pic/`、`public/audio-cache/`、`public/board-result/`、`db/`
- 删除/清理只能走 `/api/cleanup` 契约（保当前指针档 + 按引用保活），**禁止手工 rm**

---

## 2. 近期已根治的问题（勿"顺手还原"）

| 修复 | 位置 | 说明 |
| --- | --- | --- |
| refine 502 根治（输出契约瘦身 47s→10s） | `src/agent-b-v2/knowledgeRefinePrompt.js` 输出契约 + `server/knowledgeRefineHandler.js` | 模型只出知识字段；merge 白名单本就只取；双兼容 |
| 网关 HTML 报错换人话 | `AgentBDirect.tsx` refine 链 `toFriendlyRefineError` | 平台网关 502 HTML 不再裸吐给用户 |
| 空值穿透 | `src/lib/userApiConfig.js` / `agentBApiConfig.js` / `checkAgentApiConfig.js` | 表单留空走读档层穿透，调用时才回填预设（UI>env>内置兜底） |
| Step1 水合门控 | `Step1Entry.tsx` | 首帧空视图与 SSR 同源 |

## 3. 修改流程（每次改文件前）

1. **读档**：读 `PROJECT_STATE.md` + `worklog.md` + 本文，理解现状与禁区
2. **关联性排查**：grep 改动符号的**全部**消费点（前端 reactive/snapshot 读点 + 发往服务端的请求体 + 服务端 handler 兜底），逐条确认行为——只抽查两条就宣布安全 = 违规
3. **改动半径最小化**：优先纯加法；共享真源（superFilter/board-doctrine/safeJsonFetch/prompt）能不动就不动
4. **改后必验证**：`bunx tsc --noEmit` 零错 + `bun run build` 通过 + 手测相关页面（哨兵体系已于 2026-12-02 删除，验证靠人工）
5. **收工六步**：更新 `PROJECT_STATE.md` / `ENGINEERING_LOG.md`（新条目）/ `DECISIONS.md`（如有决策）/ worklog / 架构图

## 4. 哨兵清单（2026-12-02 更新：哨兵体系已删除）

原 18 项 `scripts/test-*.mjs` 哨兵已于 2026-12-02 经夏夏拍板全部删除；`accept-agent-b.mjs` 同批已删（scripts/ 现存仅 export-agentb-prompts / gen-pm-accept / pm-v2-accept.html.bak / postbuild 四件）。现行验证口径：`bunx tsc --noEmit` 零错 + `bun run build` 通过 + 起服实测关键路由 200 + 提示词侧 `node scripts/export-agentb-prompts.mjs`（58 条语义断言全绿）。历史清单见 git 历史。

## 5. 已知死文件（记录在案，删除需夏夏点头）

- `server/productionServer.js`：**已删除（2026-12-01 纯净包清理，夏夏批准）**；`src/types/teaching.ts` 同批删除（错题集黑名单成员，零活引用）
- ~~`public/board-preview.html`~~ **2026-12-04 校准：该 shim 已不在仓内**（`public/` 无此文件，`/board-preview.html` 实测 404）。`Step1Entry.tsx:476` 已改为直接 `window.open('/board-preview')`，指向现存路由；`scripts/build-release.sh` 同样不在仓内，旧「发布齐备性校验」引用作废。
- 2026-11-30 清仓记录：scripts/ 根 28 份冗余已删（20 逐字节副本 + 2 无警告旧版 + 6 v1x 副本）、44 件一次性脚本归档 `_archive/oneoff/`；证据与待裁清单见 `var/audit/audit-10d-deadcode-20261130.md` + KI-046

### 0.0 第一优先级（高于本文全部条款，含 0.1/0.2）：CheckAgent 与手写字符转换规则不许乱动

**`src/utils/superFilter.js`、`src/utils/board-doctrine.js`、`src/utils/mathText.js`、`src/lib/mathAsrConverter.js`、`src/check-agent/*` 里的字符转换规则是对的。任何 agent 动手前必须先读、不得改写规则本身：**

- 板面分数一律 `\frac{分子}{分母}`（独立分数、条件行、算式内全部一样）；不许 a/b，不许汉字分数进板面；
- 除号一律 `.-.`（÷ / \div 归一），除法与分数不互转；乘号 x（与 X 冲突时 ·）、上标 ²³、竖式横线 ------ 保留；
- 运算符两侧不塞空格，点包裹不推广；✓ ✗ ≠ √ σ 不进板面，一律中文口径；± 是例外——板面保留，渲染层拼成上方手写 `+`、下方手写 `_`（D-1 结案口径；本行旧表述漏 ± 例外，2026-12-02 与契约/Check 双份宪法同步修正）；
- 两份提示词顶部已置顶同款宪法（`agent-b-v2/prompt.js` 契约开头「宪法级」段、`check-agent/prompt.js` 顶部「宪法级」段——2026-12-01 双 `## 0` 归一后两边同为无编号宪法级章），改动这两段 = 违规；
- 同样冻结：音画同步（§0.2）、按句意分块、读题原文一字不差、不演错。

**违反本节 = 教学事故，一律打回。**
