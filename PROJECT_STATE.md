# PROJECT_STATE — 实时真相

> 本文件 = 项目当前状态的唯一权威快照。每次收工必更新（收工六步之二）。
> 更新时间：2026-12-04（第二轮）· 版本 qinghuabu-teaching-workbench 1.0.0
> 最新变更（2026-12-04 第二轮）：播放器 z 序修正——原题图从「贴纸层之后」（盖住板书）移到「题文后、板书前」绘制；板书/动作/贴纸/标签全部在原图之上，拖板书到题目附近不再被原图遮住；文本题行为零变化。旧播放页由 `healCompanionsOnce` 按模板 mtime 自动重烘。已打源码交付包 `讲题工作台-交付包-20261204.zip` 并部署到开发服务器根目录（`bun run dev` :3000）。详见 `doc/变更树-20261204.md` 第二轮段。

## 本轮状态 · 播放器 z 序修正 + 交付部署（2026-12-04 第二轮）

- **需求**：原题图 z-index 在画布背景之上、板书内容之下（用户拍板）。
- **根因**：`render()` 把 `drawProblemImage` 画在逐行板书循环与贴纸层**之后** = 图在板书之上；原图高度自适应到画布底、延伸进分析区时，拖到题目附近的板书被原图盖住。旧注释「题目图…贴纸与板书之下」与代码位置矛盾，属一直画错位置。
- **修复**：`drawProblemImage` 调用移至题文块之后、逐行板书循环之前。新 z 序：背景纸底 → 网格 → 题文 → 原题图 → 板书/动作 → 贴纸边框 → 四区标签。
- **验证**：包装函数实测调用序 `["drawProblemImage","drawWriting"]`；构造原图延伸至 y=93.2% 的测试档，原图带内检出 492 红笔手写像素 = 板书画在原图之上；文本题对照零变化；`node --check` + `bun run build` + 起服 200 全过。
- **旧档自愈**：`/deliverable/*.html` 由模板派生，首次 `GET /api/deliverable` 触发 `healCompanionsOnce` 重烘。
- **交付**：源码交付包 `download/讲题工作台-交付包-20261204.zip`（含 .git/var/db/.zscripts，排除 node_modules/.next/日志/构建产物）；程序部署 `/home/z/my-project` 根目录并起 dev :3000。

## 本轮状态 · 图片题链路修复 + 勘探校准（2026-12-04）

- **问题**：图片题在 row-player / 生成的播放页里，题目区出现「画布整版快照当原题图」+「题文重复」两个错误。
- **根因 1**：`row-player.html` `IMG_SLOTS` 把 `screenshotDataUrl`/`screenshotUrl`（画布快照）排在 `sourceImageUrl`（原图）前；原图又从未落盘，handoff 只有 `screenshotUrl` 和 `topicLayout.image` 坐标。
- **根因 2**：`render()` 无条件画 `C.data.problemText`；Step1 预览层 `BoardContentLayer` 本来就有「有原图时不画题文」的规则，播放器漏了。
- **修复**：`screenshotStoreHandler` 新增 `kind:'source'` → `public/pic/source-*.jpg`；`Step1Entry.confirmStep1` 在 `keepOriginal=true` 时落盘原图并写 `sourceImageUrl`/`sourceImageName`/`hasSourceImage` 进 handoff；`AgentBDirect` 交付序列化优先原图、补 `imageKind`；`deliverableStoreHandler`/`deliverableAssetPaths`/`releasePackage`/`cleanupHandler` 同步；`row-player` 原图优先 + `imageOnly` 跳过题文；`BoardPreviewApp` 图片题预览底图改干净纸底。
- **验证**：`POST /api/screenshot {kind:'source'}` 返回 `source-*.jpg`；`POST/GET /api/deliverable` 落 `sourceImageUrl`/`keepOriginal`/`imageKind`；生成播放页原图 452×456 加载、题目区只显示原图无重复题文；文本题对照题文正常显示。旧交付档没有 `sourceImageUrl`，需重新生成交付单页。
- **勘探校准**：页面 3 类；server js 17 个；API 12 个 route 文件 / 17 条路由；`public/board-preview.html` 与 `scripts/build-release.sh` 均不在仓；`bunx tsc` 仅 `examples/websocket/*` 3 条缺依赖。详见 `doc/页面分析-20261204.md`、`doc/问题清单-20261204.md`。

## 本轮状态 · 代码洁癖总扫（2026-12-02 下午）

- 归一化修正（真源 `src/utils/superFilter.js` + 镜像 `public/row-player.html` 同改，对拍 0 差异）：⑩ 日期 `2026/12/01` 不再升分数；⑧ `10^23` 不再变 `10²3`；⑦ `5‰`→`千分之5`；⑦ `✗` 不再变乘号（交 unsafe 报警）；⑧ `50\%`→`50%`；新增 ⑧'' `\frac {7}{10}`→`\frac{7}{10}`（画布端原画空分数）；row-player `boardTextToPlain` 分子分母含运算符套括号（与真源同口径）。
- 死件删除：`src/components/teaching/testQuestionBank/`、`TestQuestionPad.tsx/.css/testQuestionPad.data.ts`、`public/skills-hub/`（整目录）、`public/logo.svg`、`var/runtime-prompt-snapshot.txt`、`scripts/e2e-hydration-check.mjs`。
- 构建：`.next/`（12-01 旧构建）与 `.release/`（旧发布包，曾被 mise→node 旧服务进程占用）已全删；`bun run build` 重跑通过，新产物不含已删死件。当前 3000 无服务，起服 `bun run start`。
- 保留并登记：`scripts/db-ensure.mjs` 平台契约桩（删则平台重建硬炸）；`doc/board_resource_list.md`、`doc/anchor-marking-map.md` 为过期扫描产物（引用已不存在模块），删除被拒待裁定；`doc/knowledge-a-source.json` 来源哈希元数据。
- 验证：tsc 0；eslint 全量 0；57 行双端对拍 0 差异；row-player `node --check` 过；build 通过。
- 镜像纪律：superFilter ↔ row-player 无自动对拍守卫，改任一侧必须用同组合法板书行双端实跑核对。

## 上轮状态 · 过期全删 + 字体本地归一 + row-player 整理（2026-12-02 上午）

- 删除：`public/skills-hub/skill-5.html`（v9 过期快照）及其 index 卡片同步（7→6 示例）；`server/loadDotEnv.js`、`server/agentAKnowledgeSelfCheck.js`（零引用死件）；`doc/archive-audit/` 4 份哨兵审计日志；`public/fonts/pingfangqiaomu/` 重复目录、`shaohua/平方韶华体.ttf` 中文路径副本、ZSFT 预览图。
- 字体归一：board-local.css 补注册乔木 @font-face + 韶华英文路径 shaohua/shaohua.ttf；stepHandoff 三态 CSS 链与 HANDWRITING_CSS_HREF_FALLBACKS 削 CDN；layout.tsx FONT_LOADER_SCRIPT 削 CDN；row-player / skill-2 页面 CDN link 移除——唯一字体源 = `/fonts/board-local.css`（KI-046 字体保护区项已销）。
- row-player：历史注释清洗（★拍板史/Task N/KI/commit 号等 94 处删，SYM 校准数据/区块横幅/镜像声明保留），字符级状态机手术，剥注释等价校验 + node --check 双验通过；`<head>` 顶部新增「调参地图」（播放节奏/板书字形/布局拖拽/字体四组常量索引，Ctrl+F 直达）。
- 验证：tsc 0；zeoseven 与中文字体路径引用全仓归零；row-player 语法关过；lint 干净。
- D-1~D-4 已全部结案（13:02，裁定依据 = 提示词/契约明文与 KI-046 实锤，详见转义规则汇总第十部分）：D-1 ± 禁令权威+程序兜底；D-2 有意分工；D-3 superFilter 补剥点规则；D-4 superFilter 改无条件 Xx 降级。双审计员交叉审计通过；旧构建已于下午删除重建（见上）。skills-hub 整目录已于下午删除，编号问题不复存在。

> 运行态：本机 `http://localhost:3000`（dev server 双 fork 拉起，重启命令见条目 49；沙箱回收/OOM 会掉线，预览 502 先查 `/api/health` 分诊——**dev server 死亡 ≠ 代码回归**）。

## 本轮状态 · 归一基线 + 旧账清仓（2026-11-30 清晨）

- 归一落库：上轮全部未提交修复（refine 瘦身 / 空值穿透 / 水合门控 / 7 处网关兜底 / PROTECTED_ZONES / 4 新哨兵）以 commit 1ebf6a3 单提交落库并打 tag `canvas-baseline-20261130`——画布端正确状态钉死为可回滚锚点（对账口径：`git diff canvas-baseline-20261130`）。哨兵背书：17 项正典 12 绿，5 红均 KI-044 旧基线（红哨兵 import 面与改动文件求交为空，逐一排除回归）。
- dev server 保活根治：单层 `setsid … &` 在非交互 shell 不 fork、仍属 bash 子树，工具调用结束即被平台回收（3 次实证：调用内 100s 存活、跨调用必死）；双 fork `( setsid nohup … & )` 过继 PID 1(tini) 后跨调用存活。
- 10-d 只读审计（报告 `var/audit/audit-10d-deadcode-20261130.md`）：拼写 0 错 / 代码内 TODO 0 / 26 份逐字节副本 + 2 份危险旧版；纠正官方记录 board-preview.html「死文件」误记（实为 Step1Entry:490 活引用 shim）。
- 脚本清仓：删 28 份根目录冗余（20 逐字节副本 + 2 无警告旧版 + 6 v1x 副本）、归档 44 件一次性脚本至 `_archive/oneoff/`（零接线逐一验证）；scripts/ 根 = 17 正典哨兵 + 5 辅助验收 + 4 活工具，README §三「根下不留一次性」首次成真。
- 水合闭环：e2e-hydration-check 活服务器实测绿（SSR 空视图首帧一致、控制台 0 警告）。
- 待夏夏裁定（KI-046 汇总）：9 个 Vite Plugin 死导出 / db.ts+prisma 复活件 / ~37 个 shadcn 脚手架零引用 / agentAKnowledgeSelfCheck 零引用 / board-local.css 缺乔木 @font-face（字体保护区，须明示批准）。

## 本轮状态 · 清理按钮 502 根治 + 改动宪法落地（2026-11-30 深夜）

- 根因闭环：4G 无 swap，next-server 驻留 1.85G 被 OOM killer 击杀 → 网关 502 HTML → 前端裸 `res.json()` 炸 `Unexpected token '<'`。服务重启即恢复，E2E 验收 POST /api/cleanup 200 JSON（清 378 文件 38.7MB，当前指针档全保）。
- 代码层收口（防复发）：7 处裸 fetch 换 `safeJsonFetch` + 文件级 `toFriendlyGatewayError` 人话助手（清理/TTS×4/交付单页/page.tsx 入口），网关故障时用户看到的是「请求被网关切断（本次未清理任何文件），可稍后重试」而非密码学报错；TTS 四处加 120s 客户端超时（对冲 KI-039）。
- 新文档：`PROTECTED_ZONES.md`（改动禁区与修改流程宪法）——全局第一规矩（模块出入契约锁死才许改）+ 符号/字体/转义绝对保护区 + 哨兵清单 + 死文件登记。四审计报告出入契约表已归档（条目48）。
- 待夏夏裁定（KI-044）：DOT_STACK_Y 三端分叉（0.349 vs 0.254）取哪端归一；上标 0.6/24px 档哨兵白名单未收尾登记；test-key-fallbacks 旧账红。
- 验收：tsc 零新错 / eslint 0 / 四契约哨兵全绿 / 页面重编译 200 / 死代码块移除（Step1Entry 747-766）+ .gitkeep 复原。

> 最新变更（D41）：启动口径只留原生 next（`dev`=`next dev` / `start`=`next start`）；删除 `prod-serve.sh`、`daemonize_prod.py`、`restore-from-repo.sh`、`init-fullstack.sh`；`.zscripts` 与 `.env` 的 `/home/z/my-project` 硬编码清零；`UPSTREAM_HOSTS` / `CORS_ORIGINS` 域名白名单移除（任意 Origin / 任意 endpoint 放行）；`build` 改跨平台 `scripts/postbuild.mjs`。
> 最新变更（D44）：平方/立方上标 1/3 字号三端归一（DOM/画布/测宽均读 `board-doctrine.SUP_SCALE`）；Check Agent、Agent B 基座版与技能版三份提示词统一补齐「一步一 row／公式入分析区／严禁故意讲错／圆周率与几何中文公式」；Windows 路径比较统一正斜杠，修掉 handoff/deliverable 全平台 404。

## 本轮状态 · refine 502 根治 + 空值穿透收口（2026-11-30）

- 用户报障「第 2 步输入交接台优化题目分析按钮 502/功能没了」：排查证明按钮/链路/空值穿透全部完好，真凶是 refine 提示词要求回吐完整 handoff（47s）超平台网关超时。
- 修法：refine 输出契约瘦身（只出知识字段）+ 网关 HTML 报错换人话；浏览器端到端 11s 出对比弹窗、零报错；夏夏运行态（handoff 指针/截图）测试后已原样恢复。
- 哨兵：test-refine-slim-contract.mjs（14 断言）+ test-empty-passthrough.mjs（24 断言 node/bun 双绿）；tsc 仅 4 条存量报错（asset 路由×2/BoardPreview/db.ts，均未触碰）。

## 本轮状态 · 板书单一瀑布流 + 双轨固定比行高（2026-12-03）

- 用户报障与真因：分析区最后一条板书（第 13 句「公式：总数=部分÷对应分率」）压过区框下缘后整条消失。真因是越界行只 warn 不钳制不换列 → 越界 y 写进 layout → board 任务整块 clip 把整条裁掉。
- 拍板口径（替代 2026-11-01 的 KI-051 降级树与 12-03 早间的 65px 定档）：单一瀑布流（写到底→撞底整句换列→只有单句超高才句内跨列）；列数 1..3 逐列干跑取「字号最大、列数最少」；字号只 40/35 两档；`COL_GAP=24`、`MIN_COL_W=6em`、`ENTRY_GAP=0.2`、`ZONE_INSET=10`；行高固定比 普通 1.2（40→48 / 35→42）/ 分数 1.6（40→64 / 35→56），65px 与「+4px 余量」双双退役；横向越界独立 `overflowX` 告警，不进纵向加高；内置示例档删除、空白态改「无示例」。
- 引擎：`public/row-player.html`（`TUNING` 为唯一调参入口；`flowLayout` 单入口 + `boardRowAdvance(text,size)` 纯函数；`advanceCol`/`availWidthForCol`/`warnHorizOverflow` 三件新增；P0 `stageIdx||0`；`wrapBoardLine` 数字不拆行）。
- 契约同步：`stepHandoff.js` 新增 `BOARD_LH_RATIO_NORMAL/STACKED` 并删 `BOARD_LINE_HEIGHT_EXTRA_PX`/`boardExtraPx`；`speechMarkdown.js`、`naturalLineHeight.js`、`RealBoardPreview.tsx`（板书层固定比、压字号改 40→35 两档）、`boardLayout.js` 注释同步；`tsc --noEmit` 0 报错。
- 真机验证（dev:3000 + `/api/deliverable/`）：分析区落档 40px/2 列，needY 769.1 ≤ 867.9、maxRight 821.0 ≤ 842.3，9 条落位无重复，第 13 句盒底 713.1 < 区底 878.9，零 warn；6 份 companion HTML 已强制重烘。
- 详见 `ENGINEERING_LOG.md` 条目 91；方案档 `var/plans/overflow-fix-最终方案-v2.md`（旧 `overflow-fix-最终方案.md` 仅留档）。

## 本轮状态 · KI-051 区即容器（2026-11-01）〔已被 2026-12-03 单一瀑布流取代，留档〕

- 用户拍板（两轮对齐后）：分区=真容器，内容必须在各区框里；手写字号下限 35（原 14 作废）；实在装不下不溢出区域、提示用户拖大区框（Tuner 拖动实时重排闭环）；题目区 30px 写死不碰。
- 降级树（正常小学题目只走第①层）：① 40px 区内排 → ② 超区宽缩字号下限 35（仍超照排+warn）→ ③ 区高满区内换列 → ④ 列满贴区底+warn。任何层不出区。**〔2026-12-03 起作废：改单一瀑布流 + 40/35 两档 + 撞底整句换列，见上方本轮状态〕**
- 引擎落位（public/row-player.html）：ZONE_DEFAULT_SIZE / zoneRectOf / warnZoneOverflow 三件新增；stageFlowPlace 与 layoutBoardLines 增 zone 参（界=区缘内缩 10px）；字号下限 14→35；compile 注入 zr 入 plan.board.zone；规格批注「达芬奇自由越界」→「区即容器」。
- 契约同步：prompt.js L37/L43 + stepHandoff.js 风格句改「内容不得溢出区域」；DOM 侧 superFilter 无第二流排引擎，改动面收敛。
- 验证：新哨兵 test-zone-container.mjs 六组 + 全量回归 13/13 PASS；7 份产物同步（6 时间戳+current）；current.html VM 实测用户拖过区（y398 h533）3 行全区内 40px 零 warn。

## 本轮状态 · 交付验收评审（2026-10-31）

- 冒烟测试：11 个 `scripts/test-*.mjs` 全 PASS；3001 五条关键路由（`/api/health`、`/`、`/row-player.html`、`/deliverable/fonts/board-local.css`、`/handoff/current.json`）全 200；`node server/proxySelfCheck.js` ok。
- 零报错启动：运行中服务健康检查 200，无 error 级日志。
- 遗留问题评级：P0 清零；P2 一项——`src/app/api/asset/[...path]/route.ts` 两条 tsc 类型报错（Buffer→BodyInit / headers 联合类型），仅类型层、运行态正常，已留待后续；P3 一项——`next build` 全量构建本轮未跑。
- 代码已推送 GitHub（main，a1e65bb）。

## 本轮状态 · 剪贴板复制收口（2026-10-30，条目45）

- 现象：测试应用题集点题弹「已复制」但剪贴板为空。
- 根因：旧实现把 `document.execCommand('copy')` 返回值当成功判据，受限上下文里会返回 true 却不写入。
- 修法：唯一真源 `src/lib/clipboard.js#copyText`（copy 事件注入为主路径，异步 Clipboard API 兜底），`Step1Entry` 题库与 `copyAudioUrl` 两处接线。
- 验证：Windows `Get-Clipboard` 逐字命中题干（修复前为空）；改动文件 tsc 零错误；11 个 `scripts/test-*.mjs` 全 PASS。

## 本轮状态 · 平方上标归一 + π/几何中文公式 + Windows 路由 404（2026-10-30，D42/D43）

- 当前阶段：四任务收口。三份提示词（Agent B 基座 `src/agent-b-v2/prompt.js`、技能版 `skills/liyongle-elementary/*`、`src/check-agent/prompt.js`）口径一致；平方上标链路单一真源；π 与几何公式中文板书规则落地。
- 已确认设计：上标参数唯一真源 `src/utils/board-doctrine.js` → `SUP_SCALE=1/3`、`SUP_RISE=0.34`；DOM 端 `superFilter.renderBoardTextHtml` 消费、画布端 `public/row-player.html` 内嵌同值镜像（`rowImage`/`measureLine` 同源），禁止再出现字面 `.3333em` 或裸 `1/3`。
- 已验证边界：`bun/node scripts/test-*.mjs` 11/11 PASS（含新增 `x^2→x²`、`x ^ 2→x²`、`半径 ^ 2→半径²`、`V=aaa=a^3→V=aaa=a³`、`c=πd=2πr→c=圆周率d=2圆周率r`、DOM `font-size:0.3333em;vertical-align:super`、口播 `r²→r的平方`、`π→圆周率派`）；运行中 3001 实测 `/api/health`、`/deliverable/fonts/board-local.css`、`/handoff/current.json`、`/row-player.html` 均 200。
- 当前代码状态：`src/utils/superFilter.js` ⑨ 步修掉「只认 ASCII 基座 / `^ 2` 带空格漏配 / 中文基座与上标间残留空格」；`src/lib/mathAsrConverter.js` π→圆周率派、²³ 支持中文基座；三份提示词保留测试钉死的既有短语与附录哈希不变。
- 已知边界：本轮未跑 `next build` 全量构建；提示词实际生成质量需在真实题目上人工抽检。
- 下一步接力棒：重新生成一次 Agent B 产物，肉眼确认板书右上角上标与「圆周率」写法；不要在提示词里再手写 `.3333em` 或 `1/3` 字面量。

## 本轮状态 · Windows 本地启动（2026-10-29，D37）

- 当前阶段：已恢复本机工作台访问，地址 http://127.0.0.1:3000/；目录 G:\22222\workspace-ff9122222\2111。
- 已确认设计：dev 使用 next dev -p 3000，日志由宿主重定向，保留错误退出码；保留 bun.lock 固定此次解析版本。
- 已验证边界：依赖安装退出0；npm run dev -- --help 退出0；首页 HTTP 200；Edge 1440×1000 验证 React 已挂载、6个按钮、5个输入、脚本异常0、业务API请求0。
- 当前代码状态：package.json 仅删除 dev 的 tee 管道；安装依赖并生成锁文件。后台运行使用 D:\env\nodejs\node.exe，进程号记录在 .zscripts/dev.pid，日志为 dev.out.log / dev.err.log。
- 已知的坑：原目录缺少 node_modules；tee 可把左侧退出码7掩盖成0。Prisma 引擎 postinstall 下载等待超过35分钟，终止该安装后以 bun install --ignore-scripts 收尾；数据库生成未验证。AGENTS.md 为 Next.js 本轮自动生成。
- 下一步接力棒：直接打开本机地址；真实识别、模型生成、TTS、录制和生产构建另行验收，历史端到端结果不代表本轮已重验。

## 本轮状态 · lite player 四区标签常驻（2026-10-29，D38）

- 当前阶段：仅调整 `public/row-player.html` 的四区标签显示门；题目、分析、解答、总结从第 0 帧到录制结束始终显示。
- 已确认设计：标签位置继续唯一读取用户当前 `boardPlan` 的四个 Label 坐标；拖动、恢复预设和布局重编译链保持原样。
- 已验证边界：播放器与离线导出 48 组标签/字体场景通过；行间停顿和动作白名单回归通过；真实 Edge 在第 0 帧与 73% 时间点均绘制 4 枚标签，模拟拖动坐标一致，脚本异常 0。
- 当前代码状态：删除按 stage 首行时间延迟显示和 180ms 弹出缩放；不改录制、播放、题目内容、板书内容、布局拖动或历史自定义数据。
- 已知边界：本轮未实际调用系统录屏权限弹窗；但标签与录屏共用主 canvas，真实浏览器已验证主 canvas 全时段绘制。
- 下一步接力棒：重新生成或打开 lite player 即可看到四区标签常驻；不要扩展为其他布局改造。
## 本轮状态 · GitHub 私有同步（2026-10-29）

- 当前阶段：`zo4xia/2111` 已转为 Private；远端 `main` 已包含双方历史及本地已验收快照。
- 已验证边界：GitHub API 确认仓库 `private=true`；远端 main 提交 `656b10e` 为“四区标签常驻并跟随当前布局”；Fish Audio 预设密钥 2 枚保留；聊天中的 GitHub token 未进入仓库 `.env`。
- 合并口径：保留远端 3 个独有提交的历史父链，但不让旧快照覆盖 2026-10-29 本地已验收代码；原始本地分支保留备份 `backup/pre-github-sync-20261029-1715`。
- 本机状态：`main` 与 `origin/main` 同步；`src/check-agent/prompt.js` 的既有未提交修改继续保留，未纳入本轮提交。
- 服务状态：开发服务已重启；HTTP `row-player.html` 与磁盘文件 SHA256 一致，包含四区标签常驻实现。
- 安全提醒：聊天中公开过的 GitHub token 应立即撤销并重新生成；本轮推送使用本机已有 GitHub 登录，不使用该 token。
## 当前阶段：完成了什么

- **Vue3+Vite → Next.js 16 原生 1:1 迁移完成并部署**（24k LOC：15 API routes + 13 前端组件 + 零改动播放器），黄金路径浏览器实测全通
- **功能冻结线**：上轮三大需求已交付（一键批量语音/双页面字体下拉/webm 保留+MP4 文本指引+音轨防哑剧）；用户明示「程序上闭环了，千万别弄绷现有功能」
- **质量清理完成**：tsconfig 污染根治（tsc 全绿）、垃圾三目录清除、BOM/零宽/CRLF 零命中、出参/包名名实对齐
- **商业交付标准化完成**：成品交付包 ZIP（`GET /api/deliverable/export`）+ 程序交付包脚本（`bun run release`）+ DEPLOY.md 部署标准
- **板书字体本地化闭环（本轮）**：除号减号电脑硬刷体坏象根修——ZIP 恒现场渲染（弃旧 companion 固化件）+ 字体收进 `board/fonts/`（与 html 同级硬契约）+ companion 模板新鲜度自愈 + 工作台表格板书列补手写字体栈；三渲染面（在线画布/离线 ZIP/生成表）VLM 实测全部手写减号+手写点
- **★ 音频生成只认用户点击（夏夏裁定 2026-10-26，推翻同日早前「生成即音频」口径）**：agentB 产物用户要先改稿编辑 + 跑 Check Agent，之后自己点「一键语音」（并发3波次链健在）；Task 15 私加的两处自动 hook（生成完成/缓存恢复）已拆除，未改稿自动 TTS=废音频烧配额

## 已确认的设计：新确认了什么

- 成品交付包格式 v1：`deliverable-{code}/{board/ 播放页+fonts/ 板书字体（★ 与 html 同级硬契约）, audio-cache/ 行音频, pic/ 题目图, data/ 工程JSON, manifest.json 验收清单, README.txt}`——复用 #017 相对路径契约（HTML 引用 `../audio-cache/`），播放器零改动，解压双击即可离线播放
- **字体双场景硬契约**：模板相对引用 `fonts/board-local.css` 只在「html 与 fonts/ 同级」时双场景（线上 /row-player.html→/fonts/、ZIP board/*.html→board/fonts/）同构命中；/export 恒现场渲染 = 商业包永远是最新模板+最新数据，companion（/deliverable/ 预览路径）过期由模板 mtime 自愈
- manifest 验收口径：files[].md5 逐文件校验；**manifest 不含自身**（自指不成立）；missing/external 如实披露不炸包
- 程序交付包：standalone 输出（next.config 已配）+ `scripts/build-release.sh`（--dry-run 前置自验已通过；完整 build 按平台规定不在本沙箱执行，由部署机运行）
- TTS 多 key 轮询（3 枚，逐请求轮换+故障切换）；批量合成并发=3 精确对齐 key 数
- **★ 数据流宪法（夏夏纠偏 2026-10-26）**：handoff=第1步交给 Agent B 的题目信息交接物（与 row 无关）；**rows 生于 Agent B 按契约的生成环节**；row.audioUrl 唯一写入口=setRowAudioUrl（真源+rowAudioCache+bCache 三写同步）；交付档序列化 audioUrl→mp3；lite player 音频驱动逐行连播；**生成类操作（agentB/TTS）只认用户点击，任何 useEffect/完成点/恢复点自动触发=违宪**；重新生成同文本=forceRefresh 重合成+返回 `?v=<ts>` 版本参数 URL 破浏览器缓存（读盘消费点一律剥 query）

## 已验证的边界：新验证了什么

- export API：有音频档（mp3 入包+md5 ALL PASS+离线契约命中）/ 无音频档（missing: 0 如实披露）/ 无档（404 语义引导）/ cleanup 后失效档（missing 披露）四态实测
- 浏览器端到端：识别 → 生成表 → 五字段生成 → 交付弹窗（新 ZIP 按钮）→ 下载触发 → network 200；控制台零错误零警告
- 黄金路径回归：一键语音/演播录制/生成交付单页按钮全部健在，功能零破坏
- **音频链全段实测（2026-10-26）**：行内生成语音→TTS 200→回填 audio-cache/4b22a570….mp3+真实时长10.9s→⏸暂停态抓拍；一键语音批量全回填；lite player 三个不同 mp3 依次自动切行（总时 73.46s 音频驱动）；★点击门禁双向实测：只点生成不碰语音→dev.log 零 TTS 请求；点一键语音→9/9 TTS 全 200 行内按钮全部切「重新生成」态

## 当前代码状态：改了什么

- **★ 提示词开场/收尾独立成行（D15）**：agent-b-v2/prompt.js（规则+样例拆行）+ 技能包三文件 + check-agent 保护条款，9 处手术六面统一；promptDigest 换血 00ikoe4w 旧缓存自动失效
- **★ 撤销自动语音 hook（2026-10-26 夏夏裁定）**：AgentBDirect.tsx 两处自动调 handleBatchGenerateAudio（生成完成点/缓存恢复点）拆除，原地留碑注释防再犯；一键语音按钮/行内小喇叭/↻ 重新生成零改动

- 新增 `server/releasePackage.js`（组装器：资源收集/md5/README/manifest）+ jszip 依赖
- `server/deliverableStoreHandler.js` GET `/export` 分支（纯加法）
- `DeliverableModal.tsx` 新增 ZIP 按钮 prop + 过期文案修正（public/deliverable → var/deliverable 实况）
- `AgentBDirect.tsx` 新增 downloadReleasePackage handler（a.click 下载）+ 弹窗接线
- 新增 `DEPLOY.md` + `scripts/build-release.sh` + package.json `release` script + .gitignore `/.release/`
- lint 0 error / tsc 0 error

## 已知的坑：发现了什么坑

- `resolve(path, '/x')` 对带前导斜杠的相对段会解析到**磁盘根**——`'../a/b'.slice(2)` 残留前导 `/` 致存在文件被误报缺失（已修，正则剥 `../` 三字符）
- `/api/cleanup` 按档引用保活清理 pic/audio-cache：时间戳档被清后其引用资源也会被清，export 时进 manifest.missing（如实披露是正确行为）
- `public/pic/` 曾被 cleanup 清空（keep 集合按当时档算）——新黄金路径会重新截图落 pic/
- 沙箱浏览器网络层对 fontsapi.zeoseven.com 返回空 204（字形级截图对比不可行，链路验证覆盖 UI→meta→DOM font-stack）
- `server/productionServer.js` 为 Vue 时代零引用死文件（DEPLOY.md 已标注历史地位，未删）
- **勘探方法论坑**：antd 6 Descriptions 已非 table/td 布局，旧选择器 .ant-descriptions-item-label 会假阴性「未渲染」——以全页截图看真身为准
- **平台部署坑**：4G 内存下 dev server 与平台构建并发可能挤死构建进程（06:45 构建目录全空实锤），重试即可；排查时禁止原地 bun run build（会打架 .next），用 /tmp 隔离拷贝复现

## 下一步接力棒：下轮要做什么

1. **部署验证**：平台「部署」按钮重试（构建隔离复现已全绿，上次失败为平台瞬断）；部署后按 DEPLOY.md 验收
2. **交付流程用户教育**：一键语音按钮保留（手动补齐/重试用），但主路径已自动——README.md 已写三步出片口径
3. **可选增强**：BoardPreviewApp（预览页）加同款「下载标准交付包」入口（当前只有 Agent B 弹窗 + API 直调）
4. 记录维护约定：改动后同步 ENGINEERING_LOG.md（新条目）/ DECISIONS.md（如有决策）/ 本文件（六段）/ 架构图（施工进展）

## 阶段一勘探快照（2026-10-27）

### 当前阶段：完成了什么

- 完成文档全量盘点、四层目录测绘、页面/API/handler/存储链扫描。
- 完成用户视角、产品视角和后续微调视角初步验算。
- 新增 `doc/project_initial_state.md`、`doc/resource_list.md`、`doc/risk_matrix.md`、`KNOWN_ISSUES.md`。
- 业务源码未修改；当前只建立施工前图纸、资源清单和风险闸门。

### 已确认的设计：新确认了什么

- 现行真源分工：`handoff` 是输入交接物，`rows` 在 Agent B 生成阶段产生，`row.audioUrl` 由 `setRowAudioUrl` 唯一写入，`current` 是交付档指针。
- 主用户链是「识题 → 交接 → Agent B → 用户编辑 → Check Agent → 用户点 TTS → 预览/交付/录制」。
- `public/row-player.html` 是播放页真身；`public/board-preview.html` 暂按兼容 shim 处理。
- 阶段二先做矩阵和引用证明，再决定拆分或删除。

### 已验证的边界：新验证了什么

- 仓库基线：`main @ 4aa6a73`，工作区干净，项目路径为 `G:\22222\workspace-ff9122222\2111`。
- 文本 BOM、零宽字符扫描结果为 0；未发现初始化级乱码证据。
- `npm run lint` 当前不可用，失败发生在 ESLint 命令入口，不代表源码 lint 结果。
- CodeGraph MCP 本轮两次返回 `Transport closed`；调用图结论已明确标注为回退扫描，不当作完整 AST 图。

### 当前代码状态：改了什么

- 只新增阶段一文档与记录，没有修改 `src/`、`server/`、`public/` 业务逻辑。
- 记录文件追加阶段一快照、工程日志、决策和架构图。

### 已知的坑：发现了什么坑

- `server/fishAudioHandler.js` 存在内置 provider credential 风险，需独立处理轮换与历史清理。
- `AgentBDirect.tsx` 约 3141 行，状态耦合高。
- Prisma 示例模型、历史服务端文件、兼容入口和运行时资源边界均未完成删除证明。
- 项目测试说明不完整，需阶段二建立最小可重复验证矩阵。

### 下一步接力棒：下轮要做什么

1. 建立 `AgentBDirect` 状态/事件/API 矩阵。
2. 追踪关键 API request/response contract。
3. 追踪 `src/lib/db.ts` 与 Prisma 使用链。
4. 为 `server/productionServer.js`、`public/board-preview.html` 做引用和入口证明。
5. 修复或明确 lint 运行入口后，再进入可验证施工。

## 运行验证快照（2026-10-27）

### 当前阶段：完成了什么

- 按项目 `bun.lock` 执行 `bun install --frozen-lockfile`，依赖安装完成：903 packages。
- 启动 `npm run dev` 成功，Next.js 16.1.3 已 Ready。

### 已验证的边界：新验证了什么

- `GET /api/health`：200，`status=healthy`，`service=qinghuabu-nextjs-dev`。
- `GET /`：200，返回工作台页面。
- `GET /board-preview`：200。
- `GET /row-player.html`：200。
- `GET /api/handoff`：200，返回现有 handoff 档案。
- `GET /api/deliverable`：200，返回现有交付档案。
- `/handoff/current`、`/deliverable/current` 直接路径返回 404；这是当前动态页面路径行为，不能替代 API 入口验证。

### 已知的坑：运行时新增观察

- Next.js 检测到父目录 `G:\22222\workspace-ff9122222\package-lock.json`，提示 workspace root 可能误判；项目自身使用 `bun.lock`。
- Node 26 输出 `module.register()` 弃用警告和 `localStorage` experimental warning；当前未阻断页面与 API。

### 下一步接力棒：下轮要做什么

- 保持开发服务运行，进入浏览器交互路径：上传/手填题目 → 识别 → handoff → Agent B。
- 继续区分 HTTP 冒烟证据与真实浏览器交互、真实 AI/TTS 证据。

## UI 交互整理快照（2026-10-27）

### 当前阶段：完成了什么

- 按截图标注整理 Agent B 工作台的操作层级。
- 空表隐藏顶部重复的「生成五字段」，中央只保留一个主入口。
- 有内容后保留「重新生成」，并将动作按内容、音频、演播与交付分组。
- 将「演播录制」改为「进入演播室」，将「生成交付单页」改为「交付与下载」。
- 交接三页签增加橙、绿、蓝分区底色和选中态。

### 已验证的边界：新验证了什么

- `bunx tsc --noEmit`：通过。
- `bunx eslint src/components/teaching/AgentBDirect.tsx`：通过。
- `GET /`：200。
- `GET /api/health`：200。
- 页面响应不含问号乱码片段。
- 本次修改只涉及 `AgentBDirect.tsx` 与 `AgentBDirect.css`。

### 当前代码状态：改了什么

- `src/components/teaching/AgentBDirect.tsx`：操作入口去重、文案修正、动作分组。
- `src/components/teaching/AgentBDirect.css`：页签识别色、按钮层级、操作组分隔线和窄屏降级。

### 已知的坑：发现了什么坑

- 当前还没有真实浏览器截图复核本次视觉结果；HTTP 与静态检查不能替代浏览器视觉验收。
- 当前工作区有此前用户操作产生的 `var/`、`public/pic/` 运行时文件，不把它们混入本次 UI 代码变更。

### 下一步接力棒：下轮要做什么

- 浏览器刷新工作台，确认空表和有表两种状态的按钮数量与文案。
- 点击三个交接页签，确认颜色区分不影响内容切换。
- 进入真实生成链后，再复核「进入演播室」和「交付与下载」是否符合用户预期。

## 纯文本题目识别修复快照（2026-10-27）

### 当前阶段：完成了什么

- 完成第 1 步「直接输入题文 → Agent A 识别 → 画布落位」链路排查。
- 修复纯文本请求的上游消息格式兼容性。
- 保留图片题多模态请求格式，文本题和图片题共用识别入口。

### 已确认的设计

- `Step1Entry` 负责输入状态和识别入口。
- `recognitionClient.js` 只调用本地 `/api/recognition/problem`。
- `recognitionHandler.js` 根据是否有图片选择消息格式：纯文本用 string content；含图片用 content 数组。
- 纯文本识别结果仍按 `imageKind=text_only` 处理，不贴原图。

### 已验证的边界

- 伪上游契约测试：纯文本 `messages[0].content` 为 string，包含用户题文；图片请求仍为数组，并含 `image_url`。
- 真实本地 API：纯文本请求返回 HTTP 200、`ok=true`、`problemType=word`、`imageKind=text_only`。
- `bunx tsc --noEmit`：通过。
- `bunx eslint src/components/teaching/Step1Entry.tsx`：通过。
- `git diff --check`：通过。
- 仍未宣称浏览器真实输入和画布视觉验收完成。

### 当前代码状态

- `server/recognitionHandler.js`：纯文本改用 string content，图片保留多模态数组。
- `src/components/teaching/Step1Entry.tsx`：识别请求使用裁剪后的文本和实际图片数据；按钮读取图片数据 ref 判断上传来源。
- 未修改 Agent B、TTS、交付链。

### 已知的坑

- 当前工作区包含此前用户操作生成的 `var/`、`public/pic/` 和交付资源，未清理。
- CodeGraph MCP 仍返回 `Transport closed`，本次调用图使用精确源码扫描替代。
- 浏览器扩展 hydration mismatch 仍需在干净浏览器中复测。

### 下一步接力棒

1. 夏夏刷新 `http://localhost:3000`。
2. 在第 1 步只输入一段纯文本题目。
3. 点击「识别并贴上画布」。
4. 核对请求成功、题干回填、画布显示、`imageKind=text_only`、可进入 handoff。
5. 再上传一张题目图片，确认图片识别未回归。

## Agent B 控制项减法快照（2026-10-27）

### 当前阶段：完成了什么

- 删除演播室标准栏重复的「板书字体」下拉。
- 删除「专注口播」「专注板书」两个布局预设入口。
- 保留「标准全景」和右侧逐列折叠控制。
- 保留字体状态、预览字体派生和交付字段；字体选择入口统一到后续预览页。

### 已验证的边界

- `bunx tsc --noEmit`：通过。
- `bunx eslint src/components/teaching/AgentBDirect.tsx`：通过。
- `git diff --check`：通过。
- `AgentBDirect` 中不再存在顶部字体下拉和两个专注布局按钮。
- `LAYOUT_PRESETS` 只保留标准全景映射。

### 当前代码状态

- `src/components/teaching/AgentBDirect.tsx`：删除重复字体控件和两个无必要布局入口；保留字体数据链。
- `src/components/teaching/AgentBDirect.css`：删除对应字体控件样式。
- `src/components/teaching/agentb/agentBShared.ts`：删除两个不可见布局预设映射。

### 下一步接力棒

- 夏夏刷新 Agent B 页面，确认顶部标准栏只保留画布规格和字号信息。
- 确认分列布局只显示「标准全景」，逐列折叠仍可用。
- 在后续预览页确认字体切换仍能写回交付档。

## AgentBDirect 运行时错误审计（2026-10-27）

### 当前阶段

- 已恢复 `src/components/teaching/AgentBDirect.tsx` 的非空源码。
- 已恢复 `export default function AgentBDirect(...)`。
- 已保留工作区已有的动作减法、字体入口减法和布局入口减法。

### 已验证边界

- 恢复前文件：0 行，仅 2 字节。
- 当前文件：2,888 行。
- `HEAD` 文件：2,992 行。
- `bunx eslint src/components/teaching/AgentBDirect.tsx`：通过。
- `git diff --check -- src/components/teaching/AgentBDirect.tsx`：通过。
- 当前文件仍含默认导出；不再是空模块。

### 未通过边界

- `bunx tsc --noEmit` 仍被其他工作区文件阻断：`board-rules.js:78`、`agentBShared.ts:114`、`ToolsCard.tsx:41`。
- `GET http://localhost:3000/` 当前仍返回 HTTP 500，因此未宣称页面恢复完成。

### 下一步接力棒

- 修复同一批处理造成的三个独立语法断裂，再做全量类型检查和浏览器复测。

## 横线动作移除与 AgentBDirect 恢复验收（2026-10-27）

### 当前阶段

- 阶段五：语法止血、动作白名单归一、启动验收。

### 已确认设计

- 板书动作唯一保留 `rough-notation`。
- `underline`、`circle` 是唯一动作。
- `rough-line`、旧 rough drawing 模块和相关 UI 分支已移除。
- 数学内容中的分数线、竖式横线、减号仍属于板书排版，不属于动作工具。

### 当前代码状态

- `AgentBDirect.tsx` 已恢复默认导出，保留既有 UI 减法。
- `boardToolCatalog.js` 版本为 `1.6.0`，工具目录只有 `rough-notation`。
- 未知工具返回 `{ ok: false }`。
- `deliverableStoreHandler.js` 先归一动作，再计算执行时间线。
- Check Agent、Agent B、时间轴、导出、播放器口径已收敛为 underline/circle。
- 删除无引用的 `src/board-tools/roughDrawingTool.js`。

### 已验证边界

- `bunx tsc --noEmit`：通过。
- 目标 TSX ESLint：通过。
- `node --check`：目录、时序、导出、代理自检文件通过。
- `git diff --check`：通过。
- `GET http://localhost:3000/`：HTTP 200，无运行时错误标记。
- `GET http://localhost:3000/api/health`：HTTP 200，`ok=true`。
- 工具烟测：目录为 `['rough-notation']`；rough-line 校验为 false；underline 校验为 true。
- `bun server/proxySelfCheck.js`：未完成，外部上游返回 HTTP 503，断言未得到模型响应；不是本地语法失败。

### 已知坑

- 浏览器扩展注入导致的 hydration mismatch 仍需用干净浏览器复测。
- `proxySelfCheck` 依赖真实上游 Key；当前 503 不能证明真实模型链路通过。
- `var/`、`public/pic/`、`public/audio-cache/` 和历史 board-result 未清理。

### 下一步接力棒

1. 夏夏刷新 `http://localhost:3000/`。
2. 输入纯文本题目，验证识别入口和 Agent B 进入链路。
3. 在 Agent B 生成一条 underline 和一条 circle，确认时间轴、播放器、导出一致。
4. 用无扩展浏览器复测 hydration console。


## 最终验收更新（2026-10-27）

- `AgentBDirect` 空模块已恢复；3 个同批语法断点已修复。
- 动作工具统一为 `rough-notation`，只允许 `underline`、`circle`。
- `rough-line` 执行分支、旧 rough drawing 模块、UI、提示词、Check Agent、时间轴、导出和播放器入口已收口。
- 数学板书中的横杆、分数线、竖式横线仍保留。
- 离线回归检查脚本：`scripts/test-action-whitelist.mjs`。
- 验证：`tsc`、目标 ESLint、JS 语法、离线 proxy self-check、动作回归、首页/健康接口、独立 Edge 浏览器挂载均通过。
- `proxySelfCheck` 中首个 HTTP 503 是测试模拟故障，重试路径已通过；不能替代真实用户 API 验证。
- 不触碰 `var/`、`public/pic/`、`public/audio-cache/`、历史 board-result。

## Agent B 顶部 UI 精简验收（2026-10-27）

- 当前阶段：阶段五，针对表格上方信息密度进行最小 UI 调整。
- 已确认设计：输入交接台默认展开，甲方直接查看处理结果；时间轴默认收起，待确认提示常显。空表只有中央生成入口；有内容时常显一键语音、演播录制。重新生成、数学口播优化、Check Agent 收入“更多操作”；归档与三种导出收入“交付与导出”。
- 当前代码状态：仅修改 AgentBDirect.tsx 和 AgentBDirect.css；去除重复标题标签和常驻呼吸动画，规格信息放回输入详情，讲课风格显示用户可理解的名称。生成状态按实际状态显示。
- 已验证边界：全量 TypeScript、组件 ESLint、CSS 解析、diff 空白检查；隔离 Edge 样例验证空表唯一生成入口、输入详情、菜单项目、时间轴、列折叠和恢复；1440/768/390 宽度操作栏在视口内，未捕获异常 0。AST 对比本轮改动前后的 68 个命名函数，函数体全部一致。
- 数据边界：测试样例仅注入隔离浏览器内存，handoff 读取由测试响应替代；实际业务 API 请求 0。未调用真实识别、生成、Check Agent、TTS、交付写入或清理。
- 已知限制：该轮验证证明 UI 与入口可用，不能代替真实模型、真实音频、真实录制交付验收；移动端原有宽表仍在表格区域内横向浏览。
- 证据：本机临时目录 agentb-ui-20261027 下 browser-proof.json、empty-desktop.png、table-1440.png、table-768.png、table-390.png。CodeGraph 当前 transport closed，使用已定位源码回退；Project Memory 写入工具未暴露，事件落入现有记录文件。
- 接力棒：夏夏刷新本地 Agent B，按真实改稿流程判断视觉层级；需要真实生成或语音时继续由用户点击触发。

- 收尾补证：首页与健康接口 HTTP 200；四个 project 缓存键均无现存条目，无需失效；UI 两文件相对本轮开始净减少 153 行，新增依赖 0。

## 输入交接台展示修订（2026-10-27，D24）

- 当前状态：进入 Agent B 时默认展开输入交接台，甲方直接看到题目、分析与参数；手动收起入口保留。
- 当前代码：只将 AgentBDirect.tsx 的 handoffDetailsExpanded 初始值从 false 改为 true。
- 验证：TypeScript、目标 ESLint、隔离浏览器默认可见及收起/再次展开检查通过；未捕获异常 0，实际业务 API 请求 0。
- 接力棒：夏夏刷新 Agent B 复核展示内容；时间轴与操作菜单沿用上一轮设计。
## Agent B 表格布局验收（2026-10-27，D25）

- 当前阶段：表格内部 UI 调整完成，等待夏夏用真实题目复核视觉舒适度。
- 已确认设计：固定表格布局；窄列固定宽，口播与板书均分剩余空间；输入交接台默认展开继续有效。
- 当前代码：仅调整 AgentBDirect.tsx 与 AgentBDirect.css 的展示；低频音频及行操作进入菜单，移除无音频空心圆；新增依赖 0。
- 已验证边界：TypeScript、目标 ESLint、CSS 解析、差异检查通过。68 个命名业务函数体保持一致；样例验证菜单、增行、环节切换、键盘编辑、添加动作及列折叠恢复。
- 视口：1440、1280、768、390；整页无横向溢出，窄屏表格内部滚动；表头 46px，口播 15px，板书 20px；未捕获异常 0，实际业务 API 请求 0。
- 已知边界：样例未验证真实模型、TTS、录制和交付。表格列宽冲突记为 KI-018，已在 UI 层处理。
- 下一步：刷新 Agent B，用当前题目逐行检查阅读与编辑体验。
- 证据：%TEMP%/agentb-table-ui-20261027/browser-proof.json、browser-smoke.mjs、table-desktop.png；变更树见实时架构图。
## 输入交接台概览与页签验收（2026-10-27，D26）

- 当前阶段：截图标注的摘要松散与页签切换不明显已调整，待夏夏复核真实题目。
- 已确认设计：摘要用紧凑浅底分行呈现题目、分区、知识参考、年级和画布规格；去掉重复画布标签与内部运行说明；三个页签常有浅色填充，选中深色，键盘焦点可见。输入交接台继续默认展开。
- 当前代码：AgentBDirect.tsx 调整展示结构与页签名称，AgentBDirect.css 收口概览和页签样式；68 个命名业务函数体一致，新增依赖 0。
- 已验证边界：TypeScript、目标 ESLint、CSS 解析、差异检查与四档样例浏览器通过；三页签点击、键盘切换、焦点、收起再展开正常，整页无横向溢出。未捕获异常 0，实际业务 API 请求 0。
- 当前边界：本轮验证 UI 样例，未调用真实模型、TTS、录制、交付。运行产物与历史目录未清理。
- 证据与接力棒：%TEMP%/agentb-handoff-ui-20261027/browser-proof.json、handoff-1440.png 及其余尺寸截图；刷新 Agent B 复核标注位置。
- 窄屏参数表：小于640px时内部横向滚动，保留可读列宽；390px下三页签参数表滚动检查通过。

## 原题印刷区独立字体验收（2026-10-27，D27）

- 当前阶段：题目区字体规则止血完成。原题印刷区固定 Microsoft YaHei（微软雅黑）30px；分析、解答、总结继续各自手写体规则，不能合并为同一字体域。
- 根因：重新排版会从题目30px减去图片偏移和随机档位；旧 topicLayout.question、blocks.fontSize、canvasParams.fontSize.question.px 又可覆盖。服务端 uiSettings 展开顺序也容许旧 questionFontSize 覆写；UI和Markdown曾展示旧值。
- 当前代码：独立公共常量、Step1排版、布局规划、BoardContentLayer渲染/保存、RealBoardPreview入口、Agent B参数显示、播放器镜像、提示词/Check及服务端/Markdown导出对齐。stage=题目仅为口播阶段，不把整行board内容改成印刷体。
- 已验证边界：类型、目标lint、语法及diff检查通过；固定字体回归覆盖旧字号、三种布局、重新排版、旧分块、三种手写体选择及内存导出。播放器/离线模板48组输入与144项板书字体字号颜色检查通过；动作白名单回归通过，磁盘业务写入0。
- 浏览器：纯文本落位及连续3次重排、含96/80/72旧字号的预览、三种手写体切换均通过。CDP报告实际字体 Microsoft YaHei，按设计画布归一字号30px；未捕获异常0，实际业务API请求0。
- 已知边界：缩小预览随整画布同比缩放。上传原图和历史已栅格化截图中的像素不改写，需要重新落位/截图才会反映新规则；历史产物未清理。真实模型/TTS/录制未调用。
- 接力棒与证据：刷新后重新落位当前题目，确认题目印刷区与手写三区独立；%TEMP%/question-font-20261027/browser-proof.json、preview-question-and-handwriting.png。回归：bun scripts/test-question-font.mjs、node scripts/test-question-font-player.mjs。
## Check Agent 常显入口（2026-10-27，D28）

- 已完成：Check Agent 内容检查从更多操作移至五字段执行表顶部，空表也可见但禁用；生成中禁用、检查中显示loading。
- 代码：AgentBDirect.tsx仅移动入口，原checkRows与结果处理函数未改；新增依赖0。
- 验证：类型、目标lint、68个命名函数体一致性、差异检查通过；1440/768/390样例浏览器确认唯一常显入口、空表禁用、有稿可用、点击后结果弹窗正常，整页无横向溢出。未捕获异常0，实际业务API请求0。
- 边界：浏览器API被隔离，检查结果来自既有本地回退；不证明真实Check模型可用。下一步：夏夏刷新后直接使用顶部按钮。
- 证据：%TEMP%/agentb-check-button-20261027/browser-proof.json、check-button-1440.png。
## 表格自适应与浅底纹验收（2026-10-27，D29）

- 当前阶段：列宽改为auto，口播/板书展开时minWidth各300px；最小总宽从各列实际要求计算，不再固定1100px。桌面随容器扩展，窄屏表内滚动，折叠时最小宽同步降低。
- 当前代码：AgentBDirect.tsx使用现有Table.minWidth；AgentBDirect.css增加浅绿/暖白斑马、淡列分隔线与输入区域常驻细边框。新增依赖0，68个命名业务函数体未变。
- 验证：类型、目标lint、CSS、diff检查通过；1440/1280/768/390样例下正文列不小于300px，表宽分别1338/1178/918/918px，全部折叠为434px；整页无横向溢出。
- 交互：音频菜单、行操作、增行、切换环节、键盘编辑、添加动作、列折叠恢复通过；Check Agent顶部唯一入口保留。异常0，实际业务API请求0。
- 接力棒：刷新复核底纹轻重和真实长稿阅读；真实模型/TTS/交付未调用，历史产物未清理。证据%TEMP%/agentb-adaptive-table-20261027/browser-proof.json、table-desktop.png。
## 演播页行间停顿验收（2026-10-27，D30）

- 当前阶段：仅在public/row-player.html增加行间1秒停顿；当前音频完整结束后才计时，停顿保留当前板书，末行无额外停顿。
- 当前代码：复用GAP与既有虚拟钟/seekTo，无定时器、新配置或依赖；总时长包含行间停顿。暂停冻结、继续保留剩余停顿，拖到停顿内不重播上一句。
- 验证：新增回归先复现4000ms缺少行间停顿，修改后总长5000ms通过；音频/无声行、暂停续播、拖动、重载、末行及重播检查通过。真实Edge解码3个300ms本地WAV，两次停顿1015ms和1013.6ms，总长2900ms，异常0、API请求0。
- 回归：node scripts/test-row-player-gap.mjs、node scripts/test-question-font-player.mjs、bun scripts/test-action-whitelist.mjs通过；播放器/离线模板字体48组与144项板书检查通过。
- 接力棒：刷新演播页试听真实讲稿的1秒节奏。真实TTS生成和录制未调用；历史固化HTML需重新生成才含新模板。证据%TEMP%/row-player-gap-20261027/browser-proof.json。

## 2026-10-29 · 版本优点吸收与提示词清理（D31）

- 当前阶段：完成 xiu / 2111 当前工作树业务比较，在2111选择吸收已确认的改进；未合并整仓，xiu作为参考副本未改业务源码。
- 已确认设计：提示词只保留教学目标、输入含义、输出合同与必要约束；示例保留。默认Agent B由19,230字符降到7,652字符（约60%），Check由7,791降到3,669字符（约53%）；默认完整JSON、动作样例、风格附录、李永乐六套JSON逐字保留。工程日期/Task标签退出模型运行正文。
- 当前代码：中点乘号与分数语义、口播转换、播放器镜像、交付字体路由；持久行ID、Check列表键、菜单重播；改稿清理旧音频、异步配音按行ID与口播绑定；Check教学审计覆盖本地快速/网络失败回退。
- 已验证：新增数学、行ID/音频竞态、Check教学、字体路由、提示词示例保留回归通过；既有题目字体、播放器/离线字体、动作白名单、每行1秒停顿回归通过。验证使用实际源码函数、VM隔离与网络模拟，未发真实业务请求。
- 全量类型边界：tsc --noEmit --incremental false完成，报src/lib/db.ts:1，@prisma/client未导出PrismaClient；本轮未修改DB/依赖，不声称全量构建或类型通过。
- 已知待办：两版共有缓存键截断/所选风格摘要缺口仍开放；xiu实验题库含缺图占位且有重复实现，本轮不迁移。真实模型、Check、TTS、浏览器连续编辑、录制未验证。历史已固化HTML须重新生成。
- 下一步接力：夏夏刷新2111，先实际试连续编辑、改稿后配音，再用真实题目验证新提示词讲解效果。优点清单和施工前证据见外层2111与xiu业务流版本对比-20261029.md；具体变更树见架构图。

## 2026-10-29 · 核心保留交叉巡检（D32）

- 当前阶段：两位只读审查者分别核对教学语义与运行链路，主审重跑回归并修复确认项；发现两处本轮退化：读题约束弱化、带数字系数代数分数口播遗漏。
- 当前代码：默认提示词补回读题不讲解或报答案、空板书、按朗读顺序下划线标1—3处条件；原小数样例保留，明确成品逐位读；分数支持2x/3及小数系数。默认提示词现为7,716字符，先前7,652是巡检补回前数值。
- 已验证：新增教学语义断言及代数分数用例先失败后通过；九组回归和本轮三份源码ESLint通过。18份改动源码无既有导出缺失；首页、Step1、表格CSS、生成/Check服务端与离线模板相对HEAD未改。
- 核心保留：四环、分年级、公式唤回和归题、独立开收场、四列合同与示例、动作/题目字体规则、改稿音频失效和异步行绑定、演播1秒停顿。Check异步修改保护经审查者28个真实函数用例未复现旧结果覆盖。
- 验证边界：提示词约束测试不证明真实模型服从；函数/VM/网络模拟不证明浏览器、真实Check/TTS或录制。既有缓存摘要KI-023、Prisma生成客户端KI-024仍开放；本轮未重新跑全量tsc或build。
- 接力棒：用真实题目检查读题阶段不提前报答案、关键条件标记及真实讲解；缓存与Prisma另行处理。详细证据见ENGINEERING_LOG条目32、KI-025与架构图。

- 独立复核补充：数学修复经三个实际ASR入口42项断言与4项边界通过；新增登记既有KI-026（未知数后的加减号未转中文），仍开放。

## 2026-10-29 · 口播文稿 Markdown 导出入口前置（D34）

- 当前阶段：完成 Agent B 口播文稿 Markdown 导出入口可见性修复。
- 已确认设计：五字段执行表生成后，顶部操作栏直接显示“口播文稿 MD”；按钮复用既有 `exportSpeech`。交付下拉仅保留交付单页、画布分镜表 MD、完整规格 JSON。
- 当前代码状态：`src/components/teaching/AgentBDirect.tsx` 新增一个常显下载按钮，删除下拉中的重复口播入口；导出内容、函数参数、依赖未改。
- 已验证边界：目标 ESLint 退出0；静态入口检查通过；行ID/音频竞态回归通过。未做浏览器实际点击、下载文件名与内容人工验收。
- 已知的坑：按钮只在五字段执行表有行时显示；空表仍先生成执行表。真实下载仍需浏览器验收。
- 下一步接力棒：刷新 Agent B，生成执行表后点击顶部“口播文稿 MD”，确认浏览器下载文件及 Markdown 内容。


## 2026-10-29 ? 生成物清理与业务参数审计（D35）

- 当前阶段：完成可再生缓存清理、清理路径修正、交付实体恢复与业务链路参数审计。
- 已确认设计：真实存储位于 `var/handoff` 与 `var/deliverable`；清理器必须解引当前指针和资产引用。
- 当前代码状态：`server/cleanupHandler.js` 改为读取真实存储并清理过期 handoff；新增 `scripts/test-cleanup-contract.mjs`；从 `current.html` 恢复了缺失的 deliverable JSON/HTML 实体。
- 已清理：93个旧生成文件，释放 8.16 MB；删除 `.next`、`dev.log`、`tsconfig.tsbuildinfo` 本机可再生缓存。
- 已验证边界：清理契约回归、行ID/音频回归、目标 ESLint 通过；当前 deliverable 实体可被 API 读取。
- 业务审计待处：`rowGapMs` 与演播页固定 1 秒间隔仍未完全收口；Check 返回仍按数组索引合并；当前题图资源缺失。
- 下一步接力棒：先修演播 gap 单一真源和 Check row identity，再重新生成题图快照。

## 2026-10-29 · 清理与参数口径收口（D36）

- 当前阶段：完成生成垃圾清理、存档断链恢复、行间停顿口径归一、试听播放门修复。
- 已确认设计：
rowGapMs 统一由 canvasParams.rowGapMs 进入交付物 uiSettings.rowGapMs；演播页读取该值，默认 1000ms。所有行保留思考停顿，末行不计尾部停顿。
- 当前代码：timing.js、AgentBDirect.tsx、public/row-player.html 三处使用同一停顿规则；seekTo 不再绕过 canplaythrough 直接播放；清理器使用真实 ar/handoff 与 ar/deliverable 指针。
- 已验证：test-cleanup-contract、test-row-player-gap、test-row-uid-stability、test-math-consistency、test-prompt-cleanliness、git diff --check、
node --check server/cleanupHandler.js 通过。
- 已知边界：Check 回写仍需按 _rowUid 合并；当前题图仍缺失；真实模型、真实 TTS、浏览器连续操作与录制未验收。
- 下一步接力：重新生成当前题图快照；随后单独处理 Check identity 合并，不扩大清理范围。




**已完成（2026-12-01 复核：原「还没完成」清单七项全部落地，勿再当待办）**
1. 提示词整理归一：AGENT_B_CONTRACT 契约化重组（条目 58/70），哨兵 test-prompt-cleanliness 锁哈希
2. 循序渐进不跳步：铁律 1（基座版/技能版/checkagent 三处同口径）
3. 一步一 row：铁律 2（一句一行，board.content 单行）
4. 分析区公式落板：铁律 3（条件/公式/列式三件）
5. 禁故意讲错：铁律 4（KI-041 归一 + 2026-10-31 强化「不得假装口误」）
6. CheckAgent 补充提示（未收录读法多留心）：check-agent/prompt.js 已置入
7. 读题锚定（按原题原文读、不改大小写/阿拉伯数字，保下划线画圈锚定）：两份提示词已置入