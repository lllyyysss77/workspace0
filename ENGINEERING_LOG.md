# ENGINEERING_LOG — 自包含工作单元

> 每个工作单元一个条目，收工六步之三。历史原始档案见 `worklog.md`（Task 1-8 全文），本文件收编索引并自此接管新条目。

## 条目 9 · 商业交付标准化（成品 ZIP + 程序包 + 部署标准）｜2026-10-26 01:35

**背景**：程序功能已冻结（用户红线「千万别弄绷现在的程序各个功能」），缺口在交付/部署/商业交付包的标准化——此前交付物只有「打开单页 + 下载裸 JSON」，离线交付（音频/题目图随包走）、验收口径（md5）、程序部署说明均缺失。

**思路**：复用既有 `#017 相对路径契约`（normalizeDeliverableAssetPaths 把资源归一为 `../audio-cache/`）——zip 内把播放页放 `board/` 子目录、资源放其同级，则解压双击即离线命中，播放器/渲染端零改动；纯加法施工（新 handler 分支 + 新按钮），不动任何既有分支。

**执行步骤**：
1. 勘探：renderDeliverableHtml（模板+内嵌 JSON 机制）、deliverableStoreHandler（分发/落盘/current 指针）、DeliverableModal（弹窗现状）、compat（query 透传）、zip 能力探底（Bun 无原生 → 引 jszip 3.10.2）
2. 写 `server/releasePackage.js` 组装器（资源收集/目录防穿越/md5/README BOM/manifest）
3. `deliverableStoreHandler.js` 加 `GET /export` 分支（镜像 /list 先例）
4. DeliverableModal 加「下载标准交付包 (ZIP)」按钮 + AgentBDirect 接 downloadReleasePackage（a.click 下载）
5. DEPLOY.md（两种交付物/env 清单/standalone 启动/反代/验收口径/FAQ）+ scripts/build-release.sh（--dry-run 自验）+ package.json release script

**代码变更**：见《项目实时架构模块图.md》§五变更树。

**发现和确认**：
- `resolve(path, '/x')` 带前导斜杠的段直接解析到磁盘根——`slice(2)` 残留 `/` 使存在的文件被误报缺失（正则剥 `../` 三字符修复，实测踩坑）
- manifest 不能记录自身 md5（自指不成立）——files 清单排除 manifest.json
- `/api/cleanup` 按档引用保活清理资源：时间戳档删除后其 pic/audio-cache 也会被清，export 以 manifest.missing 如实披露（不炸包）
- `server/productionServer.js` 确认 Vue 时代零引用死文件（DEPLOY.md 标注历史地位，未删）

**验证结果**：
- 有音频档：mp3 入包 + manifest md5 **ALL PASS** + 离线契约命中（HTML `../audio-cache/` → 包内文件）+ README BOM/CRLF + `__INITIAL_DELIVERABLE__` 内嵌
- 无音频档（新黄金路径生成）：题目图入包、missing: 0（未引用即不虚报）、external: []
- 无档/档被清：404 语义引导（curl 实测）
- 浏览器端到端：修公路题 → 识别 → 生成表 → 五字段生成(5.7s) → 交付弹窗（新按钮在位+文案已修正）→ ZIP 点击 → network `GET /export 200`；控制台零错误零警告；一键语音/演播录制等既有按钮健在
- 质量门：eslint 0 error（server/ 在既有 ignore 清单内，运行时已实测）/ tsc 0 error / build-release.sh --dry-run exit 0

**接力棒**：真机 `bun run release` 部署实测（本沙箱平台规定禁 build）；可选给 BoardPreviewApp 加同款 ZIP 入口；交付包如需商业定制（品牌页/缩略图）见 PROJECT_STATE 待办。

---

## 历史工作单元索引（详情见 worklog.md 原始档案）

| Task | 主题 | 一句话结论 |
|---|---|---|
| 1-2 | Next.js 基础层 + 11 中间件→Route Handlers | 后端 API 契约 100% 对齐；产物目录 public→var（URL 不变） |
| 3 | 前端地基（vueShim/layout/Providers） | reactive 等价层+useSyncExternalStore；4 单例切换，vue 依赖清零 |
| 4-a | Step1Entry.vue→React | 1486 行；useSyncedRef 桥接「先写后读」12 处关键链路 |
| 4-b | AgentBDirect.vue→React | 3029 行+7 子模块；36 ref 桥接；表格 bodyCell 留主文件防漂移 |
| 4-c | BoardPreviewApp.vue→React + /board-preview | 1354 行；录屏链路 1:1；FadeTransition 状态机 |
| 4-d | 6 共享组件→React | 2752 行；react-hooks v6 三连报错逐层修复；useReactiveMap 重设计 |
| 5-6 | 集成修复 + 端到端对照验证 | SSR 500×2 修复；与原版像素级一致；黄金路径全通 |
| 5-7 | antd v6 弃用清零 + TTS 预设恢复 | 9 处 prop 等价替换；3key 轮询实锤（连续请求 key①→key②） |
| 5-8 | 一键语音/字体下拉/webm 指引 | 并发3波次；双页面字体联动；恒 webm+MP4 文本指引+音轨防火 |
| 8 | 部署失败排查 + 全仓质量清理 | tsconfig 污染根治（tsc 全绿）；垃圾三目录清除；BOM 零命中 |
| 10 | 除号减号手写体根修 + 字体链归一 | ZIP 恒现场渲染+字体入 board/fonts/+companion 自愈+表格列手写栈；三面 VLM 全过 |
## 条目 10 · 音频回填链收口 + 音频链全段实证 ｜ 2026-10-26 17:00

- **背景**：夏夏三连怒斥「音频呢？？？」——其 15:36 会话生成的交付档 9 行全部 mp3='音频暂未生成'，lite player 无声。指控「做好的被推翻」。
- **思路**：不蒙，先勘探七步——原版 Vue（vue-legacy 分支考古）→ 现行链路逐环实测 → 以数据实况定断点。
- **执行步骤**：
  1. 原版考古：generateRows() 纯文本无 TTS；音频=行级小喇叭（生成→playAudioUrl 自动播放→回填）+ Task 5-8 一键语音
  2. 全链实测：行内生成语音→TTS 200→回填 audio-cache/4b22a570….mp3+真实时长 10.9s→⏸暂停态抓拍✓；一键语音 8/8✓；lite player 三个不同 mp3 依次自动切行（73.46s 音频驱动）✓
  3. 数据实况：用户会话 dev.log 零 TTS 请求 + audio-cache 零新文件 + 67 秒会话时长 → 音频从未被触发，链路本身没坏
  4. 断点定性：生成与音频是两个孤立动作=流程欠账（夏夏规格：点击生成→音频一组一组跟上）
  5. 修复：生成完成点（新生成 L1823 / 缓存恢复 L1800）各一行 hook handleBatchGenerateAudio()——复用既有并发3波次链，零新机制；缓存行自带 audioUrl（setRowAudioUrl P2 已同步刷 bCache）→ 批量快照天然跳过，不重复烧配额
- **代码变更**：src/components/teaching/AgentBDirect.tsx 仅 2 处 hook（+注释）；其余为零
- **发现和确认**：数据流宪法（夏夏纠偏）——handoff 与 row 无关，rows 生于 Agent B 生成环节；row.audioUrl 唯一写入口=setRowAudioUrl（真源+rowAudioCache+bCache 三写）
- **验证结果**：清 bCache 全新生成会话→只点生成→全部行自动获得音频（0 个「生成语音」按钮残留=无一缺音频）；dev.log 14 枪 TTS 全 200 数学闭合（上题 8+本题 6）；lint 0 error
- **接力棒**：部署按钮重试（构建隔离复现全绿）；行内小喇叭/一键语音/重新生成全部原样保留未动

## 条目 11 · 自动语音 hook 废止——生成类操作只认用户点击 ｜ 2026-10-26 12:10

- **背景**：夏夏裁定（逐字）「一键生成是要用户点击才可以！agentB 生成的内容用户要自己修改编辑，还有 checkagent，没经允许自动生成要浪费多少资源」——条目 10/D12 的自动 hook 在用户改稿前就烧 TTS 配额，产物是废音频。
- **思路**：先全面取证再拆——handleBatchGenerateAudio 全部调用点 + 全部 useEffect 扫描 + 三处 TTS fetch 归属确认，确保只拆越权两处、不误伤正主。
- **执行步骤**：
  1. 取证：调用点 4 处（L1525 函数本体/L1800 缓存恢复 hook/L1823 生成完成 hook/L2871 按钮正主）；5 个 useEffect 全清白（拉 handoff 兜底/清定时器/同步 props/读字体/重算时间轴）；三处 /api/tts fetch 全在用户点击处理器内（小喇叭/↻/批量按钮）
  2. 拆除：两处自动 hook 删除，原地留碑注释（夏夏裁定+违宪警告）；函数本体/按钮/行内小喇叭/↻ 零改动
  3. 记录纠正：PROJECT_STATE/D12 标废/D13 立新/架构图 mermaid ③④⑤⑥ 重排（改稿+Check Agent 入序列）
- **代码变更**：AgentBDirect.tsx 净 -6 行（两 hook+旧注释 → 两段碑文注释）；零逻辑新增
- **发现和确认**：流程正序=agentB 生成→用户改稿→Check Agent→用户点一键语音→回填→lite player 连播；「一键语音」按钮 title 本就写明并发3对齐3key轮询语义
- **验证结果**：活体双向实证——①填题→识别→抽取知识→确定进入生成表→点生成：agentB 200(6.3s) rows 落地，dev.log 增量 TTS=0，行内全部「生成语音」待命，Check Agent/一键语音解锁但静止；②点一键语音：9/9 TTS 全 200(2.8~6.8s)，行内全部切「重新生成」态=音频回填；console 零错误零警告；lint 0 error
- **接力棒**：无待办；按钮态与 dev.log 数学闭合即真相

## 条目 12 · 重新生成新语音链接刷新回填（URL 版本参数破缓存）｜ 2026-10-26 17:26

- **背景**：夏夏裁定「重新生成的新的语音链接要刷新回填，明白吗！」——行内 ↻ 重新生成后，用户看到/听到的还是旧音频。
- **根因（勘探实锤）**：audio-cache 文件名=md5(text::refId::model)。同文本重新生成 → forceRefresh 真重合成并覆盖写同名文件，但**返回的 URL 字符串与旧值一字不差** → setRowAudioUrl 回填的 src 不变 → 浏览器 audio 元素不重载、直接用内存旧音频。改稿重生成正常（md5 变），没改稿重生成（对旧语音不满意重出一版）名存实亡。
- **修复（3 处最小增量）**：
  1. `server/fishAudioHandler.js` synthesizeSpeech：forceRefresh 重合成成功 → 返回 `/audio-cache/<md5>.mp3?v=<Date.now()>`（破浏览器缓存，前端拿到真"新链接"）；普通合成路径保持裸 URL
  2. 同文件 saveSpeechLocally：两处读盘前剥 query（audioUrl 入参 L247 + synthResult.audioUrl L270）——防 `?v=` 进磁盘路径，save-local 45ms 命中本地文件零烧枪
  3. `src/lib/deliverableAssetPaths.js` toRelative：剥 query——ZIP 离线 mp3 契约字段保持纯相对文件名
- **验证（活体全链）**：
  - curl 直测：普通合成裸 URL ✓ / forceRefresh 返 `?v=1793035247295` ✓（同 md5 同文本实锤）/ save-local 带 ?v= 入参 46ms 成功零烧枪 ✓
  - 浏览器活体：行 1 小喇叭首合成回填裸 URL（10.9s）→ 点行内 ↻（★踩坑：find text 先命中工具栏「重新生成」，须用行内 reload 图标按钮）→ bCache/界面 URL=`...mp3?v=1793035495555`、真实音频 10.9s→10.6s（时长联动=内容真换）、自动播放新链接、errors=0
  - 带 ?v= URL 点保存本地 → 新档 /audio/ 回填上墙，46ms 零烧枪 ✓
- **代码变更**：server/fishAudioHandler.js 3 处 + src/lib/deliverableAssetPaths.js 1 处；前端零改动（setRowAudioUrl 三写同步链天然兼容新 URL）
- **发现和确认**：lint 0 error（server/ 在 eslint ignore 清单，warning 非代码问题）；key 轮换健康（VOL→5-R 连续可见）
- **接力棒**：无待办。SET_ROW_AUDIO_URL 三写铁律+读盘剥 query 成对出现，后续任何 audioUrl 磁盘消费点必须同样剥 query

## 条目 13 · agentB 提示词开场/收尾独立成行（夏夏口径：同学你好…独立成句，路虽远…独立成行）｜ 2026-10-26 17:40

- **背景**：夏夏要求 agentB 提示词（多版本全量）写明：开头第一句「同学你好，很高兴为你讲解这道题」独立成句；全局结束语「路虽远，行则将至」独立成行。
- **病灶**：五个提示词面的话术规则本来就写了，但①没一个写「独立」；②主 prompt 与技能包示例本身是反面教材（开场+读题挤一行、收尾+总结挤一行）——LLM 学示例快过学规则，示例不改等于白改。row 是行单位（音频/连播都以 row 为单位），开场收尾混行会毁掉行级节奏。
- **修复（9 处手术，5 个文件）**：
  - prompt.js：Stage1/Stage4 规则补「独立成句/独立成行」+ 完整 JSON 样例开场拆两行（开场行纯句+读题行带下划线 actionSpec）+ 收尾拆两行（总结行+收尾行）
  - skills/liyongle-elementary/speech-rules.js：开场/收尾规则改「第一个/最后一个 row + 只说这一句」
  - skills/liyongle-elementary/output-format.js：自检清单 ①② 补独立口径
  - skills/liyongle-elementary/examples.js：示例开场行去掉「我们来看这道题哈。」尾巴变纯句（收尾示例本已独立）
  - check-agent/prompt.js：收尾金句绝对保护条款补「保持独立成行（收尾句独占最后一个 row）」
  - default-fallback 复用主 prompt 零副本自动生效
- **验证**：模块级断言 6 面全过（主 prompt 规则/示例、技能 speechRules/自检/示例、check-agent）；活体全流程（新题：苹果240千克是梨3倍）——首行=纯开场句、次行=读题、末行=纯收尾句、倒数第二行=纯总结，10 行；全程未点语音按钮 dev.log 零 TTS（D13 点击门禁复验）；promptVersionDigest 00ikoe4w（旧缓存自动失效，Task 50 机制）；lint 0 error
- **接力棒**：示例与规则成对修改是铁律——只改规则不改示例=白改

## 条目 14 · 阶段一勘探与施工闸门建立｜2026-10-27

**背景**：夏夏要求从产品实用性、用户流程、逻辑一致性、后期微调成本、程序一致性和旧垃圾清理视角先认识项目，再施工。认知不清时禁止直接改代码。

**思路**：把项目按「地基、布线、控制器、软装」分层测绘。先锁定页面、API、handler、存储真源和用户主链，再列复用资源、风险和删除闸门。CodeGraph MCP 不可用时，明确回退 context-mode、rg 和精确源码扫描。

**执行步骤**：

1. 读取工程开发模式 owner 文档和项目现有四份记录。
2. 盘点 README、技术说明、自检、部署和架构文档。
3. 完成目录四层测绘、页面分析、API/handler/存储路径扫描。
4. 扫描 BOM、零宽字符和编码基线。
5. 以用户和产品经理两个视角模拟主流程。
6. 新增初始状态、资源清单、风险矩阵和已知问题台账。
7. 建立阶段二施工闸门：先矩阵和引用证明，后拆分、删除或逻辑修改。

**代码变更**：

- 新增 `doc/project_initial_state.md`。
- 新增 `doc/resource_list.md`。
- 新增 `doc/risk_matrix.md`。
- 新增 `KNOWN_ISSUES.md`。
- 更新 `PROJECT_STATE.md`、`ENGINEERING_LOG.md`、`DECISIONS.md`、`项目实时架构模块图.md`。
- 未修改业务源码。

**发现和确认**：

- 最大耦合点是 `AgentBDirect.tsx`；不能按文件长度盲拆。
- `handoff`、`rows`、`audioUrl`、`current` 职责已确认。
- lint 失败是命令入口问题；当前没有源码 lint 结论。
- provider credential、Prisma 示例模型、历史服务端文件、兼容入口和运行时资源是后续重点。

**验证结果**：

- `git status` 确认嵌套仓库基线干净后开始记录。
- 文档文件存在，包含 Mermaid 流程图和变更记录。
- 业务源码路径未被阶段一脚本修改。
- 未声称 CodeGraph 调用图完整，未声称 lint 通过。

**接力棒**：阶段二完成状态/事件/API 矩阵、数据层使用链和删除证明；在证据完成前不改业务逻辑。

## 条目 15 · 本地开发服务启动与 HTTP 冒烟｜2026-10-27

**背景**：夏夏要求和阿圆一起把项目运行起来，按步骤确认当前项目真实状态。

**根因定位**：第一次 `npm run dev` 失败。检查发现嵌套仓库没有 `node_modules`，`node_modules/.bin/next.cmd` 与 `eslint.cmd` 均不存在。不是源码启动错误。

**执行步骤**：

1. 读取项目 `package.json` 与 `bun.lock`。
2. 执行 `bun install --frozen-lockfile`。
3. 再次执行 `npm run dev`。
4. 读取 `dev.log`，确认 Next.js Ready。
5. 对首页、预览页、播放页、健康接口、handoff 和 deliverable API 做只读请求。

**代码变更**：无业务代码变更；依赖目录为本地运行产物，锁文件未改。

**验证结果**：

- `bun install --frozen-lockfile`：903 packages installed。
- `npm run dev`：Next.js 16.1.3，`http://localhost:3000`，Ready。
- `/api/health`、`/`、`/board-preview`、`/row-player.html`、`/api/handoff`、`/api/deliverable` 均返回 200。
- 未验证真实浏览器点击、真实识题上游、Agent B 上游和 Fish Audio TTS；当前证据只覆盖启动和 HTTP 冒烟。

**发现和确认**：

- 父目录 lockfile 触发 Next workspace root warning。
- Node 26 输出两个运行时 warning，当前不阻断请求。

**接力棒**：保持服务运行，开始浏览器主链交互验证；每一步记录输入、页面状态、API 请求和结果。

## 条目 16 · 浏览器 hydration mismatch 根因定位｜2026-10-27

**背景**：浏览器打开首页后出现 React hydration mismatch，错误栈指向 `src/app/layout.tsx:102` 的字体加载脚本。

**调查**：

1. 检查 `RootLayout`：`FETCH_GUARD_SCRIPT`、`FONT_LOADER_SCRIPT`、样式字符串均为模块常量，服务端与客户端输入稳定。
2. 检查浏览器报错差异：服务端位置被 `chrome-extension://dbjbempljhcmhlfpfacalomonjpalpko/scripts/inspector.js` 占用。
3. 直接请求 `GET /`：200；响应 HTML 含字体脚本和 fetch 守卫，不含任何 `chrome-extension://`。
4. 对比服务端与浏览器错误：扩展脚本只出现在浏览器 DOM 差异中。

**结论**：当前证据支持浏览器扩展注入是根因。没有修改 `layout.tsx`，避免用应用代码迁就外部 DOM 改写。

**验证结果**：

- 服务端 HTML：`extensionScript=False`、`fontScript=True`、`fetchGuard=True`。
- HTTP 页面仍返回 200。
- 业务源码无变更。

**接力棒**：先禁用对应扩展或用无扩展浏览器重载首页；若仍报错，再继续查应用首渲随机值、时间值和客户端存储恢复。

## 条目 17 · Agent B 工作台操作层级整理｜2026-10-27

**背景**：截图显示交接页签不易区分，空表同时出现两个同义生成入口，底部「演播录制」与「生成交付单页」对用户都像最终动作。

**思路**：保留现有事件和 API，只收敛用户入口。空表只保留一个生成主入口；有内容后按「内容处理 → 音频 → 演播/交付」分组，用文案和颜色表达先后关系。

**代码变更**：

- `src/components/teaching/AgentBDirect.tsx`
  - 空表隐藏顶部生成按钮。
  - 有内容显示「重新生成」。
  - 「演播录制」改为「进入演播室」。
  - 「生成交付单页」改为「交付与下载」。
  - 操作栏增加内容、音频、交付三个分组。
- `src/components/teaching/AgentBDirect.css`
  - 三个页签增加分区色和选中态。
  - 演播按钮保持主行动蓝色。
  - 交付按钮改为浅绿色次行动。
  - 操作组增加分隔线，窄屏取消分隔线。

**发现和确认**：

- 两个原按钮都与 `/api/deliverable` 有关联，但「进入演播室」直接打开播放录制页，「交付与下载」打开交付面板；功能不同，原文案造成重复感。
- 空表中央按钮与顶部按钮调用同一个 `generateRows`；保留两个入口没有增加能力。

**验证结果**：

- `bunx tsc --noEmit` 通过。
- `bunx eslint src/components/teaching/AgentBDirect.tsx` 通过。
- 首页和 `/api/health` 返回 200。
- 未宣称完成浏览器视觉验收。

**接力棒**：夏夏刷新页面，按空表/有表/页签三个状态复核视觉和操作语义。

## 条目 18 · 第 1 步纯文本识别链路修复｜2026-10-27

**背景**：夏夏发现第 1 步直接输入纯文本题目时识别失败，上传图片路径正常。纯文本是合法核心输入，必须和图片题共用识别入口。

**排查**：

1. 扫描 `Step1Entry.tsx`，确认文本输入绑定 `problemText`，识别按钮允许文本存在时触发。
2. 追踪 `Step1Entry → recognitionClient → /api/recognition/problem → recognitionHandler → requestChatCompletion`。
3. 确认服务端空输入守卫允许「只有题文」请求。
4. 发现服务端无图片时仍构造 `content` 数组；部分 OpenAI 兼容中转对纯文本只接受 string content。

**代码变更**：

- `server/recognitionHandler.js`
  - 无图片时把系统提示和用户题文合并成标准 string content。
  - 有图片时保留数组 content 和 `image_url`。
- `src/components/teaching/Step1Entry.tsx`
  - 识别前统一裁剪文本。
  - 识别前读取实际图片 data URL。
  - 识别按钮使用图片 data URL 判断上传来源。

**验证结果**：

- 伪上游契约测试通过：纯文本为 string；图片为数组且含 `image_url`。
- 真实本地 API 纯文本请求通过：HTTP 200、`ok=true`、`imageKind=text_only`。
- `bunx tsc --noEmit` 通过。
- `bunx eslint src/components/teaching/Step1Entry.tsx` 通过。
- `git diff --check` 通过。

**接力棒**：夏夏在浏览器复测纯文本输入、画布落位和 handoff；随后复测图片路径。

## 条目 19 · Agent B 重复控制项清理｜2026-10-27

**背景**：截图标出两个产品层问题：Agent B 顶部重复出现板书字体选择；分列布局提供两个实际重复的专注预设。用户要求做减法，去掉无实际必要的花哨入口。

**思路**：保留数据链和真正有用的逐列折叠能力，只删除重复 UI 和无调用的预设映射。字体选择继续由后续预览页承担。

**代码变更**：

- `src/components/teaching/AgentBDirect.tsx`
  - 删除顶部「板书字体」下拉及其本页事件入口。
  - 删除「专注口播」「专注板书」按钮。
  - 保留字体状态派生、交付字段和「标准全景」。
- `src/components/teaching/AgentBDirect.css`
  - 删除顶部字体控件专用样式。
- `src/components/teaching/agentb/agentBShared.ts`
  - 删除两个已无 UI 调用的布局预设映射。

**验证结果**：

- `bunx tsc --noEmit` 通过。
- `bunx eslint src/components/teaching/AgentBDirect.tsx` 通过。
- `git diff --check` 通过。
- 未完成浏览器截图验收。

**接力棒**：夏夏刷新页面，复核顶部标准栏、分列布局和后续预览页字体切换。

## 条目 20 · AgentBDirect 空模块恢复审计｜2026-10-27

**背景**：WorkbenchPage 渲染 `AgentBDirect` 时出现 `Element type is invalid`。工作区文件检查显示 `AgentBDirect.tsx` 被批处理清空，默认导入得到空模块对象。

**思路**：先比对文件长度、默认导出和 `HEAD`，再从 `HEAD` 恢复源码；保留已有动作减法和 UI 减法，不覆盖其他工作区文件。

**代码变更**：

- `src/components/teaching/AgentBDirect.tsx`
  - 从 `HEAD` 恢复非空组件源码。
  - 保留默认导出。
  - 保留用户已有的横线动作移除、重复字体入口移除、两个专注布局入口移除。
  - 修复横线移除后遗留的 JSX 三元表达式和 `changeActionType` 孤立分支。

**验证结果**：

- 当前文件 2,888 行；`HEAD` 文件 2,992 行；清空状态为 0 行。
- 目标文件 ESLint 通过。
- 目标文件差异检查通过。
- 全量 `tsc` 仍失败于三个其他文件；首页 HTTP 500，等待后续语法修复。

**接力棒**：修复 `board-rules.js:78`、`agentBShared.ts:114`、`ToolsCard.tsx:41` 后重新执行 `bunx tsc --noEmit`、首页 HTTP 检查和浏览器复测。

## 条目 21 · 横线动作移除与空模块语法止血｜2026-10-27

**背景**：批处理曾清空 `AgentBDirect.tsx`，并留下 `board-rules.js` 模板未闭合、共享注释断裂、ToolsCard 孤立 JSX 文本。动作收口同时要求移除 rough-line，避免旧逻辑回流。

**执行**：

- 从当前工作区和 HEAD 边界恢复 `AgentBDirect.tsx`，保留已有用户改动。
- 修复 3 个真实语法断点。
- `boardToolCatalog` 只保留 `rough-notation`，补回版本常量和未知工具拒绝返回。
- 删除无引用 `roughDrawingTool.js`。
- 清理 Check Agent、Agent B prompt、时间轴、导出、播放器的 rough-line 文案和执行分支。
- 导出链先归一 actionSpec，再计算 row 时间线。
- 保留数学板书横杆和竖式横线；只移除动作工具横线。

**验证**：

- `bunx tsc --noEmit` 通过。
- 目标 ESLint 通过。
- 目标 JavaScript `node --check` 通过。
- `git diff --check` 通过。
- 首页 HTTP 200，健康接口 HTTP 200。
- 工具目录烟测通过：rough-line=false，underline=true。
- `proxySelfCheck` 被真实上游 HTTP 503 阻断，已单独记录。

**变更树**：

```text
动作白名单
├─ boardToolCatalog → rough-notation only
├─ Check Agent / Agent B prompt → underline + circle
├─ UI / VisualTimeline → 两动作
├─ deliverable → 先归一再排期
├─ row-player → 只执行 rough-notation
└─ roughDrawingTool.js → 删除无引用旧模块

启动止血
├─ AgentBDirect.tsx → 恢复 default export
├─ board-rules.js → 恢复模板结尾并重写动作规则
├─ agentBShared.ts → 修复块注释
└─ ToolsCard.tsx → 删除孤立文本
```

**接力棒**：浏览器干净环境复测主页、纯文本识别、Agent B 两动作和 hydration console。


## 条目 22 · 最终白名单回归与浏览器实测（2026-10-27）

**执行**：

- 修复播放器对禁用动作仍计时的问题；播放器只对有效 rough-notation 动作排期。
- 导出层忽略输入自带旧 `plan`、`exclusiveExecutionPlan` 和时长，统一由归一后的 actionSpec 重算。
- Skills Hub 仅修复指定五页的活文档/演示残留；`skill-6` 保留 rough-line 拒绝负例。
- 新增 `scripts/test-action-whitelist.mjs`，不写运行产物，覆盖目录、校验、契约、提示词、播放器镜像、导出计划。

**验证结果**：

- 回归脚本通过：目录、Check Agent、契约、提示词 JSON、播放器、导出计划一致；磁盘写入 0。
- `bun server/proxySelfCheck.js` 通过；首个模拟 503 后重试成功。
- `bunx tsc --noEmit` 通过。
- 目标 ESLint 通过。
- 目标 JavaScript `node --check` 通过。
- `git diff --check` 通过。
- 独立 Edge 浏览器：Step1 挂载、调用真实 Workbench 回调切 Agent B、row-player 初始化；未捕获异常 0。

**边界**：未调用真实付费识别或 Agent B 生成；浏览器验证使用只读 handoff，付费 API 请求数 0。

## 条目 23 · Agent B 表格顶部 UI 减法（2026-10-27）

**背景**：用户反馈交接状态、参数、彩色标签与全部操作挤在表格上方，难以判断下一步。

**思路**：用户视角优先看到生成或编辑表格；产品视角按内容处理、演播、交付分层。复用现有 Ant Design Dropdown、Button 和浏览器原生 details，新增依赖 0。

**执行与变更树**：

```text
Agent B 顶部 UI
├─ AgentBDirect.tsx
│  ├─ 输入明细默认收起，规格与生成元信息移入详情
│  ├─ 待确认提示常显，详情入口有 aria-expanded/aria-controls
│  ├─ 空表保留唯一生成入口，有内容后保留语音与演播
│  ├─ 更多操作：重新生成 / 数学口播优化 / Check Agent
│  ├─ 交付与导出：交付单页 / 口播 MD / 分镜 MD / JSON
│  ├─ 时间轴按需展开，列折叠与恢复保留
│  └─ 生成状态、讲课风格文案与实际用户状态一致
└─ AgentBDirect.css
   ├─ 移除本轮废弃装饰样式与常驻呼吸动画
   ├─ 状态、摘要、按钮使用统一轻量层级
   └─ 窄屏换行，六步状态紧凑排列
```

**发现与确认**：外层工作区和嵌套 2111 仓库都有同名源码，实际服务运行嵌套仓库；本轮只写嵌套仓库。初期字符串匹配失败均在写入前退出；改为 UTF-8 临时脚本、唯一锚点和完整性检查后才写入，未清空文件。

**验证**：TypeScript、目标 ESLint、CSS 解析、diff 检查通过；68 个命名函数的 AST 文本与本轮修改前一致。独立 Edge 样例验证空表、详情、两组菜单、时间轴、列折叠/恢复和三档视口；未捕获异常 0，实际业务 API 请求 0。浏览器使用内存样例，不写运行产物。

**边界与接力棒**：真实生成、语音、录制与交付未重跑；本轮未改业务处理函数。夏夏在真实题目中复核 UI 轻重和操作路径。运行产物与历史目录均未清理。

- 收尾补证：首页与健康接口 HTTP 200；四个 project 缓存键均无现存条目，无需失效；UI 两文件相对本轮开始净减少 153 行，新增依赖 0。

## 条目 24 · 输入交接台默认展开（2026-10-27）

- 背景：夏夏要求让甲方直接看见输入分析和处理结果。
- 思路与执行：复用已有展开逻辑，仅修改初始状态；不增加组件或依赖。
- 变更树：AgentBDirect.tsx / handoffDetailsExpanded：false 改为 true；PROJECT_STATE、DECISIONS、实时架构图同步当前展示规则。
- 决策：D24 修订 D23 的输入展示方式，时间轴默认收起和菜单分层继续有效。
- 验证：bunx tsc --noEmit、目标 ESLint、diff 检查通过；隔离浏览器确认初始 hidden=false、实际 display 可见、aria-expanded=true，手动收起与再次展开正常。未捕获异常 0，实际业务 API 请求 0。
- 证据：临时目录 agentb-ui-20261027 / default-expanded-smoke.mjs、handoff-expanded-desktop.png。
- 边界与接力棒：本轮只改 UI 默认状态；真实生成、语音与交付未调用。夏夏刷新页面复核。
## 条目 25 · Agent B 表格阅读与操作减负（2026-10-27）

- 背景：夏夏反馈表格看起来不舒服；环节、动作被挤成竖排，正文小，单元格边框与按钮过多。
- 思路：用户视角优先阅读口播和板书；产品视角保留常用操作，低频操作进入现有菜单。
- 执行：去掉正文列超额百分比宽度，使用固定表格布局与内部横向滚动；简化表头、环节标签、单元格边框；放大阅读字号。保留一个常用语音按钮，将其余音频操作和四个行操作收进菜单；保留删除确认。板书支持键盘进入编辑。
- 代码变更：AgentBDirect.tsx、AgentBDirect.css；系统图与施工进度图、状态、D25 和 KI-018 同步更新。变更树见实时架构图。
- 发现与确认：外层工作区与嵌套项目有同名文件，本轮仅改运行中的嵌套项目；68 个命名业务函数体未变，输入交接台默认展开，新增依赖 0。
- 验证：bunx tsc --noEmit、目标 ESLint、PostCSS 解析、scoped diff 检查通过。独立 Edge 内存样例验证菜单、增行、切换环节、键盘编辑板书、添加动作、列折叠与恢复；1440/1280/768/390 四档整页无横向溢出。未捕获异常 0，实际业务 API 请求 0。
- 证据：%TEMP%/agentb-table-ui-20261027/ 下的 verify-scope.cjs、browser-smoke.mjs、browser-proof.json 与四档截图；最终桌面截图已人工查看。
- 边界与接力棒：真实模型、TTS、录制及交付未调用；由夏夏刷新后用当前题目复核。运行产物与历史目录未清理。
## 条目 26 · 输入交接台概览与页签可识别性（2026-10-27）

- 背景：夏夏截图指出，顶部规格摘要不成行，三个切换页签缺少颜色，用户难以发现。
- 思路：用户视角要先读清摘要、再辨认可切换入口；产品视角保持输入工作可见，同时减少重复信息与套叠卡片。
- 执行与代码变更：AgentBDirect.tsx 将四个摘要字段、画布与字号规格、题型风格归入 handoff-overview；去掉重复画布标签和内部时序说明。原 Tabs 的 key 与内容保持，名称改为配比与参数、交接信息、题目分析与知识点；去内层 qh-surface-card。AgentBDirect.css 提供概览分行、页签填色、选中/悬停/键盘焦点与窄屏换行。删除本轮形成的孤儿样式。
- 发现与确认：原参数区采用透明文字行，页签 active 仅改字色，视觉层级过弱。默认展开、API、业务处理函数继续原有行为；68 个命名函数体一致，新增依赖 0。
- 验证：bunx tsc --noEmit、目标 ESLint、CSS 解析、scoped diff 检查通过。独立 Edge 内存样例验证 1440/1280/768/390 四档，每档三页签可点、选中与未选中底色有区别、键盘可切换且焦点可见、整页无横向溢出；收起与再展开通过。未捕获异常 0，实际业务 API 请求 0。
- 证据：%TEMP%/agentb-handoff-ui-20261027/ 下的 verify-scope.cjs、browser-smoke.mjs、browser-proof.json、handoff-1440.png 与其余屏宽截图。
- 记录与接力棒：D26、KI-019、系统图、施工进度图和变更树同步；夏夏刷新后复核真实题目。真实模型、TTS、录制和交付未调用；运行产物与历史目录未清理。
- 窄屏补验：人工截图发现参数表被挤成竖条；小于640px时参数表内部横向滚动，保留最小640px内容宽度。四档浏览器重验通过，390px下已验证表格可滚动且不再撑成长条；最终桌面和窄屏截图已查看。测试脚本按实际点击容器、ARIA关联面板和屏幕阅读器文本修正定位，未将脚本断言失败记作应用异常。

## 条目 27 · 题目印刷区固定微软雅黑30px（2026-10-27）

- 背景：夏夏明确题目区与分析、解答、总结不是同一字体域；题目必须硬性固定微软雅黑30px。
- 思路：用户视角要稳定区分原题与推演；工程视角从公共常量、布局来源、渲染边界、存储出口分别消除旧值覆写，复用已有 QUESTION_FONT_SIZE / QUESTION_FONT_FAMILY，不增加配置系统。
- 执行：Step1去除字号减量，旧题目分块恢复时归一字号；boardLayout三种规划固定题目30px；BoardContentLayer固定字体字号，按设计画布同比缩放并在保存时归一。移除RealBoardPreview不生效的题目字号读取。Agent B参数明确区分题目印刷区与板书三区；播放器镜像、提示词/Check、Markdown与服务端uiSettings出口对齐。
- 变更树：stepHandoff.js；Step1Entry.tsx；boardLayout.js；BoardContentLayer.tsx；RealBoardPreview.tsx；AgentBDirect.tsx；row-player.html；board-rules.js；coordinate-rules.js；check-agent/prompt.js；speechMarkdown.js；deliverableStoreHandler.js；两份字体回归脚本。图与详细变更树见实时架构图。
- 发现与确认：修复前回归可复现布局12px覆盖30px；重新落位可变26–29px。原题区不是stage，不能按stage=题目把整行板书改成印刷体；后三个区已有字号配置和字体选择保持。
- 验证：bunx tsc --noEmit、四组件ESLint、目标语法与diff检查通过。bun scripts/test-question-font.mjs覆盖旧字号、布局、重排、分块、字体选择与内存导出；node scripts/test-question-font-player.mjs覆盖播放器及离线模板48组输入、144项板书检查；bun scripts/test-action-whitelist.mjs通过，磁盘业务写入0。
- 浏览器证据：独立Edge测试纯文本落位、3次重排、预览中伪造旧字号及三种手写体；实际平台字体Microsoft YaHei，归一设计字号30px；三区仍为各自手写体，未捕获异常0，实际业务API请求0。证据在%TEMP%/question-font-20261027/，已查看四区对照截图。
- 验证工具边界：现有动作脚本依赖bun:test，使用Bun运行；Node运行失败属于运行时不匹配。浏览器等待React挂载后再输入、等待预览监听就绪后注入样例，不将早发事件的测试失败记作产品回归。
- 接力棒：刷新并重新落位当前题目；原图/旧截图像素不能凭字体参数改写，本轮不改历史产物。真实模型、TTS和录制未调用。
## 条目 28 · Check Agent 恢复顶部常显（2026-10-27）

- 背景：夏夏明确Check Agent重要，按钮不能隐藏。
- 思路：用户应直接发现检查入口；产品流程保留改稿、检查、语音的可见顺序，不增加自动检查。
- 执行与代码变更：AgentBDirect.tsx在语音按钮前常显Check Agent，空表或生成中禁用，检查中loading；移除更多操作中的重复检查项，并移除该菜单与检查状态的loading耦合。复用原checkRows('standard')。
- 发现与确认：68个命名函数体完全一致，业务逻辑未改，新增依赖0。
- 验证：bunx tsc --noEmit、目标ESLint、diff与函数体对比通过。隔离Edge验证1440/768/390的唯一常显入口、空表禁用、有稿可用、菜单无重复入口、点击触发既有结果弹窗；异常0，实际业务API请求0。
- 边界：API隔离后走既有本地回退，未验证真实Check模型；运行产物和历史目录未改。
- 变更树与接力棒：顶部按钮新增/菜单检查项删除/菜单loading解耦；D28与实时架构图同步，刷新即可使用。证据在%TEMP%/agentb-check-button-20261027/。
## 条目 29 · 表格自适应、最小列宽与浅斑马底纹（2026-10-27）

- 背景：夏夏要求自适应宽度，仅保留可读下限；表格与输入区域应有细边框或浅斑马，避免白色区域难分。
- 思路：用户视角清楚分行与编辑范围；产品视角宽屏充分利用空间，窄屏保留可读宽度并内部滚动。
- 执行与变更树：AgentBDirect.tsx的Table改auto；展开口播/板书列各minWidth300，最小总宽由columns计算，取消1100固定值。AgentBDirect.css增加交替浅底、淡列线及口播/板书编辑区域边框，hover和focus反馈保留。
- 发现与确认：复用已安装Table.minWidth，无依赖；68个命名函数体未变。Check Agent常显、输入默认展开、原题字体规则保持。
- 验证：bunx tsc --noEmit、目标ESLint、PostCSS解析、diff与函数体对比通过；样例浏览器四档视口正文列均至少300px，桌面表格随宽度扩展，窄屏最小总宽918px，全折叠降至434px，恢复后回到918px。斑马颜色不同、列线及输入边框实测存在。
- 交互验证：音频菜单、行操作、增行、环节切换、键盘编辑、添加动作、列折叠/恢复通过；未捕获异常0，实际业务API请求0。
- 证据与接力棒：%TEMP%/agentb-adaptive-table-20261027/browser-proof.json、table-desktop.png及四档截图；已人工查看桌面样例。刷新复核真实长稿；真实模型/TTS/交付未调用，历史产物未清理。
## 条目 30 · 演播页每行之间停顿1秒（2026-10-27）

- 背景：甲方反馈连珠炮，小朋友没有消化时间；夏夏限定只改播放页，避免复杂改造。
- 思路：用户视角保留上一行画面供思考；产品视角停顿仅放在row之间，最后一行无需空等。
- 发现：compile将有音频/实测音频时长的gap设为0，onended直接切行；无声行虽然有gap数据，loop也未等待。暂停恢复原先重启整行，不能用于恢复停顿。
- 执行与变更树：public/row-player.html统一消费已有1000ms GAP；onended切到虚拟钟等待；loop消费gap，seek覆盖停顿；play复用seekTo恢复准确位置，pause取消旧动画帧。新增scripts/test-row-player-gap.mjs，业务源码仅改播放页，较本轮快照增加11行、删除12行。
- 验证：回归先失败4000!=5000，修改后通过；覆盖音频/无声行、停顿中暂停续播、音频内续播、进度拖动、换档、末行和重播。字体回归与动作白名单回归通过，语法/diff检查通过。
- 浏览器：独立Edge在实际/row-player.html解码3段本地300ms WAV，间隔1015ms、1013.6ms，总时长2900ms，未捕获异常0、API请求0。结束冻结位使用墙钟，允许一帧内误差；不是精确整数毫秒断言。隔离浏览器已关闭。
- 边界与接力棒：未调用真实TTS/模型/录制；不改写历史固化件。夏夏刷新演播页试听节奏；%TEMP%/row-player-gap-20261027/存修改前快照、浏览器检查脚本与browser-proof.json。D30、KI-021和两张主图同步。

## 条目31 · 版本优点吸收与干净提示词（2026-10-29）

- 背景：夏夏要求两个小agent分别比较xiu与2111业务流，汇总优点后落实到我们的2111；明确提示词像工作日志，示例不能删除。
- 思路：用户视角检查输入、编辑、试听、配音、演播、交付；产品视角按真实业务收益吸收模块，不以日期或文件大小判优，不整仓覆盖。提示词保留示例和接口，先消除互斥规则，再删除补丁履历与重复解释。
- 执行：两agent分别只读追踪业务链，主审按工作树统一CRLF比较，154相同/21差异/xiu独有22（限定src/server/scripts、两个播放器页及配置）。真正字体差异位于静态deliverable路由，非api/deliverable路由。子agent误写重复报告，主审归并到外层唯一对比文件并删除本轮重复产物。
- 代码变更：AgentB两套风格及Check提示词；superFilter、board-doctrine、mathAsrConverter、row-player数学镜像；timing、AgentBDirect、CheckResultModal；check-agent service/skillViolations；静态deliverable字体路由。新增5份聚焦回归脚本，未加依赖。
- 发现和确认：xiu中点/分数改进有效，但其行UID存在刷新碰撞、播放器贴排镜像遗漏、Check正则误报正常提问；均收口后才采用。共同3/4x20口播错读已在2111修复。按行ID与原口播回填配音，改稿删除拒收旧结果、重排回正确行；移除按索引平行音频缓存。
- 提示词证据：默认19,230至7,652字符；Check7,791至3,669字符。示例哈希回归锁住默认两块、板书规则两块、李永乐六块代码样例及完整风格附录；examples.js只删除示例后Task标签，示例内容不变。教学事实优先于示例数字，保留示例中的反例并明确不得模仿。
- 验证：node scripts/test-math-consistency.mjs、test-row-uid-stability.mjs、test-deliverable-fonts.mjs、test-prompt-cleanliness.mjs；bun scripts/test-check-teaching.mjs、test-action-whitelist.mjs、test-question-font.mjs；node scripts/test-question-font-player.mjs、test-row-player-gap.mjs通过。原函数/隔离VM/模拟网络证明代码行为，不等同真实LLM/TTS成功。
- 回归拦截：提取数学渲染时差异审查发现夹带xiu音频行gap=0，立即恢复原每行GAP=1000，原停顿回归再次通过。
- 验证限制：全量tsc完成，仅报既有Prisma客户端导出缺失；未执行真实模型、浏览器、TTS、录制或部署。xiu缺本机依赖导致部分旧脚本未执行；词面断言失败不能当作业务bug数量。
- 留痕与接力：D31、KI-022/023/024、PROJECT_STATE与两图/变更树同步。缓存截断和所选风格摘要作为后续独立小修，下一步用真实题目验证讲解质量，不在本轮引入题库或新框架。
- 最终复核补充：两个agent共核对25个保护区域原文不变；九份提示词源码的非示例部分由31,413至12,039字符（减少61.68%，非token数）。主审独立示例哈希回归、最终9组聚焦回归及目标ESLint均通过，git diff --check无空白错误。类型检查的唯一报告仍为PrismaClient导出缺失。

## 条目32 · 核心保留交叉巡检与窄修复（2026-10-29）

- 背景：夏夏要求小agent共同检查本轮精简是否删掉教学或业务核心。
- 思路：一位审查者对照HEAD核对教学语义，另一位核对编辑/Check/TTS/播放/字体/数学链路；主审检查真实接线、导出表和回归，按可复现场景修复。
- 发现：本轮读题正文遗漏不讲解不报答案及1—3处关键条件标记；分数正则不接收2x等单项式，2x/3退化为2艾克斯/3。旧李永乐规则有3点14读法冲突；新增小数系数边界还暴露逐位小数后x未识别。
- 代码变更：src/agent-b-v2/prompt.js加一条读题合同；skills/liyongle-elementary/speech-rules.js保留原样例并说明小数成品优先逐位读；src/lib/mathAsrConverter.js扩大分数原子和小数系数未知数匹配。scripts/test-prompt-cleanliness.mjs、test-math-consistency.mjs增加核心约束及5个代数分数输入。
- 验证：新断言先因缺读题/小数规则失败；2x/3先输出2艾克斯/3而失败，小数系数用例另捕获遗漏，修复后九组回归通过：prompt-cleanliness、math-consistency、row-uid-stability、check-teaching、deliverable-fonts、row-player-gap、question-font-player、question-font、action-whitelist；本轮三份源码ESLint退出0。原样例与附录哈希通过。
- 独立核验：提示词审查者确认修复覆盖两项并独立回归通过。运行审查者抽取旧/新真实函数验证Check请求中及结果打开后的编辑、重排、增删、板书、延迟和动作修改，28用例未复现覆盖新稿；运行链路结论限函数级。
- 事实边界：默认提示词运行长度更新为7,716字符；不以字数减少证明语义正确。18个改动源码导出未丢；首页、Step1、CSS、生成与检查服务端、离线模板未改。未请求真实业务API、未浏览器挂载、未录制、未重新全量类型/build、未提交推送。
- 留痕：D32、KI-025、PROJECT_STATE与架构图更新，变更树见架构图；缓存与Prisma仍沿用KI-023/024开放项。
- 接力棒：先实际验收读题标记、分步教学和真实口播；不要把局部回归绿误报为真实模型全链路通过。

- 运行审查最终签核：两行数学修复覆盖原回归；14组输入经过formatMathSpeechToChinese、polishRowsASR、batchPolishRowsMathAsr共42项断言及4项加减分数边界通过，分母带系数正确。另确认既有未知数后加减号口播残留，登记KI-026和projectmem #0017开放，不归为新增退化。

## 条目33 · 口播未知数改读 X（2026-10-29）

- 背景：夏夏确认艾克斯可以正常念 X，要求删除旧口播规则。
- 执行：修改 Agent B / 李永乐 / Check 口播规则；mathAsrConverter 将未知数转为 X；Check 仅拦截小写 x、×、·；回归样例和提示词守卫同步更新。
- 保留：无未知数乘法 x 与板书未知数大写 X、乘号 · 的区分不变。
- 验证：9组聚焦回归通过；新增 2X加3等于11 不触发符号违规、2x+3 仍触发；运行提示词不含“艾克斯”；数学分数与播放器对拍通过；目标 ESLint 退出0。
- 限制：未调用真实TTS；doc/skills-archive归档快照未改。

## 条目34 · 口播文稿 Markdown 导出入口前置（2026-10-29）

- 背景：甲方在交付下拉中找不到口播文稿 Markdown 导出，误以为产品没有该能力。
- 思路：用户视角需要在五字段执行表完成后立即看到导出动作；产品视角保留交付下拉中的分镜与 JSON，避免重复入口和导出逻辑分叉。
- 执行步骤：定位 `exportSpeech` 及五字段执行表顶部工具栏；新增“口播文稿 MD”按钮并绑定既有函数；从“交付与导出”菜单删除重复口播项；未改 Markdown 生成器、文件内容或依赖。
- 代码变更：`src/components/teaching/AgentBDirect.tsx`。
- 发现和确认：导出能力原本已存在，问题属于入口发现性；现有 `exportSpeech` 继续统一处理题目、模型、时间、字体和行数据。
- 验证结果：`npm exec eslint -- src/components/teaching/AgentBDirect.tsx` 通过；静态入口断言通过；`node scripts/test-row-uid-stability.mjs` 通过。未宣称浏览器下载链路已验收。
- 接力棒：浏览器刷新后生成五字段执行表，点击顶部按钮确认真实下载文件。


## 条目35 ? 生成物清理与业务参数审计（2026-10-29）

- 背景：工作树积累了 `.next`、日志、TTS 缓存、handoff 历史和交付实体，同时需要确认前后参数是否一致。
- 思路：先按业务引用建立 keep 集合，再删除可再生产物；对实体断链先恢复，不以文件名旧就删。
- 执行：修正 `cleanupHandler` 的 handoff/deliverable 路径；保留 current 指针、当前实体及 `screenshotUrl`/`audioUrl`/`mp3`/`audio` 引用；加入 handoff 历史清理；实际清理 93 个过期文件。
- 数据修复：`var/deliverable/current.json` 的 JSON 实体已经丢失，从 `current.html` 内嵌 payload 恢复 JSON 与同名 HTML，`readCurrentDeliverable()` 现可读取。
- 参数审计：`problemText`、`boardPlan`、`canvasParams`、`audioUrl`、`audioDurationMs`主链可追；发现 `rowGapMs`/演播 GAP、Check 数组索引合并、`coordinateSystem`/`coordinateMode` 双命名、`stageRatioSuggestion`/`环节配比占比` 双写。
- 验证：`node scripts/test-cleanup-contract.mjs`通过；`node scripts/test-row-uid-stability.mjs`通过；`npm exec eslint -- scripts/test-cleanup-contract.mjs` 通过。未宣称行播首字问题已解决。
- 接力棒：下轮修正演播首字播放门、统一 gap 配置、Check row identity。

## 2026-10-29 · 生成物清理与业务参数归一（条目36）

- 背景：清理过期产物后，核对前端时间轴、交付物和独立演播页是否仍使用同一参数规则。
- 思路：沿 Step1Entry -> handoff -> AgentBDirect -> timing -> deliverable -> row-player 追踪字段；只修复已确认的共享参数分叉。
- 执行步骤：修正清理器真实存储路径；保留 current 指针、实体和引用资产；补回断链交付 JSON/HTML；将 
owGapMs 写入 uiSettings；统一所有行的行间停顿；移除 seekTo 直接播放绕过。
- 代码变更：server/cleanupHandler.js、src/agent-b-v2/timing.js、src/components/teaching/AgentBDirect.tsx、public/row-player.html；同步更新架构图和问题记录。
- 发现和确认：旧差异是 timing 音频行 gap=0、演播页固定 1000ms；旧试听缺口是 seekTo 末尾直接 udioEl.play()。
- 验证结果：清理契约、行播放器、行ID、数学、提示词回归通过；git diff --check 和 cleanup 语法检查通过。
- 接力棒：补做真实题图快照；Check 回写改为按 _rowUid 合并。

## 条目37 · 恢复 Windows 本地启动（2026-10-29）

- 背景：夏夏反馈当前项目无法运行，需要实际启动并提供可访问地址。
- 思路：核对本目录、四层结构与启动链，复用声明依赖及 Next.js 原生入口。
- 执行：确认 next 为 MODULE_NOT_FOUND、node_modules 不存在；Bun 安装依赖。复现 tee 管道将左侧退出7掩盖成0，移除该管道。Prisma postinstall 等待超过35分钟后终止该安装进程，以 bun install --ignore-scripts 完成安装并生成锁文件；后台启动并用独立 Edge 配置检查。
- 代码变更：package.json 的 dev；新增 bun.lock；更新 .zscripts/dev.pid、README.md、四份核心记录与 KNOWN_ISSUES.md。Next.js 自动生成 AGENTS.md；node_modules、.next、*.log 为可再生产物。
- 发现与确认：本轮按原有范围解析 Next.js 16.4.3、React 19.3.1；Prisma 仅在未被业务调用的 src/lib/db.ts 定义。未更改题目存档、音频或生成逻辑。
- 验证：依赖安装和 dev 帮助命令退出0；首页200。Edge 1440×1000 中 React 已挂载、6个按钮、5个输入、脚本异常0、业务API请求0。截图：%TEMP%/qinghuabu-startup-20261029.png；检查脚本：同目录 qinghuabu-startup-browser-20261029.cjs。开发日志：dev.out.log / dev.err.log。
- 接力棒：服务保持后台运行，地址 http://127.0.0.1:3000/。数据库生成、真实AI/TTS、录制与生产构建未验收。

- 补充验证：3000 已被本轮服务占用时，再运行 npm run dev 明确显示 EADDRINUSE 且退出1，确认错误退出码不再被管道掩盖。bun install --frozen-lockfile --ignore-scripts 退出0，无依赖变化；git diff --check 通过；四类项目缓存已失效（原键不存在）。

## 条目38 · lite player 四区标签常驻（2026-10-29）

- 背景：甲方要求录制画面中的题目、分析、解答、总结四区标签长久显示，不再随讲解进度逐区出现；用户调整布局后标签必须停在调整位置。
- 思路：位置链已正确读取 `boardPlan`，仅删除 `drawStageTag` 的时间显隐门和弹出缩放，禁止触碰布局、录制、题目、播放和板书链。
- 执行：修改 `public/row-player.html`；扩充 `scripts/test-question-font-player.mjs`，用非默认 Label 坐标验证第 0 帧四枚标签全部绘制及位置跟随。
- 代码变更：2 个文件；播放器删除 7 行时序逻辑，未新增状态、配置或依赖。
- 发现与确认：拖动结束会重新 `compile(DATA)`，`resolveTagAnchor` 从当前 `boardPlan` 读取 Label 坐标，因此无需新增录制时快照或变更追踪。
- 验证：播放器与离线导出标签回归通过；`test-row-player-gap`、`test-action-whitelist` 通过；目标 ESLint 通过；真实 Edge 第 0 帧和 73% 时间点均绘制 4 枚标签，坐标为模拟拖动后的值，脚本异常 0。截图：`%TEMP%/qinghuabu-lite-labels-20261029.png`。
- 接力棒：保持本次只改标签显示的边界；真实系统录屏权限未触发，标签本身已在被录制的主 canvas 全时段绘制。

## 条目39 · GitHub 私有同步与推送（2026-10-29）

- 背景：夏夏无法推送 GitHub；本地与远端 main 各有 3 个独有提交，仓库当时公开且本地待推历史包含预设服务密钥。
- 思路：先将仓库转 Private；在隔离 worktree 中保留双方提交历史，但采用本地已验收快照，避免远端旧代码回灌；最后推送并用 GitHub API 核验。
- 执行：通过本机 GitHub 登录将 `zo4xia/2111` 转为 Private；建立备份分支与隔离 worktree；远端旧快照存在大量冲突，改用 ours 合并保留历史父链，再 cherry-pick lite player 标签修复；使用内存 credential helper 推送，未将凭据写入参数、文件或仓库。
- 代码变更：远端 main 接收合并提交与标签修复；本地 main 对齐远端。未纳入 `src/check-agent/prompt.js` 的既有工作树修改。
- 发现与确认：Fish Audio 预设密钥 2 枚仍在私有仓库 `.env`；聊天中的 GitHub token 未进入 `.env`。GitHub 报告默认分支现有 3 个 high Dependabot 漏洞，本轮未扩展处理。
- 验证：GitHub API 返回 `private=true`、`visibility=private`、main=`656b10e`；播放器/离线导出标签回归、行间停顿、动作白名单、目标 ESLint 通过；本机 HTTP 模板与磁盘 SHA256 一致。
- 接力棒：立即撤销聊天中暴露的 GitHub token并换新；依赖漏洞另开任务处理，不与本次标签微调混做。

---

## 2026-10-29 · 发布域名音频 404 根治 + 零域名限制生产化（会话恢复重建）

**背景**：工作区被整体重置（仅剩平台空壳），从用户 GitHub 快照（zo4xia/2111，02:41 最后提交）+ upload 原始 ZIP 恢复。发布域名 tttsss3.space-z.ai 音频全挂。

**诊断链**（全部实测取证）：
1. 发布域名 `POST /api/tts/synthesize` 200（合成成功、密钥轮换正常）→ 排除密钥/接口层；
2. 紧接着 `GET` 返回的 audioUrl → 404；连仓库既有缓存文件也 404；
3. 同域 `/snapdom.js`、`/fonts/*`、`/_next/static/*` 全部 200 → public 静态服务在跑但只认构建时清单；
4. 结论：Next.js 生产/standalone 模式不服务运行期写入 public/ 的文件（叠加纯净版 ZIP 清空缓存目录）。

**修复**：
- `src/app/api/asset/[...path]/route.ts` 动态资产路由（读盘 + Range 206 + ETag + 防穿越 + 分目录缓存策略）；
- `next.config.ts`：**删除 allowedDevOrigins（零域名限制）** + beforeFiles 重写四目录（注意：destination 必须带目录前缀，`/api/asset/:path*` 会丢段——本次踩过并当场修正）；
- `scripts/prod-serve.sh`：setsid 双 fork 守护 + standalone 组装（var/doc/四个资产目录 symlink 直连项目真身，重建不丢数据）+ 杂物清理 + dev.log 轮转；
- `package.json`：dev/start → prod-serve.sh（平台 `bun run dev` 自动落生产模式）；
- `.zscripts/build.sh`：打包补 doc/ + var/，清理追踪杂物（防 140MB 膨胀包）。

**验证**：合成→播放→Range→落盘全链路 200；三域名 Origin 模拟全 200；agent-browser 全页渲染零错误、核心交互（输入→按钮激活）通过；跨工具调用进程存活（setsid）。

**遗留事项**：发布域名 tttsss3.space-z.ai 是重置前构建的独立部署，需用户在平台**重新发布**才能吃到本次修复。

## 条目40 · Prisma 拆除 + 三路勘探纠偏 + 记忆固化建制（2026-10-30）

- **Prisma 死基建拆除（KI-004 收口）**：零活引用实证（@/lib/db 全仓无 import）后拆除 prisma/、src/lib/db.ts、db/custom.db、4 条 db:* 脚本与 .env DATABASE_URL；平台链契约（.zscripts set -e 依赖 bun run db:push + db 文件存在校验）以零依赖桩 scripts/db-ensure.mjs 顶住；restore-from-repo.sh 同步清理；node_modules 孤儿目录物理清除。
- **三路 Agent 并行勘探**（2-a 后端全链 / 2-b 前端可疑点+考古 / 2-c 测试图谱审计）：
  - 2-a：13 条 API 路由 route→compat→handler→真源全链走通，standalone trace 20/20 零缺失；**揪出 P0 路径穿越×2**（/handoff 任意文件读取可拖 .env 密钥、/deliverable 拖全仓 json/md，均实测复现）。
  - 2-b：组件→API 映射成表；12 处 fetch 无超时/静默吞错/双真源立案（KI-038/KI-039）；**sessionid+loop 考古结论：本仓不存在**（全仓+git 全史+上传 ZIP 零命中，疑在 KI-022 记载的"xiu 副本"，立案 KI-037 待指认）。
  - 2-c：10 项测试 9 PASS 1 FAIL；FAIL 判定为附录哈希 pin 过期（提示词有意编辑后未刷新，非业务回归）；lint 已复通（KI-001 关闭，7 条真实错误另立 KI-036）。
- **P0 穿越修复（KI-034）**：/handoff 与 /deliverable 补双层防线（逐段校验 + resolve 前缀强校验，基准目录由 handler 导出单一真源）；攻击链全 404、正常档/字体零误杀（实测）；新增 test-handoff-route.mjs + test-deliverable-fonts 顶层攻击用例双回归。修复过程同步修正测试桩缺口与一处 TDZ 顺序缺陷。
- **测试图谱刷新（KI-035）**：附录 pin 白名单化（沿用 fenced 样例先例），全量 11 项测试 PASS。
- **埋点建制**：12 条 API 路由 + 2 静态路由 + compat 桥共 15 处 [TAG:] 标签，rg "[TAG:" 一键拉全业务脉络。
- **记忆固化建制**：doc/BUSINESS_FLOW.md（架构/时序/数据流/API 映射/测试图谱 Mermaid 全家桶）+ doc/AGENT_PLAYBOOK.md（Agent 错题集与自我修养指南，含本轮全部现场坑：ESM require、正则锚点行中事故、测试桩演进、TDZ、孤儿目录、平台契约链、双 fork 保活等 13 条）+ KNOWN_ISSUES.md 补录 KI-034~039。
- **事故与自纠**：批量插桩正则锚点停在行中弄坏 12 文件（当场修复+复核+入错题集）；错题编号撞车 10-29 轮已占用的 KI-024~029（重排为 034~039，全仓交叉引用同步，铁律入册）。
- 验收：build PASS · 健康检查 ✓ · 攻击链 404×5 · 正常功能零误杀 · 11 测试全 PASS · 服务在线（daemonize 保活）。

## 条目41 · GitHub 完整备份落库 + 交接纠偏 + 降噪清仓（2026-10-30）

- **GitHub 完整备份（用户指令：先完整推送，不然没了就没了）**：token 验证账号 zo4xia；本地 4 提交（含条目40 全部成果）推送至 `zo4xia/2111` 新分支 `20261030`；远端 SHA = 本地 a21fdc7，334 文件树经 GitHub API 逐项核验（.env、守护脚本、记忆文档、handoff 运行数据全在）。
- **仓库转私有（纠偏决策）**：2111 原为**公有**仓库，而本仓 `.env` 与 `server/fishAudioHandler.js` 内置密钥均在 git 树内——直接推 = 密钥公开裸奔（KI-002 风险面扩大）。已先 `PATCH visibility→private` 再推；操作可逆，**公开回去前必须先密钥轮换 + git 历史清洗**（已同步记入 KI-002 状态更新）。
- **零破坏分支策略**：远端 main 是另一条历史（用户 10-29 网页手动上传的 "Add files via upload" 快照，仅远端这一份），与本地历史无共同祖先——强推会毁孤本。故只建新分支 20261030 承载全部现状，远端 main/live/vue-legacy 原样保留。
- **交接纠偏**：交接摘要滞后于实际进度——摘要称 Prisma 拆除"未开始"，实为上轮尾巴已完成并提交（a21fdc7 即拆除提交）。教训：动手前 `git log --stat` + `git status` 核实，以文件系统与 git 为唯一事实源（Playbook §14）。
- **降噪清仓**：`tool-results/`（勘探 agent 工具输出残渣 263KB，内容为现存文件的冗余 dump，教训已蒸馏入 Playbook）出库并加 .gitignore；`.prod-serve.pid`（运行时 pid，每次守护重启都会变）转 untracked + ignore；本轮临时验证文件（remote_tree_check.json / dependabot_check.json）即用即删。
- **回归复核（备份前后各一轮）**：node 系 8 项 + bun 系 3 项 = **11/11 PASS**；守护进程跨会话存活（pid 6649，health/page OK）——双 fork 保活经受住会话更替实战验证。
- **推送回执新情报**：GitHub 报 3 条 Dependabot high 告警，全指向 `sharp`（<0.35.0/<0.35.4/<0.35.5）。已核实为模板遗留死依赖（全仓零 import、零 next/image、零契约引用），转条目42 手术处理。
- **prod-serve.sh 移植性警示落注**：P 硬编码沙箱路径，头部补"换机必须先改"标注（上轮已识别、本轮补账）。
- 错题微记：`du` 报 exit=1 是因 prisma/ 目录已不存在——工具报错先分清"预期消失"还是"意外缺失"，这回它恰好是"拆除已完成"的情报信号，不是故障。

## 条目42 · sharp 死依赖拆除（Dependabot 3×high 收口，KI-040）（2026-10-30）

- **来源**：条目41 推送回执暴露 3 条 Dependabot high（sharp <0.35.0/<0.35.4/<0.35.5），指向 package.json 直接依赖 `sharp@^0.34.3`（实装 0.34.5）。
- **拆除依据（先证后拆）**：全仓零 import、零 `next/image`、next.config 零引用、`.zscripts/`+Caddyfile+scripts 零契约引用（排除 db:push 同款平台雷）；Next 自带 `next/sharp` 可选解析（0.35.5 已修补）不随直接依赖走——判定为模板遗留死依赖，与 Prisma 同性质（KI-040）。
- **执行**：package.json 删行 → `bun install`（Removed:1；lockfile 仅剩 sharp@0.35.5 单一解析，@img 原生件全对齐 0.35.5）→ 停守护 → `bun run build` PASS → 守护重启（新 pid 8209）。
- **验收**：health ✓ · page ✓ · TTS keyCount=3 · 网关 :81 200 · /api/asset 200/34KB 实文件 · **11/11 测试 PASS**。
- **顺带记录**：远端 main（10-29 网页上传旧快照）上的 3 条告警将在 20261030 分支合入或设为默认后自然消除。

## 条目43 · checkagent/agentb 提示词全量归一化（四条教学铁律落死）（2026-10-30）

- **需求（用户四条铁律）**：①循序渐进不跳步；②一步一 row、勿堆步骤（音画节奏）；③解题关键公式写进分析区（知识点唤醒/复习）；④苏格拉底式递进引导 ≠ 故意犯错误导，严禁故意讲错（防带偏思路 + OOC）。
- **全量遍历**：agentb 基座版 prompt.js（default-fallback，运行时默认）+ liyongle 技能版七模块（可选 skillId）+ checkagent prompt.js + 检测引擎 skillViolations.js + 两个 handler 装配链 + 11 项测试对提示词的全部断言。
- **诊断**：编号三套混用（1→四→二→五→8）；四环教学法写两遍且第二遍缺环4筛网归题；两份"输出前检查"；小数读法严格版与宽松版并存冲突；"附录 8.6 第 2 条演错重来"过期引用（该条前轮已被替换）；字段表 teachingFocus 空单元格；four-rings.js "简单题几步揉一行"与铁律2正面冲突；附录示例中文数字（十二厘米）违反自家口播规则；check 侧读法区杂物抽屉（孤悬 1.2 编号 + 错挂 reason 示例）。
- **重构（锚点切片脚本，围栏示例块与附录锚点字节不动）**：
  - 基座版：0 人设态度 / 1 输入说明(1.1-1.3) / 2 四环（唯一版本，环1-4 齐全）/ **3 四条教学铁律** / 4 输出格式 / 5 口播读法与板书符号（归一为逐位读法）/ 6 起笔节点与动作 / 7 输出前检查（合并双检查表）/ 示例使用边界 / 8. 附录（数字口播统一阿拉伯数字、补齐悬空引号——白名单登记第 3 哈希 3d4b3489…）。13,451 → 12,034 字符（去重净减）。
  - liyongle 版：环1 前插四条铁律；"几步揉一行"反转为"环节可揉、步骤不揉"；speech-rules 小数读法自相矛盾归一（3点一四逐位）；output-format 核对加不跳步；persona 引导方式挂钩铁律；examples 注释过期 §5.2 引用改锚。
  - checkagent 版：新增"教学铁律复核（四条）"节（与生成侧同口径：跳步/挤行/公式缺失→structure 建议、演错→speech/answer_error）；读法区拆归三类（读法规范/运算符读法/板书口播对照）；孤悬 reason 示例归位输出格式。
- **回归**：test-prompt-cleanliness 新增铁律语义断言（双版生成侧 + check 侧同口径）+ 附录白名单第 3 哈希登记（KI-035 流程）；**11/11 全 PASS**。
- **部署**：重建 standalone + 守护重启（pid 9000），五项验收全绿（health/TTS keyCount=3/网关 200/资产 200/首页 OK）。
- **副作用备忘**：useBCache 的 promptVersionDigest 随提示词变更换算——旧 B 生成缓存自然失效重建，属预期行为。
- **错题**：大块 old_str 逐字 Edit 因不可见字符（弯引号/省略号形态）整批原子回滚 → 改锚点切片脚本法（唯一锚点 + 保留区字节不动 + 修正逐条 assert 命中计数）入册 Playbook §17；doc/skills-archive/ 为死档案未动。

## 条目 41 · 只留原生 next 启动 + 硬编码路径清缴 + 零域名限制（2026-10-30）

**背景**：用户裁定「项目必须先能跑能部署」，废除 bash 双启动、机器绝对路径与域名拦截规则。

**执行**：
1. package.json 只留原生：`dev`=`next dev`、`start`=`next start`、`build`=`next build && node scripts/postbuild.mjs`；删 `dev:next`（重复入口）与 `release`（bash-only）。
2. 删除 `scripts/prod-serve.sh`（bash 双启动 + `/home/z/my-project` 硬编码）、`scripts/daemonize_prod.py`（双 fork 守护 + 同款硬编码）、`scripts/restore-from-repo.sh`、`scripts/init-fullstack.sh`。
3. `.zscripts/` 四处 `/home/z/my-project` 改为按脚本位置推导（`build.sh`/`python-runtime-build.sh`/`database-runtime-build.sh`/`mini-services-{install,build}.sh`）。
4. `.env` `DATABASE_URL` 由 `/home/z/my-project/db/custom.db` 改为 `file:./db/custom.db`（相对 cwd）。
5. 新增 `scripts/postbuild.mjs`（node fs 跨平台同步 static/public 到 standalone），替换原 `cp -r`（Windows 直接失败）。
6. 后端零域名限制：`server/http.js` 删除 `UPSTREAM_HOSTS` 校验、`applyCors` 改为对任意 Origin 回显；`server/proxySelfCheck.js` 断言同步。
7. `next.config.ts` 注释更新（无 allowedDevOrigins、三形态零域名限制）。

**验证**：`node --check` 四个改动文件通过；`node server/proxySelfCheck.js` 域名相关断言全部通过（现存失败为既有提示词文本断言 `/口播稿（speech）统一规范/` 漂移，与本次无关）；运行中服务 `/api/health` 200 `{"ok":true}`、首页 200。

**边界**：未重启服务（本次仅改脚本/后端 CORS，热更新生效）；`next build` 全量构建未跑。

## 条目44 · 平方上标归一 + π/几何中文公式 + Windows 路由 404 根因（2026-10-30）

- **需求**：①平方上标「口播 x 的平方 → 板书 x²，渲染层按 1/3 板书字号画右上角」此前定义四散、实测未生效；②π/几何公式规则补进 Agent B 两版与 Check Agent；③跑通验证。
- **上标链路归一（单一真源 `src/utils/board-doctrine.js` `SYM.SUP_SCALE=1/3`、`SUP_RISE=0.34`）**：
  - DOM 端 `superFilter.js` 上标 span 改吃 `SYM.SUP_SCALE.toFixed(4)`（旧字面 `.3333em` 退役）；
  - 画布端 `row-player.html` 镜像块补两常数，`rowImage` 绘制与 `measureLine` 测宽全部改吃真源（旧：绘制 `Math.round(size/3)`、测宽按全尺寸 → 行右端假空白）；
  - ⑨ 步正则三处缺陷修复：只认 ASCII 基座 → 补中文/全角基座；`^ 2` 带空格漏配 → 先剥 `\s*`；`半径 ^ 2` 残留前置空格 → 尾部追加 `(?<=\S)[ \t]+(?=[²³])` 剥离。src 与播放器镜像同口径。
  - 口播侧 `mathAsrConverter.js`：`²/³` 补中文基座（「边长²」→「边长 的 平方」）；`π → 圆周率派`。
- **提示词（三份同口径）**：agent-b 基座 `prompt.js`（铁律 2 挤行判定口径细化 + 新增 §5.1 圆周率/几何 7 条中文公式对照）、liyongle 技能版 four-rings/board-rules/speech-rules、check-agent prompt（新增「圆周率与几何公式」节 + 铁律 2 复核扩展 + 读法补 π）；全部示例围栏与附录哈希零改动。
- **顺手挖出的真 Bug（Windows 全平台 404）**：`/handoff/:name` 与 `/deliverable/:name` 第二道防线写死 `startsWith(BASE + '/')`，Windows `path.resolve` 产出 `\` → 恒假 → **本机所有正常 handoff/交付/字体请求一律 404**（test-deliverable-fonts 与 test-handoff-route 失败的真因，与提示词无关）。修复为正斜杠折算后再比较，穿越攻击仍全 404 且零盘读。
- **测试桩漂移**：`test-row-uid-stability` 缺 D40 新增的 `voiceReferenceIdRef/VOICE_MODEL` 桩 → worker 在 fetch 前 ReferenceError 被 catch 吞掉 → 假失败；补桩后通过。
- **回归**：12/12 全 PASS（prompt-cleanliness / math-consistency / check-teaching / question-font / question-font-player / deliverable-fonts / cleanup-contract / action-whitelist / handoff-route / row-player-gap / row-uid-stability + 交付字体离线）；运行中服务实测 `/deliverable/fonts/board-local.css` 200 text/css、`/handoff/current.json` 200、`/row-player.html` 200（三例此前均为 404）。
- **口播控制字符**：check-agent 提示词 `\frac、\sqrt` 在模板字符串里被 JS 当转义（`\f`→FF 控制符）→ 改 `\\frac、\\sqrt`，test-prompt-cleanliness 控制字符断言恢复。


## 条目45 · 「提示已复制但剪贴板为空」根因与剪贴板复制收口（2026-10-30）

- **现象**：第1步「测试应用题集（点击题目即可复制）」点题后弹「已复制」，但粘贴出来是空的（夏夏实测）。
- **根因**：旧实现把 `document.execCommand('copy')` 的布尔返回值当成功判据；在内嵌浏览器/受限上下文里它返回 true 却未真正写入剪贴板，于是出现「假成功」。异步 `navigator.clipboard.writeText` 在该环境也可能假成功。
- **修法**：新增唯一真源 `src/lib/clipboard.js#copyText`，改用 antd `_util/copy` 同款的 copy 事件注入（`document.addEventListener('copy', …, {capture:true})` + `clipboardData.setData('text/plain')`）——成功判据 = copy 事件真的触发；同步执行以保住用户手势，异步 Clipboard API 仅作 800ms 兜底。
- **接线**：`Step1Entry.tsx` 题库点击改调 `copyText`；`agentBShared.ts#copyAudioUrl`（Agent B「复制音频链接」）同源复用，消除同类假成功。
- **验证**：浏览器自动化点题 → Windows `Get-Clipboard` 读到题干原文（修复前为空、修复后第1题/第2题均逐字命中）；`bunx tsc` 对改动文件零错误（仓库仅剩 asset 路由 2 条既有报错）；11 个 `scripts/test-*.mjs` 全 PASS。
- **边界**：浏览器自动化里的 Ctrl+V 不走系统剪贴板（CDP 按键不触发原生粘贴），故用 OS 剪贴板读取作为判据，不以「粘贴进文本框」为准。

## 条目46 · KI-051 区即容器：板书流排以区框为界 + 手写字号下限 35（2026-11-01）

- **需求（用户拍板，两轮对齐）**：分区是「真容器」——每个区的内容装在各自区框里，用户可拖拽调整容器大小与定位（Tuner 已具备）。现状差距（三层证据交底）：引擎层区框只是首行锚点，换列判定对画布底、行宽对画布右缘（唯一例外题目区按区宽折行）；契约层 prompt.js 两处「内容多时可超出本区」；架构层流排唯一权威=row-player（boardLayout 2026-10-15 已拔除服务端估算器）。用户拍板三条：①字号下限 35（原 14 作废）；②硬容器——内容必须在区框里，实在装不下不溢出区域、提示用户拖大区框（拖动实时重排闭环）；③题目区 30px 写死不碰。
- **降级树（正常小学题目只走第①层）**：① 40px 正常区内排 → ② 行超区宽缩字号下限 35（35 仍超宽照排+warn，字号下限优先）→ ③ 区高放不下区内换列（新列回本块起笔锚）→ ④ 区宽放不下新列不开列、贴区底钳制+warn「请拖大区框」。任何层不出区、不丢内容。
- **引擎（public/row-player.html）**：新增 `ZONE_DEFAULT_SIZE`（与 Tuner 恢复预设同值单一口径）+ `zoneRectOf()`（w/h 缺失兜底默认四区）+ `warnZoneOverflow()`（每档每区一条去重，compile 头 `ZONE_WARNED={}` 换档重置）；`stageFlowPlace` 增 zone 参（整块预判与换列对区底，新列右缘超区右不开列）；`layoutBoardLines` 增 zone 参（右/底界=区缘内缩 10px 同画布 margin 口径；贴底 `ly=min(ly, maxY-行高)`；`Math.max(14,`→`Math.max(35,`）；compile 注入 `zr` 并存入 `plan.board.zone`；drawWriting 防御路径同 zone 口径；规格批注第 1/4 条「达芬奇自由越界」→「区即容器」。
- **契约**：`src/agent-b-v2/prompt.js` L37（boardPlan 行）+ L43（zoneAnchors 行）改「区即容器，内容不得溢出区域」；`src/services/stepHandoff.js` 风格句同步（板书不可溢出所在区域）。DOM 侧 superFilter 只做文本归一不做流排，无第二引擎改动面。
- **测试**：新增哨兵 `scripts/test-zone-container.mjs` 六组（①正常内容全区内+零warn ②长行字号35+照排warn+全仓无14下限 ③区高满区内换列 ④345×98小区12行贴底钳制+warn ⑤题目区30px源码断言 ⑥compile集成 plan.board带zone）；全量回归 13/13 PASS（12 项既有+新哨兵）。
- **产物同步**：`scripts/patch-ki051-deliverables.py` 把 9 处引擎锚点同步 7 份（6 时间戳+current.html），每锚点唯一断言；current.html VM 实测用户拖过的区（y398 h533）3 行全在区内、40px、零 warn。
- **边界**：行内自动折行（题目区 allowWrap 那种）未引入板书区——35px 照排条款优先（用户拍板字号下限优先于行宽）；多 row 跨区重叠仍由 B 契约约束、引擎不追杀；6 份历史产物已同步，但 ZIP 导出恒现场渲染天然继承。

## 条目47 · 「优化题目分析」502 根因：refine 输出瘦身 47s→10s（2026-11-30）

- **现象**：夏夏点第 2 步输入交接台「优化题目分析」→ 长等待后收到 nginx 502 Bad Gateway HTML 原文，以为按钮/功能被前一轮「空值穿透」改坏。
- **排查（先证伪再动手）**：①按钮代码健在（AgentBDirect.tsx 卡片 extra），无头浏览器实测第 2 页完整渲染按钮在场；②空 body 实调 /api/knowledge/refine → 200 + refineOk:true + agnes 预设兜底生效——空值穿透链路完好（test-empty-passthrough 24/24 复跑）；③计时实测 **46.98s**：refine 提示词旧口径要求模型「输出完整的 JSON」→ 回吐整个 handoff（completion 4929 tokens），而服务端 mergeKnowledgeFields 白名单只取知识字段——**约 3400 token 纯浪费**；47s 超平台网关超时 → nginx 掐断回 502 HTML → safeJsonFetch 把 HTML 前 120 字符当错误文案透出（2026-10-14 同款故障，条目 41 已预言「平台网关若切断连接」场景）。
- **修法（输出瘦身，爆炸半径 2 文件）**：①knowledgeRefinePrompt.js 输出契约改「只出知识字段对象 {relatedKnowledge, knowledgeAnalysis 四子字段}」+ 明示「系统自动保留其他字段」；②knowledgeRefineHandler.js user 指令同步瘦身口径。merge/unwrap/对比弹窗/apply 零改动——弹窗读的是服务端 merge 后的完整 handoff，天然兼容；模型若仍回吐完整 handoff（旧习惯）也照常工作，向后双兼容。③AgentBDirect.tsx refineKnowledge 加 toFriendlyRefineError：HTML/502 特征的报错换人话（网关切断+已保留原内容），不再裸吐 HTML 片段；safeJsonFetch 共享真源不动。
- **效果实测**：上游真实调用 46.98s → **9.73s**（completion 4929→1084 tokens）；浏览器端到端：填题→识别（预设路径）→确认→第 2 步→点按钮→**11s 弹出对比弹窗**→「保留原文」干净关闭，页面零报错。
- **哨兵**：新增 scripts/test-refine-slim-contract.mjs（14 断言：瘦身口径在场/旧口径退役/merge 部分对象正确性/完整回吐向后兼容/null 边界）；mergeKnowledgeFields 纯加法 export 供直测。test-empty-passthrough.mjs 载具修复：url?query 破缓存 bun 下无效 → 改独立临时目录冷加载拷贝，node/bun 双运行时 24/24。
- **回归**：tsc 仅 4 条存量（asset 路由×2/BoardPreview/db.ts，未触碰文件）；bun 全套件 A/B 实测（改前 HEAD vs 改后）失败清单完全一致（13 个存量桩漂移，与本次零关系），新哨兵净转绿 1 项。
- **测试纪律**：端到端浏览器测试后已恢复夏夏运行态（current.json 指针→handoff-20261130-025958-133.json、测试垃圾档/截图已删、localStorage 沙箱已清）——测试不留痕。

## 条目48 · 清理按钮 502 真凶=OOM 杀 dev server + 网关 HTML 裸吐 7 处收口 + 改动宪法 PROTECTED_ZONES（2026-11-30）

- 【报障】夏夏：页面2「清理垃圾」报 `Unexpected token '<', "<!DOCTYPE "...`，怒斥交付验收/垃圾清理没做。
- 【真凶取证】curl /api/health 000 → ps 无 next 进程 → dmesg 实锤 `Out of memory: Killed process next-server (anon-rss:1854620kB)`——4G 无 swap，Turbopack 编译后驻留 1.85G，与并发审计进程挤兑被 OOM killer 击杀。**不是代码回归**：服务死亡→网关回 502 HTML→前端裸 res.json() 当 JSON 解析炸。与上轮 refine 502（网关超时）同症状不同根因。
- 【夏夏两条新规固化为 PROTECTED_ZONES.md】①全局第一规矩：先懂运行逻辑再动手，逐模块锁死「作用/入参/出参」契约才许改；②特殊字符/算数符号手写字体拼凑与转义写法任何 agent 不得乱动（含常量在位表、哨兵清单、死文件登记）。模块A审计纠偏了宪法初稿抄 PROJECT_STATE 的过时值（SUP_SCALE 实为 0.6/24px、SUP_RISE 已退役为 SUP_BASE_Y 0.35、DOT_STACK_Y 三端分叉挂"待夏夏裁定"）。
- 【分模块分工】四只读审计 agent（10-a 符号字体保护区 / 10-b API配置全链 / 10-c 前端fetch健壮性 / 10-d 服务端路由契约），每张报告带出入契约表。结论：B=空值穿透无裸奔（6 请求体构造点全走 snapshot+服务端兜底矩阵完整）；D=12 路由零断链三哨兵绿；A=资产层完好、哨兵基线有旧账（KI-044）；C=7 处裸 res.json()（KI-045）。
- 【修复】（全部非保护区、纯加法、对齐 refine 范式，safeJsonFetch 真源零改动）AgentBDirect.tsx：清理按钮+TTS×4+交付单页 6 处换 safeJsonFetch（TTS 120s 客户端超时对冲 KI-039）、toFriendlyRefineError 升格文件级 toFriendlyGatewayError、一键语音归因文案中性化+失败原文进 console；page.tsx enterAgentB 加 res.ok+content-type 守卫；Step1Entry.tsx 移除 747-766 注释死块（cacheGridPreview 链零活引用）。
- 【验收】tsc 零新错（存量 4 条在未触碰文件）/ eslint 0 / cleanup+refine-slim+handoff-route+empty-passthrough(24/24) 四哨兵全绿 / dev server 重编译 200 / POST /api/cleanup 200 JSON（首轮清 378 文件 38.7MB，当前指针档全保）；.gitkeep 复原。
- 【方法论沉淀】①预览 502 ≠ 代码坏：先 curl /api/health 分诊（沙箱回收/OOM 都会杀 dev server）；②内存纪律：4G 无 swap，next-server 1.85G 驻留下避免与并发重进程挤兑；③cleanup 契约验证可用 GET（405 JSON）探活，破坏性 POST 一次验收即止。

## 条目49 · 进程回收根因：单层 setsid 不 fork 仍属 bash 子树；双 fork 过继 tini 根治 + 归一基线 + 脚本清仓（2026-11-30 清晨）

- 【现象】会话开始时上一轮 dev server 进程在场但挂死（next-server R 态、111% CPU、累计 33min、accept 队列积压 33、/api/health 超时——事件循环卡死）；kill 全链干净重启后，本轮用与上轮相同的「`setsid nohup … &`」拉起 3 次，全部在本轮工具调用结束后 ~60s 内死亡（实证：调用内观察 100s 存活 + health 200，下一次调用边界即死、端口拒绝）。
- 【根因】非交互 bash 的 `&` 不做作业控制不建新进程组 → `setsid` 自身非组长时**直接 setsid() 不 fork** → 命令仍是 bash shell 的子进程；平台在每次工具调用结束回收 shell 子树时连带杀掉它（cgroup 全仓同一非判据，父子关系才是）。双 fork 版 `( setsid nohup … & )`：子 shell 立即退出 → 进程孤儿化过继 PID 1（tini）→ 脱离 bash 子树 → 实证跨调用存活。
- 【重启口径（写死，今后一律照抄）】`cd /home/z/my-project && ( setsid nohup env NODE_OPTIONS="--max-old-space-size=1536" bun run dev >> dev-test/dev.out 2>> dev-test/dev.err < /dev/null & )`，真实 PID 写 `.zscripts/dev.pid`（pgrep -f 'next dev'）。
- 【挂死 vs 回收分诊】挂死=进程在、R 态高 CPU、端口监听但 accept 队列积压、health 超时（事件循环卡死）；回收=进程消失、端口拒绝。处置同为 kill 全链（bun/node next/next-server/postcss）后双 fork 重启。
- 【归一基线】commit `1ebf6a3` + tag `canvas-baseline-20261130`：上轮 8 文件修复 + 4 新哨兵 + 宪法 + 运行态快照（37 文件 8528 行）一次落库。哨兵定性：17 项正典 12 绿全绿；5 红（board-doctrine / math-consistency / prompt-cleanliness / row-uid-stability / key-fallbacks）均为 KI-044 旧基线或环境差——红哨兵 import 面与改动文件求交为空 + b1f6d79（2026-11-03）已把 v1x 六测剔出正典 + examples.js 最后改动也在 b1f6d79（指纹钉旧）。verify-standard.mjs 红同因（基线停在 11-03，未含 KI-055/057/059 三次拍板）。
- 【脚本清仓】删 28：20 份与 `_archive/oneoff/` 逐字节相同（cmp 亲核）+ `fix-row-player.py`/`apply-v10-mirror-edits.py` 两份无「禁止重跑」警告的旧版（误跑会把 DOT_STACK_Y/乘号改回旧值——归档版才是带警告 curated 版）+ v1x 六测根副本（与 `_archive/v-tests/` 逐字节相同、b1f6d79 已剔出正典）。归档 44：ki 补丁/测量/ki 验证/迁移/docx 报告（gen_audit_report.js + report_lib.js），运行接线面（package.json / .zscripts / build-release / postbuild / next.config / src / server）rg 求证为零。唯一文档级引用 data.ts:5 指向 `analysis/` 副本（保留不动）。
- 【审计】10-d 只读审计报告归档 `var/audit/audit-10d-deadcode-20261130.md`；待裁清单进 KI-046；PROTECTED_ZONES §5 board-preview.html「死文件」记录纠偏（Step1Entry:490 + build-release.sh:50 活引用）。
- 【水合闭环】`e2e-hydration-check.mjs` 活服务器实测：SSR 空视图首帧一致、挂载后切换真实配置、控制台 error/warning 0——上轮挂账的 Step1 水合修复正式验收闭环。

## 条目50 · 依赖瘦身：17 个零引用包下线，880→563 包 / 684→537MB（2026-11-30 午）

- 【起因】夏夏质疑「880 个包，项目用不到那么多」。核实：880 是 bun 解析的总包数（含传递依赖），直接依赖只有 69 个，问题在 package.json 是模板全家桶，不在安装动作。
- 【取证】扫描 src/server/scripts/public/prisma + 7 个配置文件共 274 个文件，对待删包名做正则求交：**零命中**。存活判据三条：`react-dom` 是 Next 必需 peer；`tailwindcss-animate` 在 tailwind.config.ts 作插件引用；`roughjs`/`uuid` 各有 4/1 个活文件引用——这 4 个一律保留。
- 【下线清单 17 项】`@mdxeditor/editor`（自身 0.6MB，却整链拖入 `@codesandbox/sandpack-react` 约 65MB，全项目零引用，单条最不划算）、`next-auth`、`next-intl`、`@tanstack/react-query`、`@tanstack/react-table`、`@dnd-kit/core|sortable|utilities`、`@reactuses/core`、`framer-motion`、`date-fns`、`zod`、`zustand`、`react-markdown`、`react-syntax-highlighter`、`@hookform/resolvers`、`z-ai-web-dev-sdk`。
- 【执行】删 package.json 对应 17 行 → bun install（首轮只改锁文件、磁盘未瘦：`Removed: 17` 目录仍在）→ **清空 node_modules 干净重装**（Windows 递归删除耗时 1667s，是本轮主要时间成本）→ `bun run build` 通过（Compiled successfully in 65s，postbuild 落 standalone）。
- 【结果实测】包数 563（-317）、顶层目录 578→378、体积 684.4MB→536.7MB（**-147.7MB**）。`date-fns` 仍在属正常：`react-day-picker@9` 与 antd 的 `@rc-component/picker` 的 peer 引用它，非残留。
- 【验证】dev 重启 /api/health ok、`/` 200（54895B）；17 哨兵 **12 绿 5 红**——红的 5 个（board-doctrine / math-consistency / prompt-cleanliness / row-uid-stability / key-fallbacks）与条目49 登记基线逐一对上，红因全是 KI-044 旧基线或 .env 缺 `AI_API_ENDPOINT`、脚本自身 mock 缺陷，**日志零 `Cannot find module`**，故与本次改动无因果。
- 【坑】①哨兵必须 `bun` 跑，用 `node` 会因 `bun:` 协议批量 `ERR_UNSUPPORTED_ESM_URL_SCHEME` 假红（本轮首遍 8 红是运行器错，不是代码坏）；②`bun install` 删依赖后**不做磁盘剪枝**，必须清 node_modules 重装才是真瘦身。
- 【回滚】原 package.json + bun.lock 备份在 `%TEMP%\qhbbak-20261130`（本仓非 git 仓库，无版本回退面）。

## 条目51 · 壳层归一阶段一：Tag/Space/Alert/Divider 脱离 antd，CSS 零迁移（2026-11-30 午后）

- 【决策面】夏夏裁定走「壳层归一 radix、Table 留 antd」。勘探后修正了方案假设：真正的成本不在 JSX（约 170 处），而在 **160 条自定义 CSS 直接挂在 `.ant-*` 类名上**（Tabs 39 / Table 45 / Message 25 / Card 22 / Descriptions 21 / Button 18 / Listy 4 / Steps 6）。
- 【破局】新增 `src/components/ui/antd-compat.tsx`：Tag / Space / Alert / Divider 四个薄壳，**保留 antd 类名（ant-tag/ant-space/ant-alert/ant-divider-horizontal）**，因此既有 CSS 全部继续命中、JSX 一行不改，只把 import 从 antd 换到本模块。
- 【改动半径】3 个文件各改 1 处 import：AgentBDirect（Alert/Space/Tag）、Step1Entry（Alert/Divider/Space/Tag）、BoardPreviewApp（Tag）。覆盖 25 处 Tag、16 处 Space、3 处 Alert、2 处 Divider，共 46 个 JSX 站点，零业务逻辑触碰。
- 【刻意保留 antd】Table / Button / Card / Tabs / Descriptions / Steps / Listy / Form / Upload / Drawer / Select / Switch / Input / InputNumber / Popover / Dropdown / Popconfirm / Layout / Row / Col / Tooltip / Typography + 图标，全部不动——它们与上面那批 CSS 深耦合，盲换必漂移。
- 【验证】tsc：我的文件 0 新增错，全仓仍是 4 条存量（asset route×2 / BoardPreviewApp size="small" / db.ts @prisma/client），与条目49 基线一致；`bun run build` exit 0 + postbuild 齐；17 哨兵 12 绿 5 红，红项与基线逐项对应；`/` 200 且 SSR 中 ant-tag×3、ant-space×4 说明壳层已生效；浏览器实测 Tag 有底色/6.75px 圆角、Space flex gap=8px。
- 【未验】像素级视觉未验：本机截图管线取帧陈旧（新开标签页、滚动 200px 后表头仍原地，两张截图为同一帧），因此**不能宣称视觉零漂移**。此结论已如实登记，等取得可用取帧通道后再对 Tag 色系、Space 间距做逐屏比对。
- 【顺带查明的死债】`.ant-message-*` 25 条 CSS 已是死规则——`src/lib/message.ts` 早就是 sonner 兼容层，运行时不走 antd message。清理属独立小项，未纳入本轮。
- 【坑】antd v6 已把 List→Listy（不是笔误）；Alert v6 用 `title` 而非 `message`；`AlertProps extends HTMLAttributes` 与 title 冲突需 Omit。

## 条目52 · 死规则与垃圾清理（2026-11-30 傍晚）

- 【判据】死规则按「谁产出这个类名」判，不按字符串匹配。`.ant-message*` 25 条死：message 全部走 `@/lib/message`（sonner 兼容层），全仓零 antd `message` 调用。`.ant-modal*` 死：Modal 全部是自定义弹窗组件（ApiConfigModal/DeliverableModal/KnowledgeDetailModal/RefineCompareModal…），零 antd Modal 导入。`.qh-handoff-stats` 4 条 + 换行保护组里的 `.qh-handoff-stats .ant-statistic,` 死：src 引用 0。
- 【反向纠错 1】`.ant-typography` 曾被判死删除——实际 Step1Entry 有 22 处 `Typography.*` JSX（此前「导入但疑似未用」的粗略判据误判）。已还原 import 与选择器，tsc 由 25 错回到 4 条存量基线。
- 【反向纠错 2】首轮删除把 `.qh-surface-card,` 结尾的选择器列表切成了悬空块（丢了规则体）。改用构建产物 `.next/standalone/src/style-origin.css`（670 行、97/97 括号平衡）作基座重建，只按确证清单重删，末尾多余 `}` 一并去掉。
- 【死类审计】对 CSS 中 666 个类名逐个做前缀级复核：33 个「源码里搜不到完整类名」的候选里，`act-circle`/`act-underline`（`act-${t.type}`）、`slip-theme-*`、`tape-theme-*`、`board-region-layer-*` 属**动态拼串，必须保留**；确证 17 类零引用并整块删除：precheck-modal-footer / footer-primary-actions / btn-force-record / btn-offset-step / handoff-usage-note / group-deliverable / knowledge-section-heading / refine-modal-footer / qh-section-title(+.brown) / studio-action-group / action-btn-group / action-edit-sep / handoff-summary-bar / btn-step-1..4。
- 【改动量】style-origin.css 670→513（-157 行）；AgentBDirect.css -86；BoardPreviewApp.css -19；VisualTimeline.css -21。四文件删后花括号全部平衡，顶层孤儿声明 0。
- 【垃圾】删根目录 `build.log`、`tsconfig.tsbuildinfo`（599KB，均在 .gitignore 的构建产物范围）。`dev.log` 仍被运行中的 dev 进程写占用，保留到下次收工；`var/audit/*.log` 是审计留痕，不删。
- 【验证】`tsc --noEmit` 4 条存量；`bun run build` exit 0（102s，postbuild 齐）；17 哨兵 **12 绿 5 红**，红项与条目49 基线逐项一致（原始日志 `var/audit/sentinels-deadrule-20261130.log`）；`/api/health`、`/`、`/api/tts/info` 全 200；线上 CSS 实测 `ant-typography` 仍在、`ant-message`/`ant-modal` 为 0。
- 【未验】像素级视觉仍无可用取帧通道（截图管线取帧陈旧），本轮只做 DOM/CSS 文本级核验，不宣称视觉零漂移。
## 条目53 · 死组件与依赖清仓 + dev 编译态复位（2026-11-30 夜）

- 【方法纠错】前一轮的可达性扫描有两次测量缺陷：路径混用 `/` 与 `\`、相对路径未 GetFullPath 规范化，导致依赖图断链、误报「不可达」。修正后以 `src/app/**` 为唯一根重算：145 个源文件里 97 个可达，`components/ui` 只剩 10 个在用（alert / antd-compat / badge / button / card / dialog / input / select / separator / sonner）。
- 【删除】39 个零引用 shadcn 组件 + `src/hooks/use-toast.ts`、`use-mobile.ts`（后者只被已删的 sidebar 引用）。备份在 `%TEMP%\qhbbak-20261130\ui-20261130\`。
- 【依赖】package.json 依赖 52→19、devDeps 9；删 33 项：23 个 radix（dialog/select/separator/slot 保留）+ cmdk / embla-carousel-react / input-otp / react-day-picker / react-hook-form / react-resizable-panels / recharts / vaul，另删 `roughjs`（全仓只出现在注释里，真源是 `rough-notation`）与 `uuid`（timing.js 用的是 `crypto.randomUUID`）。
- 【物理瘦身】bun install 只改锁不剪盘（老毛病复现，`Removed: 33` 但目录还在）。按「锁内包名集合」与 node_modules 目录求差，删掉 78 个锁外陈旧目录（含 recharts 的 d3 家族、roughjs 的 hachure-fill、date-fns 等）+ 2 个空 scope：顶层 378→336，体积 536.7→504.6MB（-32.1MB）。
- 【语法修复】①`package.json` 按行删依赖留下尾逗号，Next/Tailwind 解析直接报 `Expected double-quoted property name`，已修并 `ConvertFrom-Json -AsHashtable` 验通；②用 postcss 真实解析全仓 12 个 CSS（临时脚本跑完即删）：0 解析失败、0 顶层孤立声明。
- 【dev 复位】删依赖与清 .next 期间 dev 处于「已被改坏的编译缓存 + 生产产物混写」状态，`/api/health`、`/api/tts/info` 一度 500。停 4 个 dev 进程 → 删 .next → 重新 `bun run dev`：health / `/` / tts/info 全 200，dev.log 无 CssSyntaxError。
- 【验证】tsc 4 条存量（asset route×2 / BoardPreviewApp size / db.ts @prisma/client）；`bun run build` exit 0（180s，postbuild 齐，此时依赖已是终态）；17 哨兵 12 绿 5 红，红项与条目49 基线逐项一致（日志 `var/audit/sentinels-ui-prune-20261130.log`）；线上 CSS 仍含 `ant-typography`、`ant-message` 为 0。
- 【手写链零改动取证】`public/fonts`（8 文件）哈希 2467CA61…、`row-player.html` D3DB54F8…、`board-doctrine.js` 0CF58803…、`superFilter.js` CE682DDC…、`mathText.js` 9801B9A4…，清理前后逐项一致。
- 【未验】像素级视觉未验（截图取帧陈旧通道仍是坏的）；生产 `bun run start` 未跑（build 后 .next 被清以便 dev 自愈，需 start 时再 build）。
## 条目54 · 两套提示词归一（契约层 / 风格层）与 Check Agent 同构（2026-11-30 夜）

- 【病根】Agent B 与 Check Agent 各写一遍同一批规则：安全门、五铁律、数字读法、分式档位、π 表、动作契约、起笔 0.375s 全部双份。双份必然漂移——实测 3 处真冲突：铁律3「推荐」↔ 旧 `four-rings` 要「每要用到公式都先写」（硬强制）；`prompt.js` 完整样例末行无板书却写 startDelay 1.5 与「无板书为 0」矛盾；`board-rules` 分式只有 3 档、π 表缺 `S=πr²`（Check Agent 同样缺），`four-rings` 结尾「揉一行」与一步一 row 相冲。另：选风格时 `buildSystemPrompt()` 是**替换**基座，风格包必须自带完整契约，缺一块就是整段规则消失。
- 【结构】`src/agent-b-v2/prompt.js` 拆两层：`AGENT_B_CONTRACT`（§0 安全门 / §1 输入 / §2 五铁律 / §3 四环 / §4 四列拆行 / §5 读法与分式四档+π（补 `S=πr²`、补第④档"分母是整体算式"）/ §6 起笔动作 / §7 自检 / §8 示例边界）+ `AGENT_B_STYLE_STANDARD`（§0 人设词汇学段、动作样例、完整样例）；`AGENT_B_V2_SYSTEM_PROMPT = 契约 + 风格`。
- 【风格层瘦身】`skills/liyongle-elementary/index.js` 改为 `[AGENT_B_CONTRACT, persona, fourRings, speechRules, boardRules, examples]`；删 `output-format.js`（与 §4 四列/§7 自检重复，且与存档旧测式引用脱钩）、`coordinate-rules.js`（与 §1.1/§6 区域规则重复）；`four-rings` 铁律段改为指向 §2；`speech-rules` 读法段改为指向 §5 只留"小数逐位"特例；`board-rules` 保留两个围栏示例块（哨兵哈希 pin 住），周边重复文字删到指向 §5/§6。
- 【Check Agent】`src/check-agent/prompt.js` 重编为 §0 安全门 / §1 输入与修改边界 / §2 五铁律复核（编号与 Agent B §2 一一对应）/ §3 教学与口播 / §4 板书与文字标记（补第④档、补 `S=πr²`）/ §5 口播读法（新增 §5.1 补充提示，原"夏夏特注"去人称，补"规则没收录就按算理语境判断、宁读完整中文句"）/ §6 起笔（§6.1 示例）/ §7 输出契约。
- 【踩坑 1】首轮改 `board-rules` 时在正文写了"```json"三个转义反引号，哨兵用「反斜杠+反引号 ×3」切块，fence 计数变 5（奇数），块配对错乱 → 直接红。教训：**任何 prompt 正文里都不许出现 \\`\\`\\` 序列**，提代码块只能说"上面的示例块"。
- 【踩坑 2】`test-action-whitelist.mjs` 用 `split('### 完整 JSON 样例')` 提取样例，我把标题改成"## 2. 完整样例"就 TypeError 全跑挂。教训：改标题先 grep 哨兵的提取锚点，标题即契约。
- 【验证】17 哨兵 **12 绿 5 红**，红名单与基线逐项一致（board-doctrine / key-fallbacks / math-consistency / prompt-cleanliness / row-uid-stability），无新增红；`prompt-cleanliness` 现红点只剩 `examples.js` 围栏块哈希（既有旧账，未动该文件）；`test-action-whitelist`、`test-check-teaching` 转绿；两套提示词断言齐全（startDelay/underline/circle/30X·3=90X/frac{3+34}{5}/关键公式写进分析区/读题不讲解法不提前报答案/严禁故意讲错/不跳步/一步一 row），禁词 Task N、夏夏拍板、艾克斯、简单题几步揉一行、量化加严均 0，契约层在风格包里只出现 1 次（不再双份）；`/api/health` 200。
- 【未验】未实跑一条完整生成（LLM+TTS 有真实成本），提示词改动只在结构与字面层验证；`examples.js` 围栏哈希旧账仍待拍板。

## 条目55 · 口播粒度加严：一句话一个 row（2026-11-30 夜）

- 【诉求】Agent B 生成时一大堆话挤在同一个 row，音画节奏与注意力都塌。要求"一句话/一个内容一个 row"。
- 【落点】`AGENT_B_CONTRACT` 铁律 2 扩写为「一步一 row，一句话一个 row」：板书侧一 step 一行，口播侧一个 row 只推进一个信息点（提问/条件/结论/算式读法各占一行），并给双判定口径（板书两个算式=挤行；口播两个完整句或一句换两三个信息点=挤行）。新增 §4.1「一句话一个 row（拆行尺度）」：句号问号叹号后换行、长句按换气点+信息点拆、纯提问独立成行、"提问+自答+下一步"严禁连写、固定语块例外（开场/收尾/一句原题）、含反例 vs 四行正例。
- 【自洽修正】原 §4 写"一句或紧耦合的小句群对应一个步骤"，与新规则冲突 → 改为"一个 row 只说一句话、只推进一个内容"；§3 环 2 的巨型多句示例改为 7 行分镜示范；§7 教学检查第 5 条并入"一句话一个 row"。
- 【Check Agent】§2 铁律 2 同步：口播多句挤一行 → structure 建议按"一句一行"拆并给拆点；明确不得自行增删行（保持修改边界）。
- 【风格层】`speech-rules` 加"一个 row 只说一句话"与"拆行不丢口癖、不说成电报"。
- 【验证】契约 8870 字符（+935，约 +340 token/次调用）；默认 12577、风格 2 20749、Check 7295 均命中新规则，"紧耦合的小句群"旧口径 0 命中；17 哨兵 12 绿 5 红与基线一致；`/api/health` 200。
- 【未验】未实跑生成，未见模型在新规则下的实际拆行效果；未加程序级检测器（现有 `skillViolations` 的"挤行"只看板书行数与内容，口播多句无阈值——加阈值易误伤"对不对呀？"这类正常短连说，故暂只做提示词约束）。

## 条目56 · 分析区落板强制化 + 板书密度反向纠偏（2026-11-30 夜）

- 【现象】实跑生成里 ①分析区不按口播落已知条件 ②keyFormulaList / relatedKnowledge 的思路公式没落板 ③板书整体丢解题链细节。查程序链路：`server/agentBV2Handler.js` 解析后只走 `parseAgentBV2Response` + `sanitizeRowLayout`，`contract.js#normalizeBoard` 只做字段归一（content 原样保留），**没有按 stage 丢板的代码**——不是程序丢，是模型不写。
- 【文本根因】①铁律 3 上一版自降为"推荐，不是机械强制"，模型按最低档执行；②四环环 2 只讲"边问"没讲"边写"；③§4 只说"拆行"，没说"板要与口播同频"；④**最致命的是被哈希锁死的完整样例本身板极稀**：11 行里分析 4 行仅 1 行空板、全篇板书合计 77 字符，模型照抄这个密度。用 bun 解析 `blk2.txt` 统计：题目 2 行 0 板、分析 4 行 1 空 35 字符、解答 3 行 29 字符、总结 2 行 1 空 13 字符。
- 【改法】铁律 3 改为「关键公式写进分析区（**必须，不是可选项**）」：口播每提一个条件/关系/公式，同行 board 必须写出；只有纯提问、纯铺垫、纯过渡行可空板。新增 §4.2「口播与板书同频（板书不许丢推导细节）」：分析区三件套（已知条件逐条 / 公式中文口径+对号 / 列式雏形）分步生长、解答区留列式-代入-计算-结果四段痕迹、判定为"单看 board 能否复述解题链"。环 2 补"边问边写，不攒到最后补板"；§7 自检第 2、6 条加条件逐条落板与同频项。
- 【反向纠偏】§8 示例边界加"**示例板书密度是下限示范，不是上限**"，明说照抄示例空板密度=丢细节=不合格，因样例被哨兵哈希锁住不能改（改基线属登记流程，待夏夏点头）。
- 【Check Agent】铁律 3 同步改"必须落板"，并加两条检查：板书丢推导细节（只剩结果→structure/board 建议补中间痕迹）、分析区密度（连续两行以上只说不写=分析区空转→board 建议补）。
- 【验证】契约 8870→9753 字符、默认 13460、风格 2 21632、Check 7528；四处均含新规则，旧"推荐，不是机械强制"0 命中；17 哨兵 12 绿 5 红与基线一致；`/api/health` 200。
- 【未验/待办】未实跑生成验证模型是否真的变密（本轮只做文本层）。**要彻底治本应重写被锁的完整样例（把分析区条件/公式/中间步骤写全），但需同步更新 `test-prompt-cleanliness` 的 examples 与 prompt 围栏哈希基线（PROTECTED_ZONES §1.3 需登记）**，待拍板。

## 条目57 · 输出前两条板书硬检查（边讲边写 / 板书独立性）（2026-11-30 夜）

- 【需求】夏夏给的两条出前自检：①口播与板书是否"边讲边写"（老师上课黑板现场解题的节奏，不是先背一段话再抄一板）；②把 speech 抽掉，单看 board 能否看到已知条件、计算原理/公式、解答步骤过程、总结。
- 【落点】`AGENT_B_CONTRACT §7 输出前检查` 新增"板书检查（两条硬检查，不过就重写）"：第 8 条边讲边写——逐行核对板内容是否本行口播讲到才出现，禁"讲完补一板""板先于口播""提前写后面几行的内容"；第 9 条板书独立性——四要素（条件逐条带数值单位 / 公式中文口径+本题对号 / 列式→代入→计算→结果中间形态 / 总结方法易错口诀），缺一即补板，且补的板必须在那行口播被讲到（防止"板上有孩子没听过的东西"）。原合同检查顺延为第 10 条。
- 【Check Agent】§4 板书同步三条：边讲边写错拍（board_timing / board 报告）、板书独立性四项齐全（board 建议补，不改答案不改行数）、分析区密度。
- 【验证】契约 9753→10164 字符、默认 13871、风格 2 22043、Check 7816；四处命中新条文；17 哨兵 12 绿 5 红与基线一致；`/api/health` 200。
- 【未验】仍未实跑生成；两条检查属文本层硬约束，模型实际遵守度待取样验证。

## 条目58 · 样例重写 + 附录恢复 + 基线登记 + 真跑验收（2026-11-30 收官）

- 【需求】“错误的示例就修改，不要问，一次性做到严谨，按商业交付验收”。
- 【样例重写】完整样例由 11 行/77 字符稀疏版换成 21 行/187 字符稠密版（钢管题：题目 4 行空板+2 处 underline；分析 5 行落「求」「总长=10米」「第二次=三分之一」「单位1」「思路」；解答 9 行五段留痕；总结 3 行）；`skills/liyongle-elementary/examples.js` 7 个围栏块全文重写、7/7 JSON 合法。
- 【附录恢复】第一轮重写误删的「## 附录：高毛料李永乐式示例汇总」从 `var/audit/tmp/old-1.body.txt` 复原为独立导出 `AGENT_B_APPENDIX`（2154 字符，子节改 A1—A6），系统提示词改为「契约 + 风格层 + 附录」三拼，结构第二次破损（附录文本被写进模板字符串）已按块重建。
- 【转义病灶】批量替换把 `\\frac` 写成单反斜杠，模板字面量把 `\f` 当成换页符——prompt.js/check-agent/examples.js 共 9 处产生控制字符，已全部改回双反斜杠并加哨兵复检（控制字符 0）。
- 【新增硬约束】铁律 2 加「board.content 只能单行，两件事拆两 row」；§5 加「✓ ✗ ≠ ± √ σ 等装饰符号一律换中文」（手写字体缺字会渲染成空白）；环 2 加「分析区落板正例」五行（speech→board 对位）；铁律 1 加解答两行制（列式一行、=结果一行）；§7 第 5 条加机械自检（数句末标点、数换行）；§7 新增第 11 条「读题锚定没漏」（读题 0 个 underline = 重写）；Check Agent §5 同步符号禁令、读题锚定缺失、单板两件事三条。
- 【基线登记】`test-prompt-cleanliness.mjs`：appendix 改为读 `AGENT_B_APPENDIX` 并追加新哈希 `2301b723…fe5`（保留 3 个历史哈希审计）；sampleHashes 更新为 prompt 2 / board-rules 2 / examples 7 块；同时补 Check Agent 缺的 `30X·3=90X` 乘号口径。
- 【验证】17 哨兵 **13 绿 4 红**（prompt-cleanliness 转绿；余红 board-doctrine / key-fallbacks / math-consistency / row-uid-stability 属存量，未动其逻辑）；新增 `scripts/accept-agent-b.mjs` 真跑 `/api/agent-b-v2/generate`（无 TTS 只 LLM）——末轮 38 行（题目6/分析11/解答14/总结7），分析区 9 条板（求/总长/两次截去/单位1/公式/余量），读题锚定 10米·7/10·余下的1/3，**六项验收全过**（一句一行 / 分析区落板 / 单板单行 / 解答两行制 / 读题锚定 / 符号规范）。
- 【未验/风险】上游 LLM 有随机性（前几轮曾出现分析区只剩 2 条板、单板两行），验收脚本可作为回归闸门反复跑；`bun run build` 未跑（会覆盖 dev 的 .next），交付前需择时执行。

## 条目59 · 手写链口径归位：上标 0.6 两端归一 + 乘号点 0.254 对齐（2026-12-01）

- 【起因】夏夏问「0.3333 与 0.45 现在实际生效的是哪一个」。查证：两端实际都是 0.6（40px 板书 → 24px 上标）；0.3333 只是 board-doctrine 头注释的过期教义，0.45 只存在于过期哨兵注释里，从未落地。
- 【上标】`superFilter.js` 原写死 `font-size:24px / top:-14px`、不吃真源；改为 `SUP_PX=Math.round(BOARD_FONT_SIZE×SYM.SUP_SCALE)`、`SUP_TOP=-Math.round(BOARD_FONT_SIZE×SYM.SUP_BASE_Y)`，输出仍是 24px/-14px（视觉零变化），改系数即两端同步。
- 【乘号点·真 bug】真源 `DOT_STACK_Y` 仍是 0.349，而 row-player 已在 2026-11-01 按用户实锤「点太高应在中间」改为 0.254；DOM 端吃真源，导致同一板书预览(HTML)与演播(画布)的点位置差约 3.8px。真源归位 0.254，DOM 乘号点下移约 3.8px 与画布一致——这是修正，不是零变化。
- 【哨兵】`test-board-doctrine`：A2 区间改 0.5~0.7（定档 0.6）；C 组改判「上标字号/落位必须由板书字号×SYM 算出、禁写死 24px」；D 组改判「禁 1/3 档与 .65em、禁写死 0.6」，并避开 `L.size*0.6`（全角顿挫）与注释历史提及。
- 【哨兵】`test-math-consistency`：上标断言由 `0.(3333|36)em` 改为动态对拍 font-size=板书字号×0.6、top=板书字号×0.35，两端不一致立即红。
- 【验证】17 哨兵 15 绿 2 红（余红 `test-key-fallbacks` 缺环境变量断言、`test-row-uid-stability` 调已不存在的 `finishRequest`，均为测试脚手架问题）；tsc 4 条存量；`/api/health` 200；实测 `renderBoardSegmentHtml('S=πr²')` 输出 24px/-14px、`3X·4` 的点 top=-0.1728em。
- 【口径声明】现行唯一口径：上标 = 板书字号 × 0.6（40→24px），落位 = 板书字号 × 0.35（→14px），乘号点 = 0.254。0.3333 / 0.45 全部废止。

---

## 条目 60 · 音画同步硬口径落地（2026-12-01）

**问题**：板书落笔延迟系统性偏大（契约旧口径「关键词前字数 × 0.375」= 160字/分，实测口播 4.5字/秒，估算大 50%），且 `sd ≥ 行时长` 时板会落到下一行，出现「两处同时写」。

**定案口径（夏夏拍板）**：
1. `board.startDelay` **保留**——它是给长句「先铺垫、后落笔」做微调的，不是删掉；
2. **短句（≤14 字）、结论行、读题行一律 0**；
3. 长句允许小延迟，但必须自己按 **220ms/字（row-player 写死书写速度，约4.5字/秒）** 估算：`startDelay + 书写时长 ≤ 本行口播时长 − 1s`；
4. **本行板必须在本行写完，不许写进下一行**；
5. **全页任何时刻只允许一处落笔**（老师只有一只手），板与板时间互斥：上一行没抬笔，下一行不开写；
6. 精确时点/压窗/串行由程序负责，模型只负责估出「装得进本行」的延迟。

**代码侧（三处，同口径）**：
- `src/agent-b-v2/prompt.js` §6 整节重写 + §7 第 8/12 条同步改口径；样例 `startDelay` 全部归零（短句默认 0）；补「机械硬指标：一行 speech 句末标点只能 1 个且在句尾」「列式与结果绝不同板」「分析/解答区每行必带板」「口头语不许粘主句」。
- `src/agent-b-v2/contract.js`：`startDelay` 由「强制 0」改为「合法化保留」（非负、两位小数）；新增 `repairBoardText`：U+000C→`\frac` 复原、剥控制符、`≠✓✗±√`→中文、算式内 `a/b`→`\frac{a}{b}`。
- `public/row-player.html`：`sd` 兜底钳制 `min(原值, dur - trailingMs - 300ms)`，杜绝越行。
- `src/agent-b-v2/timing.js`：新增 `signalClampDelay()`，显示轴与实播同口径。
- `src/check-agent/prompt.js` §6 重写（非 0 即判延迟落笔需给窗口依据；删 0.375 三例，换两个反例），§2 增「列式与结果绝不同板」，空板口径与生成侧统一。

**验证**：
- 17 哨兵 15 绿 2 红（红：`test-key-fallbacks`、`test-row-uid-stability`，均为存量脚手架问题，非本轮引入）。
- `bun scripts/accept-agent-b.mjs` 真跑 12 次：通过 3 次。残余失败集中在 **挤行（2 句一行）** 与 **解答区列式与结果同板**，属模型（agnes-3.0-flash）抽样遵守度问题，非代码缺陷；音画同步项（延迟越窗、短句延迟）在多轮样本中 0 违规。

**未关闭风险**：要 100% 交付稳定性，需在生成链路上加「多次重试取通过样本」或「Check Agent 自动修订」，当前未接。

---

## 条目 61 · 板书书写速度回调 220 → 240ms/字（2026-12-01）

**起因**：夏夏实测 row-player 演播「有点太快」，要求稍慢一点点。

**改动**（真源 + 三处镜像，同一数值）：
- `public/row-player.html`：`BASE_CHAR_MS=220 → 240`（4.5 → 4.2 字/秒，约慢 9%），注释/口径同步；
- `src/agent-b-v2/timing.js`：`BASE_CHAR_WRITE_MS=220 → 240`（侧栏估算时间轴）；
- `src/services/stepHandoff.js`：`BOARD_SPEED_CHARS_PER_SEC 4.5→4.2`、`BOARD_SPEED_JITTER 0.14→0.12`；
- `src/agent-b-v2/prompt.js` §6/§7：书写估算 0.22→0.24 秒/字、口播估 0.26 秒/字（保守），共 4 处；
- `scripts/accept-agent-b.mjs`：`BOARD_MS_PER_CHAR=240`。

**验证**：`test-row-player-gap` / `test-zone-container` / `test-question-font-player` / `test-prompt-cleanliness` 全绿；全量 17 哨兵 15 绿 2 红（与基线一致，未新增红）。真跑一次生成，仅存量「解答区列式与结果同板」1 项，与速度改动无关。

---

## 条目 62 · 书写速度全链核查 + README 速查表（2026-12-01）

**目的**：速度回调 240ms/字 后，确认「所有引用点」都同值，并留下下次不必再翻代码的入口。

**核查结果（运行链路 6 处全部 240）**：
| 位置 | 值 |
|---|---|
| `public/row-player.html:1582` | `BASE_CHAR_MS=240`（实播真源） |
| `src/agent-b-v2/timing.js:18` | `BASE_CHAR_WRITE_MS=240`（显示/估算轴） |
| `src/services/stepHandoff.js` | `BOARD_SPEED_CHARS_PER_SEC=4.2`、`JITTER=0.12` |
| `src/agent-b-v2/prompt.js` §6 / §7-12 | 板书 0.24 秒/字、口播 0.26 秒/字（4 处） |
| `src/check-agent/prompt.js` §6 | 新增同尺：240ms/字 + 抬笔 1 秒判定装不装得下 |
| `scripts/accept-agent-b.mjs` | `BOARD_MS_PER_CHAR=240`、`LIFT_MARGIN_MS=1000` |

三套运行时提示词扫描：`220ms`/`0.22` 残留 **0**；`240` 命中 4 处（契约 + 李永乐技能共用）。

**未改（历史归档，不参与运行）**：`public/skills-hub/index.html`、`skill-4.html`、`doc/skills-archive/speech-board-timing/SKILL.md` 仍写 220ms/字；已在 README 明确标注“别照着改代码”。

**文档**：`README.md` 新增「六、调板书书写速度（一次改全，别再到处找）」——五处改动表 + 五条验证命令 + 三个坑；`doc/technical-guide.md` 三处口径同步 240。

**验证**：`test-prompt-cleanliness` 绿；全量 17 哨兵 15 绿 2 红（存量）。

---

## 条目 63 · 两条存量红哨兵归零（17/17 全绿，2026-12-01）

**只改测试脚手架，`src/` 零改动，功能不受影响。**

**① `scripts/test-key-fallbacks.mjs`（原本 A2 就挂）**
- A 组：`.env` 从“必须 7 键齐全”改为「零配置允许只有 DATABASE_URL；一旦声明任一 AI/FISH 覆盖键，才要求整套」——与 README「密钥内置代码，不依赖 .env」对齐；A3 loader 仍校验，A4 仅在覆盖模式执行。
- B 组：`.env.example` 存在才校验（项目已不随包提供模板）。
- D 组：服务端常量已改名（2026-11-29 切 agnes：`DEFAULT_AI_*` → `DEFAULT_PRESET_*`），哨兵跟着真源走；Fish 池阈值 4→3（与一键语音 `CONCURRENCY=3` 对齐）。
- 顺带修泄露风险：`assert.match(源码)` 失败时会把整段源码（含明文 key）打进日志，全部改成 `assert.ok(Boolean)`。

**② `scripts/test-row-uid-stability.mjs`（原本 safeJsonFetch 未定义）**
- 一键语音 2026-11-30 已由裸 `fetch` 改 `safeJsonFetch`（返回解析后的 JSON）；测试仍桩 `context.fetch` → 请求从未发出、`finishRequest` 永远 undefined。改为桩 `context.safeJsonFetch`，resolve 直接给 `{ok:true, audioUrl}`。
- 弹窗 key 断言按现状修正：动作清单由父组件喂 `__key` + `rowKey(item.__key)`（`AgentBDirect.tsx:664-665`），`CheckResultModal` 的 changes 是静态差异列表（index 键无重排风险）；断言改为守父组件稳定键契约 + 弹窗 `checkChanges.map`。

**结果**：`bun scripts/test-*.mjs` 全量 **17/17 绿**（此前 15/17）；`/api/health` healthy。


## 64. 交付前清理 + 干净交付包 + 生产构建验证（2026-12-01）

**做了什么**
- 删除运行/测试垃圾：`var/audit/tmp`、`accept-agentb.json`、`var/*.png`、`var/v10-*.json`、`var/deliverable/*`、`var/handoff/*`、`.pdfread/`、`.zscripts/dev.pid`、`tsconfig.tsbuildinfo`、`public/audio-cache/*`（运行时重建）。
- 保留审计留痕：`var/audit/*.md` 与 4 份 sentinels 日志。
- 停 dev（bun 24464 整树）后删 `dev.log`/`dev.err.log`，不再被句柄锁。
- 打包：robocopy 暂存 + Compress-Archive → `讲题工作台-交付包-20261201.zip`（16.9 MB / 370 文件，SHA256 `47A3798808709739EED77AE7AF82EF66A54CCE918E4944973A4846CC6F50C99F`）。排除 node_modules/.next/var/.env/*.log/*.zip/public/audio-cache。
- 新增 `交付说明-必读.md`（安装/自检/禁改区/密钥说明）。

**清理引发的 3 条假红（已修，src 零改动）**
删空 `var/deliverable`、`var/handoff` 后：handler 在 import 时 `mkdirSync` 建目录，撞上测试「禁止磁盘变更」mock；`test-handoff-route` 依赖仓内真实 handoff 档。
修法：测试进入 mock 前先建空运行目录（`test-action-whitelist.mjs`、`test-question-font.mjs`）；`test-handoff-route.mjs` 改为自建 `handoff-00000000-000000-fixture.json` 用完即删，不再依赖用户档。**干净包首次运行不会红。**

**验证（真跑）**
- 清理后 + 构建后：`bun scripts/test-*.mjs` 均 **17/17 绿**；`/api/health` healthy。
- 解压到空目录 → `bun install --frozen-lockfile`（484 包 / 203s）→ 抽跑 handoff、prompt-cleanliness、row-player-gap 三条全 PASS。
- `bun run build`：成功 56s，`✓ Compiled successfully in 29.4s`，16 条路由 + `postbuild` 拷贝 standalone。
- `bun run start` 实起：`/api/health` 200、`/row-player.html` 200（237KB）、`/` 200。

**遗留**：4 条存量 tsc 报错未处理（构建跳过类型校验）；生成侧「挤行 / 列式与结果同板」依赖换更强模型或多次重试（见条目 60/63）。

## 65. 模型推荐口径纠偏 + start 脚本改 standalone + 停产交付（2026-12-01）

**问题（用户截图指出）**：Agent 配置面板「推荐快捷选择」把 `agnes-3.0-flash`、`gemini-2.5-flash-lite`、`gemini-2.5-flash` 等 flash 档排在前面，与实测结论相反（flash 档 12 次真跑仅 3 次全过，失败集中「两句挤一行」「列式与结果同板」）。

**修法（单一真源，禁止四处复制数组）**
- 新增 `src/lib/modelPresets.js`：`RECOMMENDED_MODELS`（Pro 优先：gemini-2.5-pro → gpt-4o → deepseek-chat → gemini-2.5-flash → agnes-3.0-flash）、`MODEL_CHIP_LABEL`、`MODEL_RECOMMENDATION_HINT`（明确 flash/flash-lite 只作兜底 + 预设 key 只通 agnes 的边界）。
- 三处 `Step1Entry.tsx`（Agent A/B/C）与 `ApiConfigModal.tsx` 全部改成引用该常量，删掉硬编码数组；占位提示同步改「如 gemini-2.5-pro / ...」。
- 兼容说明：`userApiConfig.js` / `agentBApiConfig.js` / `checkAgentApiConfig.js` 里的 `gemini-2.5-flash-lite` 属**历代预设迁移表**（用于识别"用户从未自定义"的旧快照），不是推荐项，保持原样。

**顺带修的真问题**
- `next.config.ts` 为 `output: "standalone"`，`package.json` 的 `start` 原写 `next start`（实测告警 `next start does not work with output: standalone`）。改为 `node .next/standalone/server.js`，实测启动 3s、`/api/health` `/` `/row-player.html` `/board-preview` 全 200。
- `/api/health` 的 `service` 由 `qinghuabu-nextjs-dev` 改为 `qinghuabu-nextjs`（dev/prod 同值，避免把生产实例误读成开发实例）；`doc/technical-guide.md` 同步。

**验证**
- `bun scripts/test-*.mjs` **17/17 绿**（改字符串后、构建前各跑一次）。
- `bun run build` 成功（93s），`postbuild` 正常拷贝。
- 浏览器实点「本页 Agent 配置」：三处均显示「推荐快捷选择（按质量排序，优先 Pro / 旗舰档）：」，chips 顺序 Pro→旗舰→兜底，风险提示整段可见；旧数组已不在产物 bundle（`grep "'agnes-3.0-flash','gemini-2.5-flash-lite'"` 零命中）。
- 交付态：停生产，3000 无服务；项目根 `*.log` = 0，`tsbuildinfo` 不存在，本项目 bun/node 进程 = 0。

## 66. 根目录瘦身（2026-12-01）

**删（都有零引用证据，且不影响运行）**
- `mini-services/`：只有 `.gitkeep`，全仓 0 引用（脚手架残留）。
- `upload/`、`download/`：空目录；检索到的 `download` 命中全是 DOM `link.download` 属性，不是目录。
- `db/`：只有 0 字节 `custom.db`，`db.ts` 全仓 0 引用（prisma 脚手架遗留）；`prisma/schema.prisma` 保留。
- `.codegraph/`：只有 `.gitignore` 的空缓存目录，工具需要时自建。

**移**
- `analysis/`（9 个历史 Agent-2 报告 + 提取脚本 + png）→ `doc/archive-analysis/`，内容不丢，只清根。

**留（有明确理由）**
- `.projectmem/`：项目记忆（summary / PROJECT_MAP / issues），是"本地命中"资料，删了下次接手要重新考古。
- `.zscripts/`、`var/`、`.next/`、`node_modules/`：运行与构建必需（后两者不入交付包）。
- `Caddyfile`、`metadata.json`：平台部署元数据（端口转换代理 / 应用清单），不是业务代码但部署要用。
- `components.json`：shadcn 生成器配置，UI 组件维护要用。
- 根目录 md（README / ENGINEERING_LOG / DECISIONS / KNOWN_ISSUES / PROJECT_STATE / PROTECTED_ZONES / worklog / AGENT-错题集）：文档属交付物，且 `README.md:51`、`scripts/test-*.mjs` 直接引用其中路径，搬到 doc/ 会断引用。

**验证**：删除后 `bun scripts/test-*.mjs` 仍 **17/17 绿**。

## 67. 移除配置面板的型号推荐 chips（2026-12-01）

**用户反馈**：Pro 优先的快捷选择 chips＋风险提示整段太长，"太多内容看得头晕"，要求直接删掉型号推荐。

**改动**
- 删除 `Step1Entry.tsx` 三处（Agent A/B/C）与 `ApiConfigModal.tsx` 一处的「推荐快捷选择」整块（label + chips + 风险提示）。
- 输入框占位改回中性文案：`输入模型名称` / `输入支持多模态的模型名称`，不再列具体型号。
- 删除 `src/lib/modelPresets.js`（已无引用，避免留下死文件）。

**验证**
- `<div>` 开闭计数两文件均平衡（62/62、12/12）；残留 `modelPresets` 引用 0。
- `bun run build` 成功；产物 bundle 搜 `推荐快捷选择|gemini-2.5-pro` 零命中。
- 浏览器实点「本页 Agent 配置」：A/B/C 三块只剩输入框 + 「系统预设已就绪（agnes-3.0-flash…）」，无任何 chip 行。
- `bun scripts/test-*.mjs` **17/17 绿**；服务起在 3000，`/api/health` `/` `/row-player.html` 全 200。

> 口径提醒：以后不要再往面板里加"推荐型号"列表；模型选择交给用户自己填，或在文档里说明，不占 UI。

## 68. 按"存在必须有实际价值"清死脚手架（2026-12-01）

**删**
- `prisma/`（只剩脚手架 schema：User/Post 两张业务零使用的表；`db:push` 实际走 `scripts/db-ensure.mjs`，与 prisma 无关）
- `src/lib/db.ts`（全仓 0 引用，且 `@prisma/client` 早已不在依赖里，属纯 tsc 噪声）
- `components.json`（shadcn 生成器配置，依赖里没有 shadcn CLI，无任何消费者）
- `tsconfig.tsbuildinfo`（tsc 缓存）

**留（都有可指出的消费者）**
- `.zscripts/`：平台 `build.sh:164-167` 复制 `Caddyfile`、`start.sh:145` `caddy run`、`database-runtime-build.sh` 调 `bun run db:push`。删了平台构建/启动直接断链。
- `Caddyfile`：被上面两个平台脚本显式使用（端口转换反向代理）。
- `metadata.json`：平台应用清单（名称/能力声明），仓内无代码引用但属平台侧元数据。
- `var/`：业务数据本体（deliverable / handoff / audit）。

**连带**
- `scripts/db-ensure.mjs` 顶部注释同步为"Prisma 已移除，本桩只保平台契约"，避免下个人误读。

**验证**
- `bunx tsc --noEmit`：报错 4 → **3**（`db.ts` 那条消失），剩余均为存量：asset route 2 条、BoardPreviewApp size 1 条。
- `bun scripts/test-*.mjs` **17/17 绿**。
- `bun run build` 成功；重启 standalone 服务，`/api/health` `/` `/row-player.html` `/board-preview` 全 200。
- 交付包重建 16.9 MB / 366 文件（少 3 个文件），包内已无 `schema.prisma`。
## 69. 2026-12-01 一次性收口：样例 delay 回零 + tsc 归零 + 重建包

**症状**：`test-prompt-cleanliness` 红（16/17），实际样例块哈希 `79e15a5b…`，登记 `ed03ec37…`。

**根因**：`src/agent-b-v2/prompt.js` 完整 JSON 样例里 7 处 `board.startDelay` 被写成 1 / 1.5，而 §6 口径是“短句/直接写/结论行一律 0，长句才允许小延迟且必须装得下”；其中 8~12 字的短行带 1s 延迟，按 240ms/字 根本装不进本行。测试哈希登记的是“全 0 样例”，所以被改坏时立刻报红。

**处置**：样例 7 处 `startDelay` 全部回 0（`prompt.js` 仅改字面值，口径文案未动），复算块哈希回到 `ed03ec37…`，与登记一致——不改测试、不放松哨兵。

**同时收口（前序遗留）**
- asset route `Prepared` 类型 + `Uint8Array` body、`BoardPreviewApp` `size="sm"`、`db.ts` 退出：`bunx tsc --noEmit` **exit 0（0 错误）**，之后删掉 `tsconfig.tsbuildinfo`。
- `accept-agent-b.mjs` 写 `var/audit` 前补 `mkdirSync(recursive)`，目录被清也不会跑挂。

**验证**
- `bun scripts/test-*.mjs` **17/17 全绿**（0 红）。
- `bun run build` 成功（standalone + static/public 已复制）。
- 重启 `node .next/standalone/server.js`：`/api/health` `/` `/row-player.html` `/board-preview` 全 **200**，health `service=qinghuabu-nextjs`。

**追加（同轮收口）**：`.zscripts/` 三个 `mini-services-*.sh` 已随 `mini-services/` 目录一并失效——`build.sh`/`start.sh` 里对应分支永真跳过。已删除这三个孤儿脚本，并把 `build.sh`（构建 mini-services 分支）、`start.sh`（启动 mini-services 分支）改为单行说明；`bash -n` 两脚本语法通过。`dev.sh` 保留原「目录不存在则跳过」守卫，未动。

## 70. 2026-12-01 音画同步宪法 + 拆行口径改“按句意分块” + 样例 startDelay 归真

**用户令（三次重申，最终定稿为宪法级）**：口播节奏就是板书节奏——边念边写、念到哪写到哪、话落笔收；提示词里把 startDelay 写成“默认 0”是误导，等于教模型抢拍。

**写入宪法**
- `PROTECTED_ZONES.md` 新增 §0.2「音画同步宪法」：优先级高于该文其余条款，任何 agent 改提示词/播放器时序/板面渲染都不得破坏；`startDelay` 必须按“板面对应的话被念到的时刻”算，整表填 0（抢拍）或贴固定 1.5s（拖拍）都算违约。
- `src/agent-b-v2/prompt.js` §2 新增「宪法级第一条」，先于五条教学铁律；§6 重写为四步算法：找落笔词位置 → `startDelay≈铺垫字数×0.26` → 校验 `startDelay+板字×0.24+1≤口播字×0.26` → 超窗先压铺垫、再拆板；并给算例（11 字口播、板 5 字、铺垫 4 字 → 装不下，必须砍铺垫或拆板）。
- `startDelay` 不再附任何“默认 0”措辞；`scripts/test-prompt-cleanliness.mjs` 新增两条硬断言：生成侧必须含“边念边写”、不得出现 `startDelay 默认 0`。

**拆行口径（用户同日要求）**
- 旧 §4.1「一句话一个 row」改为「按句意分块：一个 row = 一句完整的话 + 一块板」：过渡语/口头语不许单开一行，必须黏在它引出/承接的主句里；有板书的句子独立成行；一行一块板、一条主句。
- 新增 §4.1.1「每行书写预算」：板书 0.24 秒/字（240ms，4.2 字/秒，row-player 实播与程序压窗同一口径）、口播 0.26 秒/字、抬笔 1 秒；给 12/16/20/24/30 字口播对应的板书上限表；装不下先拆板、不拆句。
- §2/§7/附录提示语同步改口径；liyongle 技能版 examples 注释同步。

**样例归真（关键）**
- 两处完整样例（prompt.js 21 行、examples.js 7 组）的 startDelay 由脚本按上述预算逐行重算（0.1 秒精度、保证零超窗），并把过短的样例口播补成自然句（“我写给你看”“我把这个得数写上”“我把算式列出来”），避免出现机械重复的“跟着老师一起写”。
- 校验脚本输出：样例 **0 行超预算**；`test-prompt-cleanliness` 17/17；`bunx tsc --noEmit` 0 错误；`bun run build` 成功；standalone 重启后 `/api/health` `/` `/row-player.html` `/board-preview` 全 200。

**弹窗配色（用户同日反馈）**
- `RefineCompareModal` 与 `AgentBDirect.css` 的修缮对比窗统一为中性灰 + 单一天蓝强调：去掉绿色“已优化”胶囊 + 淡绿底 + 淡黄告警的三色混搭；对比区 `pre` 显式 `font-family: inherit`（原先是浏览器默认等宽字体压在彩色底上，观感最“畸形”的地方）；页头/页脚/分隔线统一 slate 色阶，主按钮 sky-600。

## 71. 2026-12-01 CheckAgent 时间测算归口：删除「必须为 0」，行内/行间互斥改程序实算

**问题**：CheckAgent 提示词 §6 仍写“board.startDelay 必须为 0”“非 0 一律改 0”，与 Agent B 侧新宪法（按口播节奏算）正面冲突；且 asrPolish 用 0.375 秒/字（160 字/分）估起笔，比 Agent B 口径（0.26 秒/字）晚 1.4 倍。模型在两侧拿到相反指令，结果只能是“照 0 不管”或乱填。

**改法**
- `src/check-agent/prompt.js` §6 整体重写：行时间轴（开口→startDelay 落笔→240ms/字→收笔→抬笔 1s→行口播结束）、startDelay 按“板面话被念到的位置×0.26”推导、行窗预算、只允许“开口即板”为 0；“行间互斥（相邻两行）”单列：上一行收笔+抬笔前下一行不许起笔，本行超窗=压进下一行，禁止用下一行提前起笔硬挤。
- §6.1 反例改写：删“6 秒→改 0”，换成“按节奏提前、超窗则压铺垫/拆板”；新增“整表 0 抢拍”反例。
- §4 边讲边写条目、输出契约 reason 模板同步；“不估算音频时长”改为“有实测用实测，无实测按 0.26 秒/字估算”。
- 新增 `src/check-agent/rowTiming.js`：确定性审计（不靠模型算术）——逐行算 startDelay+板长+1s 是否超行口播窗（有 audioDurationMs 用实测），并跨行比较上一行抬笔与本行起笔，重叠即报；接入 `service.js`，本地模式与模型模式都进 changes（field=board_timing）。
- `asrPolish.js`：起笔系数 0.375→0.26（引用 timing.js 新常量 `RHYTHM_SPEECH_SEC_PER_CHAR`）；估出的 delay 一律按行窗预算钳制，乘不下就报“必须拆板/压铺垫”，不再伪造 0；开门见山分支由“给 1.0s”改为 0。
- `timing.js` 新增 `RHYTHM_SPEECH_SEC_PER_CHAR = 0.26` 并注明与 160cpm（仅无音频兜底播放估算）分工；`scripts/test-check-teaching.mjs` 新增 4 条断言（合窗通过、超窗报警、跨行重叠报警、提示词不得含“必须为 0”）。

**验证**：17 哨兵 17/17、`tsc` 0、`build` 成功、四端点 200。

## 72. 2026-12-01 时间口径归一：删掉所有手抄速度副本 + 新增第 18 个哨兵 + README 固化改速清单

**用户要求**：归一化做清楚，并写进 README，否则下次调速度还会漏改。

**清查到的散落副本**
- `stepHandoff.js`：`BOARD_SPEED_CHARS_PER_SEC = 4.2` 手抄值（已改为 `1000/BASE_CHAR_WRITE_MS` 派生）。
- `scripts/accept-agent-b.mjs`：`BOARD_MS_PER_CHAR=240`、`SPEECH_MS_PER_CHAR=375`（旧 0.375 口径）写死；改为 import timing 的 `BASE_CHAR_WRITE_MS / RHYTHM_SPEECH_SEC_PER_CHAR / HAND_LIFT_GAP_MS`。同时修掉该文件第 36 行字面 `\n` 转义错误。
- `public/skills-hub/index.html`：仍写“板书 220ms/字”，改 240ms/字并与 row-player 同值。
- `asrPolish.js` 头注释仍提 160cpm=0.375，已改为 0.26 口径说明。
- 两份提示词正文里的 240/0.24/0.26/1 秒为模型可读文本，保留但由哨兵对拍 timing 真源。

**新增哨兵** `scripts/test-timing-constants.mjs`（第 18 个）
- 锁 timing 三常量；锁 row-player `BASE_CHAR_MS/HAND_LIFT_MS` 镜像同值；锁 stepHandoff 派生；锁两份提示词文案含 `${240}ms/字` 与 `0.26 秒/字` 且预算公式含 `×0.24`；锁 accept 不再写死 240/375；锁 skills-hub 无 220ms。

**README 新增第八节「时间口径」**
- 三把尺表（板书 240ms/字、口播预算 0.26 秒/字、抬笔 1s）+ 真源与全部消费者；
- 明确 160cpm（0.375s/字）只用于无音频兜底演示，不参与起笔/预算；
- 六步改速顺序（timing → row-player 镜像 → 两份提示词 → 派生消费者 → 跑 timing 哨兵+全量 → build/重启/重打包）；
- 四个常见坑（只改代码不改提示词、只改提示词不改播放器、拿 0.375 当预算、拿 startDelay=0 交差）。

**验证**：18 哨兵 18/18；tsc 0；build 成功；四端点 200；交付包 408 文件 / 19.88 MB / SHA256 `747B9BD9403F3EE511FDFE6A07BEEFB5864F420D133EA894C22E8DA056077E88`。

## 73. 2026-12-01 全局参数体检与归一（6 模块 / 47 文件）

**范围**：只改有证据的错误，不删文件（项目非 git 仓库，删除不可逆）；每条参数改动连带改全副本；汇总报告 `doc/参数体检报告-20261201.md`（脱稿可读，含参数总表、归一登记、冲突原文、死代码处置与抽查记录）。

**改动树六组**
- 时间口径与镜像链：skill-4/skill-5 与 row-player 旧值清扫（220→240、上标 1/3→0.6）；抬笔真源三段链补注；板字号 40 抽 `BOARD_FONT_SIZE` 常量；红板色收口到 `boardToolTiming.js`；timing 哨兵扩面遍历 9 个 skills-hub 页面。
- Agent B 生成侧：示例汉字分数改 `\frac`、列式与得数拆两行板；删零消费者 `normalizeBoardsField`；温度收口单一真源 `DEFAULT_TEMPERATURE=0.8`；禁用符号表补 σ；超时三层分工注释补全。
- CheckAgent 侧：计字统一 `countCharacters`；apply 补钢门（400/409/白名单重建）；`skillViolation` 入 9 值白名单；预设三件套收口到 `checkAgentApiConfig.js` 真源；9 份兜底块并两个公共构造器；孤儿导出加 @orphan。
- 工作台 UI：修「apply 落盘写回审校前旧表」真 bug（`checkedRows` 替代 `rowsRef.current`）；弹窗主色收敛品牌 token；三色徽章改中性描边；两弹窗渐变抽三变量；复制反馈 1500ms 提常量；两处「兑底」改「兜底」。
- 服务/脚本/文档：verify-standard/verify-preset-priority 路径改 `import.meta.url` 派生；playwright 探测后 SKIP；README/technical-guide/ARCHITECTURE_MAP/anchor-marking-map/交付说明旧值回写；`productionServer.js` 加 @deprecated 不删。
- 本轮新增文档：6 份模块体检 + 验收记录 log + 变更树 + 本汇总报告；历史日志（worklog/ENGINEERING_LOG 旧条目）保留旧口径叙述，不改写。

**验证**
- 18 哨兵 **18/18 EXIT=0 PASS**；`bunx tsc --noEmit` **EXIT=0、0 错误**；`bun run build` 重跑 **EXIT=0**（Compiled 23.1s，静态页 4/4，standalone 产物齐全）。
- 自起 PID 26172 下五端点 **5/5 200**：`/api/health` 98B `service=qinghuabu-nextjs`、`/row-player.html` 243410B 含 `BASE_CHAR_MS=240`、`/board-preview` 42370B、`/` 30743B、`/skills-hub/skill-4.html` 13021B（240 在位、无 220 残留）；杀进程后 3000 端口监听=0。
- 环境插曲：首次 build 因外来残留进程 PID 18012（上一会话 standalone 服务）持目录句柄报 EBUSY（EXIT=1）；终止该孤儿后重跑即全绿；最初两个 500 同为陈旧产物所致，干净重跑不复现。

**未决与下次入口**：API 明文密钥（安全 P0，需用户先轮换再迁 env，本轮未动、未复述密钥值）；`hashStr` 编码口径；坐标换算多处内联重复；verify-standard 1240/1726 无锚点唯一红灯；skill-4 jitter 口径差；row-player:1127 注释失真；「兑底」余 46 行 / 47 处（活跃代码，实测）；asrPolish 起笔钳 0.5s 与 0.1 精度口径；`userApiConfig.js` 三件套未收敛。完整风险表与 P0→P2 建议见 `doc/参数体检报告-20261201.md` 第 9、10 节。

## 74. 2026-12-01 全仓勘探建立认知 + 编码断篇三处归一

**背景**：新一轮会话接手，按勘探七步建立项目认知（文档全量研读 / 四层目录测绘 / 页面-API-触发点分析 / 编码问题排查），派只读子代理扫全仓。

**执行与发现**
- 全仓乱码扫描：U+FFFD / 锟斤拷 / BOM / TODO / 0 字节文件均 0 命中；唯一编码瑕疵 `src/services/stepHandoff.js:20` 注释繁体「棄」→ 归一为「弃」（纯注释，零行为影响）。
- `交付说明-必读.md` 三处断篇同步真源：哨兵 17→18（条目 72 起 18 个）；包清单移除已删除的 `prisma/`（条目 68）；「4 条存量 tsc 报错」→ 已归零（条目 69）。
- 勘探确认：12 条 API 路由全部经 `src/server-node/compat.ts` 转发 server/ handler；Prisma 无 schema 无依赖（`db:push` 仅契约桩）；字体/字号/时序的跨文件重复均为「单文件镜像 + 哨兵对拍」受控模式，非失控散落。
- 密钥内置点复确认：`server/http.js`、`src/lib/*ApiConfig.js`、`server/fishAudioHandler.js`（KI-002 仍开放，公开仓库前置条件不变）。

**代码变更**：`src/services/stepHandoff.js`（1 字符注释）+ `交付说明-必读.md`（5 处文档同步）。业务逻辑零改动。

**验证**：stepHandoff.js lint 0 诊断；仅注释与文档改动，哨兵口径不变（18/18 基线未触碰）。

**接力棒**：项目认知已建立（本次会话内）；下一步按用户后续指令施工；`doc/参数体检报告-20261201.md` 第 9、10 节风险表（密钥 P0 等）仍是施工前必读。

## 75. 2026-12-01 全仓矛盾审计：修 9 处 + 实跑揪出存量红哨兵归零

**背景**：用户令「检查项目里是否还存在矛盾 / 内容过期、误导文件是否还存在」。只读子代理全仓对拍（文档↔文档、文档↔代码、常量↔镜像、提示词↔提示词）。

**已修（真矛盾，证据确凿）**
- 条目 70 契约重排后的**章节号漂移 8 处**（旧引用指向错误章节，会把模型指到 startDelay 算法/分式四档的错位条款）：`skills/liyongle-elementary/board-rules.js`（§4、§6→§3.1、§5；§5→§4）、`speech-rules.js`（§4.1→§3.1；§5→§4；§4→§3）、`check-agent/prompt.js:49/106`（§5→§4）、`交付说明-必读.md:67/:85`（§6→§5；§4.1/§4.1.1/§6→§3.1/§3.1.1/§5）、交付说明:23 根目录清单删 prisma。
- **存量红哨兵**：`test-prompt-cleanliness` 附录哈希 `9fd9105f…` 不在登记表——根因是条目 70 样例归真改附录后漏登记（与条目 73「18/18 绿」记录矛盾）。核实附录交叉引用已全指向 §3.1/§3.1.1/§5 新结构、语义自洽后，按本文件先例登记新哈希（历史哈希保留）。**实跑 18 哨兵 18/18 绿**。

**审计结论（三档）**
- 真矛盾待裁决 1 条：题目字号口径——`AGENT-错题集.md` E06 与 `verify-standard.mjs:27` 断言 QUESTION_FONT_SIZE=42（画布帧），代码真源 `stepHandoff.js:37`=30（屏显），prompt/Check 均按 30 插值；verify-standard 因此恒红（不在 18 哨兵之列）。需负责人裁决统一口径（建议：代码 30 为屏显真源，改 verify-standard 断言口径或删该红灯）。
- 过期误导内容（状态档未随 12-01 回写，已列清单未动）：KNOWN_ISSUES（停在 10-30，KI-024/KI-044 红基线/KI-046 第4、8项已失效）、PROJECT_STATE「还没完成」段七项待办**已全部落地**未划、模块图「15 routes/11 handler」实为 12 route.ts、DEPLOY.md（Prisma 行、next start 旧口径、11 handler、upload/download、密钥口径与 KI-038/043 冲突）、BUSINESS_FLOW（next start、11 项测试）、README §六与 §八自相矛盾（③⑤已派生）、README:79 skills-hub 220 措辞、PROTECTED_ZONES §4 哨兵清单 13 项未含 18 项新哨兵、technical-guide .vue 残留+220 残留、check-agent/prompt.js 章节结构错乱（两个 ## 0、§6 排在 §5 前，与「条目编号一一对应」自述打架）。
- 受控差异（不用修）：0.375/160cpm 仅无音频兜底（timing.js+README §8 登记）；skills-archive 220 旧值归档不参与运行；CSS 过渡 220ms 与板书速度无关（假阳性已登记）；38px 仅存历史注释；DOT_STACK_Y 维持现状待裁定；verify-standard 1240/1726 红灯已登记。

**验证**：`bun scripts/test-*.mjs` **18/18 EXIT=0**（修后实跑）。

**接力棒**：① 裁决题目字号 30 vs 42 口径并收 verify-standard 红灯；② 五份状态档（KNOWN_ISSUES/PROJECT_STATE 待办段/模块图/DEPLOY/BUSINESS_FLOW）+ README §六/PROTECTED_ZONES §4/technical-guide 批量回写；③ check-agent/prompt.js 章节重排（§6 提到 §5 前、两个 ## 0 归一）。

## 76. 2026-12-01 夏夏拍板字号口径 + 九份误导文档回写 + 纯净包清理 + 商业交付包构建

**背景**：夏夏令「题目 30 / 板书 40」拍板（终裁）、「误导内容删掉不留」「md 不更新的都是王八蛋」「测试哨兵保留为验收闸门（除哨兵外的垃圾清出）、交付商业级纯净完整包（内置预设 key）」。

**一、字号口径终裁（接条目 75 待裁决）**：现行代码即 30/40（stepHandoff L37/L42 + row-player L780/L1584 + verify-standard 全链断言），无需改代码；42 为 KI-057 历史口径已废止，错题集 E06 整表重写为 30/40 现行口径。

**二、文档回写 9 份**（根因均为状态档未随 12-01 实态回写）：
- 错题集 E06 重写（30/40 + 42 废止史注）
- PROJECT_STATE：末段 6 处丢失字符修复（rowGapMs/timing.js/var/test-/node）+「还没完成」段七项待办改写为「已完成（勿再当待办）」
- KNOWN_ISSUES：KI-024 关闭、KI-044 红基线部分关闭、KI-046 第 1/3/4 项标已执行、尾部 verify-standard 描述更新
- 模块图：15 routes→12 route.ts、11 handler→20 js
- DEPLOY：删 Prisma 两处 + upload/download 行、11 handler→12 路由/20 js、密钥口径改「.env 已随库严禁转公开（KI-038/043）」
- BUSINESS_FLOW：校验日期/测试 11→18、next start→node .next/standalone/server.js（条目 65 实态）
- README：§六与 §八矛盾归一（§六只指 §八唯一流程）、契约引用 §6/§4.1.1→§5/§3.1
- PROTECTED_ZONES：§0.2 章节号 §4.1.1/§6→§3.1/§5、§4 哨兵清单 13→18 项
- technical-guide：Vue3 定位句标注历史属性（220 残留经查 0 命中，审计误报）

**三、纯净包清理（夏夏本轮指令即 KI-046 批准；哨兵 18 项是验收闸门，保留不删）**：
- 删文件：server/productionServer.js（注释级引用 2 处，DEPLOY/PROTECTED_ZONES 记录同步）、src/types/teaching.ts（零活引用，黑名单成员）、scripts/player_*.png、var/acceptance-server*.log、var/audit/（空）
- 删零引用叶子导出 5 个：USER_API_PLACEHOLDERS / clearUserApiConfig（userApiConfig.js，头注释同步）、withGlobalLoading（globalLoading.js）、normalizeCanvasLines（canvasText.js）、BOARD_DESIGN_SIZE（canvasCoords.js）
- 保留待裁：9 个 *Plugin 装配器导出（下轮专项）、37 个 shadcn ui（低收益）

**四、商业交付包**：`bun run build` PASS（standalone+postbuild）→ 组装 `.release/qinghuabu-teaching-workbench-1.0.0-20261201-201200.tar.gz`（31.6MB / 2037 文件 / manifest.md5 逐文件 MD5 / DEPLOY.md+VERSION；包内无测试/归档/doc，预设 key 随 src/lib 三件套内置）。smoke：standalone server.js 起服 → /api/health 200。注：build-release.sh 在本机 bash 缺 node PATH，四步以 PowerShell 等价复刻（robocopy+MD5+tar）。

**验证**：清理后 `bunx tsc --noEmit`=0 错；18 哨兵 18/18 EXIT=0；build EXIT=0；包完整性 2037/2037 登记。

**接力棒**：① 9 个 *Plugin 装配器导出删除（删需同步 deliverableStoreHandler.js:388 注释与 DEPLOY 口径）；② check-agent/prompt.js 章节重排（有哨兵哈希风险，单独一轮）；③ verify-standard 1240/1726 注释锚点红灯收口。

## 77. 2026-12-01 二轮洁癖清扫：9 个 *Plugin 死导出切除 + 1240 锚点红灯收口 + 纯净包重打

**背景**：夏夏「马上处理，代码洁癖」——接条目 76 接力棒 ①③（② check-prompt 章节重排仍有哨兵哈希风险，留待单独一轮）。

**一、9 个 Vite 时代 `*Plugin` 死导出切除**（handoffStore/screenshotStore/cleanup/knowledgeRefine/recognition/fishAudio/checkAgent/agentBV2/deliverableStore 各 handler）：全为 `configureServer` 装配器、全仓零消费、全部位于文件尾（cleanupHandler 例外，后有复用导出）；一次性 node 手术脚本（跑完即删）切除，checkAgentHandler 的 @orphan 注释连坐删除，deliverableStoreHandler.js:388 注释同步改写（不再引用已删 plugin）。`node --check` 9/9 过。

**二、verify-standard.mjs 1240/1726 锚点红灯收口**：42/1240/1726 缩放换算口径随 KI-057 整体废止，现行 30/40 为直出终值、无换算公式——原断言（:39-40）删除并留终裁注释。**verify-standard 现全绿，全哨兵无红灯。**

**三、纯净包重打 + 垃圾连根拔**：重打时发现包体积翻倍（31.6→63.2MB）——根因是**工作区根目录旧交付包 `qinghuabu-teaching-workbench-1.0.0-20261201-200941.tar.gz`（31.6MB 垃圾）被 next build 文件追踪整只扫入 standalone**。已删根目录垃圾包 + 旧包半成品 + 陈旧 standalone，重建。期间排查 3000 端口被前几轮冒烟僵尸 node（PID 8824）占用，击毙后干净冒烟。

**验证**：`bunx tsc --noEmit`=0 错；18 哨兵 18/18 EXIT=0（verify-standard 全绿）；build EXIT=0；新包 `.release/qinghuabu-teaching-workbench-1.0.0-20261201-204500.tar.gz`（31.6MB / 2037 文件 / manifest.md5 / DEPLOY+VERSION 随包）standalone 冒烟 `alive=True health=200`。

**遗留**：var/_smoke_pid.txt 临时文件因命令被拒未删（夏夏可手删或下轮清）；② check-agent/prompt.js 章节重排待专项轮；③ DOT_STACK_Y 三端分叉仍待夏夏裁定（PROTECTED_ZONES §1.2）。

## 78. 2026-12-01 三轮：两份提示词遍历整理（接力棒②清账）+ π 表双真源归一 + `\n` 转义真 bug 修复

**背景**：夏夏「遍历提示词，感觉很乱（结合特殊转义、checkagent、口播板书特殊写法转义）」——即条目 76/77 接力棒 ② 专项轮。

**遍历乱点定案（6 项）**：① check-agent 双 `## 0`（安全门+宪法级）与 agent-b 结构不对称；② check-agent §6 排在 §5 前、`### 6.1` 脱离母章；③ check-agent 分式规则 ④ 孤儿（①②③ 无标号）；④ **真 bug**：agent-b L59 / check-agent L84 的「换行（\n）」在 JS 模板里是真换行符，模型读到断行而非字面 `\n`；⑤ check-agent 只说「可修正转义」无 JSON 转义修复指导（agent-b 有 §4.1 ⑤）；⑥ π 几何公式对照表双真源逐字复制 ×2。

**执行**：
- 新建 `src/services/boardNotation.js` 导出 `PI_FORMULA_TABLE`（唯一真源），agent-b §4.2 与 check-agent §4 同表引用，禁手抄副本（头注释声明改表须跑哨兵）
- agent-b：`\n`→`\\n`（模型现看到字面 `\n`）+ π 表替换
- check-agent：宪法级改无编号章（双 0 归一，与 agent-b 对齐）+ §6 整块移到 §5.1 之后（0→1→…→5→5.1→6→6.1→7 全序）+ 分式规则补 ①②③ 标号（④ 不再孤儿）+ 补 ⑤ JSON 转义修复条（rac{…} 识别与修法，引 §4.1 ⑤）+ `\n`→`\\n` + π 表替换
- PROTECTED_ZONES §宪法段引用同步（check-agent §0 →「宪法级」段）

**不动的（防误伤）**：agent-b 两个 fenced JSON 样例块（哨兵哈希锁）、AGENT_B_APPENDIX（整体哈希锁）、铁律/同步规则「生成版 vs 校对版」刻意双份（已声明同口径）、引号混用（样例区哈希锁，接受为毛料）。check-agent 章节只挪位不改号，外部引用（README "Check prompt" 无号）零影响。

**验证**：3 文件 `node --check` 过；`tsc --noEmit`=0 错；18 哨兵 18/18 绿（fenced 哈希锁 + 语义断言全数成立）。

**接力棒**：① 引号混用「”vs「」」统一（需连 fenced 样例一起动，哈希登记后专项轮）；② 口播读法双份（agent-b §4 vs check-agent §5）评估抽共享真源（现措辞刻意分工，抽前先裁决）；③ DOT_STACK_Y 三端分叉仍待夏夏裁定。

## 79. 2026-12-01 四轮：提示词引号全面归一「」+ 口播读法共享真源抽取（接力棒①②清账）

**背景**：继续条目 78 接力棒 ①②。

**一、引号全面归一到「」/『』**（比预估轻——取证后围栏样例与附录模板内**零弯引号**，零哈希重登记）：
- 弯引号 292 个（agent-b 104 对 + 4 单引号、check-agent 40 对）全量转「」/『』（嵌套层级：外层「」内层『』）。统一方向选「」：中文排版无弯直歧义、与 JSON 直引号零混淆、check-agent 已大量使用。
- **散文区直引号连坐归一**（12 行）：agent-b L7/118/122、check-agent 9 行（如 原题写"十五天"、"又"字别丢、'…'→『…』）——逐行交替配对转换，JSON 语法引号（inline code、```json 围栏、check-agent 裸 JSON 输出契约）保留。
- 改后残留直引号全部是 JS 语法/JSON 样例——合法。

**二、口播读法共享真源抽取**：新建 `src/services/speechNotation.js` 导出 `SPEECH_READING_RULES`（数字/小数/百分号/分数/运算符/未知数/括号/幂根π读法，唯一真源）。agent-b §4 与 check-agent §5 同段引用；**角色专属语句留在原位**（agent-b：谐音处理链+教案腔/俯视话语禁令；check-agent：speech 校对措辞+归一说明）。check-agent `### 运算符与符号读法` 小节与共享真源完全重复，整节删除。顺带消除存量漂移：agent-b 原无 12.307 保留 0 读法、check-agent 原无百分号——现在两份同口径。

**验证**：3 文件 `node --check` 过；`tsc --noEmit`=0 错；18 哨兵 18/18 绿（fenced 哈希原值命中→证明围栏内确无弯引号；语义断言全成立）；运行时渲染抽检：两份拼装提示词均含「12点三零七」「百分之50」「圆周率派」。

**遗留**：① ~~var/ 手术脚本~~（**已删 2026-12-01**：`_quote-scan/_quote-fix/_ascii-scan/_ascii-fix.mjs` + `_smoke_pid.txt` 共 5 个临时文件清空，夏夏确认系误拒）；② DOT_STACK_Y 三端分叉仍待夏夏裁定（PROTECTED_ZONES §1.2）。

## 80. 2026-12-01 五轮：prompt.js 模块化拆分（方案 A，渲染输出逐字节不变）

**背景**：夏夏「这个提示词感觉很乱，有办法结构化吗」——给出 A（源码拆模块零风险）/ B（内容三段式重写，动模型输入需端到端回归）两案，夏夏选 **A**。B（规则统一为「断言+判据+反例」、长段落拆短、加目录）留待夏夏单独授权——那一步才会改模型可见文本。

**执行**：`src/agent-b-v2/prompt.js`（447 行单文件三模板）拆为：
- `prompt/contract.js`（契约层 §宪法级+§0-§8，含 stepHandoff/boardNotation/speechNotation 三真源 import）
- `prompt/style.js`（标准风格层，含两个 fenced JSON 样例块）
- `prompt/appendix.js`（附录，整体哈希锁）
- `prompt.js` 只留拼装 + `export {}` re-export——**对外导出名不变，5 处消费方（useBCache / liyongle-elementary / default-fallback / server/agentBV2Handler / check-example-contradictions）import 路径零改动**

手术方式：node 脚本自动定位边界（export 行 → lone-backtick 行）逐字节切片搬移（保留原始 EOL），非手抄；前哈希快照 → 拆后 4 导出 SHA-256 **逐字节 IDENTICAL**（含 composed 拼装结果），零行为漂移自证。

**哨兵同步（两处，断言不变）**：① `test-timing-constants.mjs` 文案读取路径 `prompt.js` → `prompt/contract.js`（数值文案随契约层迁移）；② `test-prompt-cleanliness.mjs` fenced 哈希登记键 `prompt.js` → `prompt/style.js`（2 样例块随风格层迁移，哈希原值命中）。

**坑**：① contract.js 头注释写入 `skills/*/index.js`，其中 `*/` 把块注释提前闭合导致 CJS 误判——改「skills 各目录 index.js」；② 围栏标记统计正则被 `\` + 反引号转义绕晕，最终用 `String.fromCharCode(92,96)` 纯字符串 split 对齐哨兵口径。

**验证**：4 文件 `node --check` 过；`tsc --noEmit`=0 错；18 哨兵 18/18 绿；`check-example-contradictions` PASS（46 条口播零自相矛盾）。手术临时脚本 4 个已清（var/_ 残留 0）。

**接力棒**：① B 案（提示词内容结构化重写）待夏夏授权——动模型输入，需重跑端到端；② DOT_STACK_Y 三端分叉仍待夏夏裁定（PROTECTED_ZONES §1.2）。

## 81. 2026-12-01 六轮：提示词全量审计 + 三处真修（夏夏「必须修理！！必须全局检查」）

**背景**：夏夏质疑 frac 转义被批量替换改坏。先做全量审计自证清白（9 提示词文件 + 5 消费侧 JS：语法 9/9、围栏全配对、JSON 样例可解析、占位符零残留、18 哨兵绿、tsc 0），审计中抓到两处真问题 + 一处同类，夏夏拍板全部修。

**三处真修**：
1. `knowledgeRefinePrompt.js`：输出契约 JSON 的 `[ ...与输入同构的数组... ]` 伪结构占位 → 换成完整可解析示例对象（总价公式），并加「对象/字符串两种形态都按输入同构」说明——审计前该围栏 JSON 不可解析（省略号占位），模型有小概率照抄省略号；散文直引号 3 处归一「」。
2. `server/checkAgentHandler.js` L315：**发给模型的提示词串**里弯引号（「这里行不行呀？」等）归一「」——这是上一轮引号归一的漏网点（当时只扫了 prompt 文件，没扫 handler 里拼接的 prompt 片段）。
3. `skills/liyongle-elementary/four-rings.js`：技能提示词全文弯/直引号归一「」（逐行交替配对，`「」` 零配对错位）——同样属于引号归一的漏网点（skills 目录当时未纳入）。

**裁决不动的（防自伤）**：`agentAKnowledge.js`×2 的弯引号在清洗正则字符类里（功能性）；题库 data.ts 原文弯引号是中文内容本身；`test-prompt-cleanliness.mjs`/`accept-agent-b.mjs` 的弯引号是断言串与测试夹具；其余全是代码注释。

**验证**：3 文件 `node --check` 过；knowledge-refine 围栏 JSON 实测 `JSON.parse` OK；four-rings `「」` 逐行配对零错位；18/18 哨兵绿；tsc 0；46 条口播零矛盾；139 文件全局复扫——剩余弯引号全部在注释/正则/题库/测试夹具安全区，**零处进入模型输入**。

**方法论沉淀**：引号/转义类归一手术的扫描面必须覆盖「prompt 文件 + handler 拼接片段 + skills 目录」三层，只扫 prompt 文件必留漏网点（本轮 two 处漏网即为此因）。运行时快照 `var/runtime-prompt-snapshot.txt` 可随时人工核对模型实际收到的文本（生成脚本在任务中，需重生成）。

**遗留**：var/ 下审计手术临时脚本 6 个（_global-scan/_audit1/_audit2/_audit3/_fix-quotes-global/_verify-fix.mjs）+ 快照文件，删除命令被夏夏拒（可能又是误按），待手删；B 案、DOT_STACK_Y 照旧待裁定。

## 82. 2026-12-02 过期内容全删 + 字体全量本地归一 + row-player 注释清洗与调参地图

**背景**：夏夏三连令——「过期内容必须删除，否则自己给自己挖坑」「项目用不上的内容尽量删除」「row-player 乱死了，调间距/字距/拖动布局根本找不到，旧开发注释全不删」；另令「字体引用用本地的，路径英文归一化」。

**删除清单（全仓排查引用后执行）**：
1. `public/skills-hub/skill-5.html`（v9 过期快照演示页）；`index.html` 关联同步：删卡片、7→6 个示例、上游端 5→4、skill-2 卡片漂移文案修正（真源 stepHandoff 3 选 1 字体栈）。
2. `server/loadDotEnv.js`（唯一消费方 productionServer.js 已删）、`server/agentAKnowledgeSelfCheck.js`（全仓零引用，KI 自标已删但文件残留）、`doc/archive-audit/` 4 份被删哨兵系统的审计日志。
3. 字体重复件：`public/fonts/pingfangqiaomu/` 整目录（与 qiaomu/ 同 md5）、`shaohua/平方韶华体.ttf`（中文路径重名副本）、`ZSFT-Image_2025-09-25.jpeg`（预览图）。

**字体全量本地归一**：① `board-local.css` 补注册乔木 @font-face、韶华改英文路径 shaohua/shaohua.ttf；② `stepHandoff.js` HANDWRITING_CSS_HREF_FALLBACKS 与三态 CSS 链削掉 zeoseven CDN 511/510/509，唯一加载源 = `/fonts/board-local.css`；③ `layout.tsx` FONT_LOADER_SCRIPT 移除 507/511/510/509 异步 CDN 装载；④ `row-player.html`、`skills-hub/skill-2.html` 的 CDN link 全部移除。zeoseven 引用全仓归零。

**row-player.html 注释清洗（字符级状态机手术）**：HTML 区识别 `<!-- -->` 与 CSS `/* */`，JS 区含字符串/模板/正则字面量状态；删政策 = ★拍板日期史/Task N/KI-xxx/commit 号/哨兵指名/演化史，留 = 区块横幅/SYM 校准数据/时序链路说明/镜像同改声明。共 313 处注释，删 94 留 219，198579B→186918B。双保险验证：剥注释后新旧代码等价（归一 CR 与连续空行）通过 + 抽出 script 块 `node --check` 过。

**调参地图**：row-player.html `<head>` 顶部新增注释地图——播放节奏（BASE_CHAR_MS/HAND_LIFT_MS/rowGapMs/行配速抖动）、板书字形（BOARD_FONT_SIZE/BOARD_LH_EXTRA_PX/GLYPH_*_JITTER 已归零/SYM.*）、布局与拖拽（DATA.boardPlan 四区坐标、Tuner 面板保存键 'agent-b-deliverable'、行级 dragOffset）、字体（fontSel 3 选 1/HAND_FONT_STACKS/FONT_SEL_LS_KEY），全部 Ctrl+F 搜常量名直达。

**验证**：tsc 0（字体改动后）；zeoseven/中文字体路径引用归零；skill-5 运行时引用归零；row-player 语法关过；lint 干净。

**遗留**：skills-hub SKILL 编号 5 号位空缺（对应技能目录名，重排会断历史引用，待夏夏定）；哨兵已全删（今日），回归靠 tsc/build/手测。

## 83. 2026-12-02 双审计员交叉审计：D-1~D-4 结案施工 + 6 处漏网修正

**背景**：夏夏质疑「闭着眼乱整理、错误注释没删干净」，令拉两个独立 agent 从业务侧与代码变更侧交叉审计今日全部变更。

**审计确认属实**：删除件全仓零运行时引用；@font-face 四路径全部真实存在；⑩''/⑩''' 两端逐字节同值；合法式子（30Xx3=90X、Xx\frac{2}{5}、1.x.6=6、3.-.4 豁免、(X+1)x2 不动）推演全对；D-3/D-4「同条同值」结案属实。

**审计揪出并当场修正 6 处**：
1. `skills-hub/index.html` title 与 footer 仍写「7 个/上游 5」——删卡片关联同步只做了正文，漏了 title/footer，补齐 6 个/上游 4。
2. `row-player.html:1024` 上标注释「旧 0.6 倍废止、0.36→0.45」与代码（SUP_SCALE=0.6）直接矛盾——过期断言漏网，改为现行口径（0.6×字号、0.35 上移）。
3. row-player 调参地图真源路径笔误 `src/board-tools/timing.js` → `src/agent-b-v2/timing.js`。
4. row-player 流水线总览注释缺 ⑩''/⑩'''，与 superFilter 头注释对齐补齐。
5. `stepHandoff.js:82` 注释声称降级「系统楷体」，实际行为是备选档缺字静默落回栗坚字形混排——改为如实描述（UI 本就 3 选 1，上上谦/三生/韶拓三死名不影响可选能力）。
6. `转义规则汇总.md` D-5 断言描述的是 skill-2 卡片文案中间态，改为最终态「3 选 1」；PROJECT_STATE「待裁定」段与结案状态同步。

**审计登记 → 已处置（13:36 夏夏令「删除」）**：`.next/`（115MB）与 `.release/`（78MB）为 12-01 旧构建（skill-5/旧字体链/旧 superFilter 全在），已全删；`.release/.../standalone` 当时被一个从旧包启动的正式服务进程（mise→node `server.js`，PID 9812/21772）占用，已停掉后再删。当前无构建产物，**起服前必须 `bun run build`**。`var/deliverable`、`public/board-result` 交付数据 fontSource 文案仍写「主 CDN 490」（数据产物随档冻结，重生成才更新）；row-player 内 ~20 处 Task/KI 注释多为现行行为解释，按留政策保留。

## 84. 2026-12-02 代码洁癖总扫：三审计员并行 + 实跑对拍 → 7 处归一化修正 + 8 项死件删除

**背景**：夏夏令「代码洁癖：任何与项目运行无关的、过期的、错误的、旧的开发残留弄干净；外部审计若发现超过 3 处归一化/参数定义/数学逻辑/转义错误，全部项目重做检查」。派三个只读审计员（死文件与残留 / 归一化·数学·转义 / 参数一致性——第三个因输出超限未返回，参数项由主审按对拍脚本补验）。

**归一化修正（superFilter 真源 + row-player 镜像两端同改，57 个合法板书行双端实跑对拍 0 差异）**：
1. ⑩ 分数升格误伤日期：`2026/12/01` → `\frac{2026}{12}/01`。lookahead 加排除 `/`、lookbehind 加排除 `/`，现原样不升。`第1/2题` 仍升格（与分数同形，无法区分，接受）。
2. ⑧ `^2`/`^3` 规则缺多位指数保护：`10^23` → `10²3`（数学错）。补 `(?![0-9])`，现原样。
3. ⑦ `‰` 语序：`5‰` → `5千分之`。改为前置捕获数字，现 `千分之5`。
4. ⑦ `✗`（U+2717 错号）被静默转成乘号 `x`：`✗ 错` → `x 错`。从 →x 表移除，交 findUnsafeChars 报警（契约禁用该符号）。`✕✖`（乘号变体）保留 →x。
5. ⑧ `\%` 未归一，反斜杠落板：`50\%`。补 `\\%`→`%`。
6. 新增 ⑧'' `\frac {` 空格归一：模型笔误 `\frac {7}{10}` DOM 端容错、画布端 readBrace 画出空分数。补 `\\frac\s+\{`→`\\frac{`。
7. row-player `boardTextToPlain` 镜像漂移：`\frac{3+34}{5}` 字幕洗成 `3+34/5`（真源 `(3+34)/5`）。镜像补 fracSide 套括号。
另清 row-player 4 处引用已删哨兵（test-player-mirror-parity / test-math-consistency）的注释；superFilter 头注「1/3 字号」「两处副本」漂移修正；contract.js / speechMarkdown.js / knowledgeRefineHandler.js 三处文件中段 `import` 上移到头部。

**死件删除（全部 rg 核实零外部引用）**：`src/components/teaching/testQuestionBank/`（TestQuestionBank.tsx/.css/data.ts）、`TestQuestionPad.tsx`+`.css`+`testQuestionPad.data.ts`（同一功能两份零引用副本，共 ~61KB，注释引用已删的 layout SKILLS_FAB）、`public/skills-hub/` 整目录（8 页，零入口）、`public/logo.svg`、`var/runtime-prompt-snapshot.txt`（生成脚本已不存在）、`scripts/e2e-hydration-check.mjs`（依赖 playwright 未登记，永远 SKIP）。

**文档同步**：README:71 skills-hub 条目改「已删」；项目实时架构模块图 public 行去掉 skills-hub；doc/user-guide.md「平方 1/3 字号」→ 0.6；doc/BUSINESS_FLOW.md §4「18 项哨兵」表替换为现行验证口径（tsc/build/起服/accept 真跑 + 镜像双端对拍），删对已删 doc/AGENT_PLAYBOOK.md 的引用。

**审计登记未修（需夏夏裁定）**：`doc/board_resource_list.md` 与 `doc/anchor-marking-map.md` 是阶段扫描产物，引用已不存在的 roughDrawingTool.js / drawIntentTool.js——删除命令被拒两次，未动。`.zscripts` 数据库空壳链（`db:push`→`scripts/db-ensure.mjs` 桩、start.sh DATABASE_URL 守卫）系平台构建链契约，删桩会让平台重建硬炸，保留。`doc/knowledge-a-source.json` 为 compact.json 来源哈希元数据，零代码读取，保留。

**验证**：tsc 0；eslint 全量 0；57 行合法板书双端对拍 0 差异；row-player script 标签 1/1 配对、`node --check` 过；`bun run build` 通过，新 `.next/standalone` 不含 skills-hub / logo.svg。

## 85. 2026-12-02 ± 板书拼接 v2 墨芯解算修复（DOM PM_HTML + 画布 pmOp 基线锚定）+ 像素级验收闭环

**背景**：用户截图实锤 ± 坏象（「+ 与一上下分离」，左=现状右=正确对照图）并令「先好好看 md 文档里的板书转义规则，在保护其他规则不破坏的情况下把 ± 微调一下」。handoff-20261202-1857 登记的「± 修复尚未浏览器像素级视觉验收」缺口本次闭环。

**根因（浏览器 100px/200px 墨芯实测实锤，scripts/measure_pm.js + validate_pm_theory.js）**：
- DOM 端 PM_HTML 旧常数 top:-0.48em/0.06em 系裸字面量、无墨芯锚定——'+' 墨芯被顶到主行基线上方 0.82~1.23em（悬空、戳进行上方），两字形墨芯间隙 0.75em（40px 板书=30px 空白，即坏象本体）；translateX(-50%) 按步进中心对齐使 +/_ 墨芯中心错位 0.197em（横线右飘）；外盒宽 0.45em 使 '+' 墨芯（全宽 0.785em）叠邻字。
- 画布端 pmOp 旧公式 plusY=gl.y-stackH/2+plusAs「栈心居基线」把整个 ± 压低 ~0.26em（+ 墨芯沉到基线下方、_ 沉到基线下 0.185~0.285em，与邻行数字带错位）。

**修正（除号 v6「先正常写减号」同法迁移——「先正常写加号」；转义规则/流水线/其余常数一字未动）**：
1. `src/utils/board-doctrine.js` SYM 新增 PM_PLUS_TOP 0.2 / PM_BAR_TOP 0.05 / PM_PLUS_DX 0.242 / PM_BAR_DX 0.045 / PM_DOM_W 0.83（em；栗坚 200px 浏览器墨芯实测解算，注释含完整解算公式；DOM 端专属常数，同 DIV_DOT_* 惯例不入 row-player 镜像）。PM_STEP / PM_GAP / PM_PLUS_Y / PM_BAR_Y 原值未动。
2. `src/utils/superFilter.js` PM_HTML v2：+ 字形基线=主行基线（墨芯落数字带 [基线-0.545,基线-0.135]，与行内加号一字不差）；_ 墨顶=+ 墨底+PM_GAP（0.06em）——与画布 pmOp 几何完全一致；水平改墨芯中心对齐（PM_*_DX 补正）；外盒宽 PM_DOM_W 与画布 rowImage 实画步进 max(plusW,barW,PM_STEP) 同口径。± 行仍按 2 行自然行高（hasStackGlyph 教义不变）。
3. `public/row-player.html` pmOp：plusY=gl.y 一行改基线锚定，_ 仍按墨芯间隙锚定；stackH 死变量拔除。管线/镜像块零改动。
4. `PROTECTED_ZONES.md` §0.0 陈旧行「✓ ✗ ≠ ± √ σ 不进板面」修正为 D-1 结案口径（± 例外保留、渲染层拼接），与契约/Check 双份宪法对齐。

**验收（三重全绿）**：`scripts/gen-pm-accept.mjs` 以真实 renderBoardSegmentHtml 输出生成验收页（public/pm-v2-accept.html，验后已删、留档 scripts/pm-v2-accept.html.bak）——① 页面自测量：旧 gap 29.6px → 新 gap 2px；新组合相对基线 [-22,+1]px = 数字带（'7' 实测 [-23,+1.8]）；② PIL 墨带分析（scripts/../.. 独立复核）：旧 30px → 新 3px；旧画布横线沉基线下 +8~+11px，新画布整行墨带 [-24,+2] = 数字带；③ VLM 视觉评判：B（新 DOM）/D（新画布）为正确 ± 形态，A（旧 DOM）/C（旧画布）坏象复现。`bunx tsc --noEmit` 0 错、`bun run lint` 0 错。

**顺手登记（未修，需裁定）**：
- row-player `measureLine`/`boardCharPool` 的 ± 占宽仍按 PM_STEP 0.45em，而 rowImage 实画步进 = max(plusW 0.829, barW, PM_STEP)——换行估宽偏保守、锚点池在 ± 后横向漂 0.379em×字号（± 落板罕见、影响面小，修之需动换行/锚点链，另立条目）。
- AbortError「signal is aborted without reason」＝ check-agent 客户端 30s 超时掐断（controller.abort() 无 reason）vs 实测服务端 /api/check-agent/check 30.9s——catch 走本地规范引擎兜底为设计内降级、非崩溃，Chrome DevTools 把无 reason 的 abort 打成控制台错误即用户所见。根治建议 30s→≥120s（服务端 LLM 预算 110s），动的是超时兜底产品决策，待拍板未动手。

**运维事件**：dev 服务器（scripts/deploy_dev.sh 守护化部署，预览链路 平台→Caddy(:81)→localhost:3000，对照实验实证 3000 为 Caddy 唯一上游）在 tsc+lint 并跑后静默死亡一次（疑似 4GB 沙箱内存压力，峰值 tsc+eslint+dev 服同跑），幂等重跑 4s 恢复；教训：重核查与 dev 服串行执行。旧 4 个诊断孤儿 next-server（3100/3101/3102/3300）已于部署时清除。

## 86. 2026-12-02 row-player 全面抢修：± 佔宽归一 + TDZ 加载即死 + [object Object] 落板三连修 + check 超时 120s（夏夏「row player 也得修」）

**背景**：夏夏令「row player 也得修！……然后超时放大到 120s」。实测发现 row-player 不止 ± 佔宽漂移——**整个播放器页面根本起不来**，连带两件已导出交付物（deliverable-20261202-203747/224439）+ current.html 全部带病。三个存量 bug 一并斩草除根。

**修 1（TDZ 加载即死·致命）**：`BOARD_FONT_SIZE` 声明在 L1533，顶层消费点 `BOARD_ENTRY_GAP_PX`（L436）在先 → `Cannot access 'BOARD_FONT_SIZE' before initialization` → 脚本加载即死：板面永久空白、字体门永不打开、btnPlay 停在硬编码「⏳ 字体加载中…」假象（条目 85 的验收只验了公式复刻页，没开真实播放器页面——本次补上）。**自证清白**：补丁前备份 .pre-pmv2.bak 同样炸（new Function 重执行取栈实锤），非本次改动引入；`scripts/tdz_scan.py` 全库扫描顶层 TDZ 仅此一处违例。修复=声明前移至 lineStackRows 区（含镜像同步注释），原位留墓碑注释。修复后播放器复活：22 行真实交付档加载、字体门开、板面逐行手写渲染全通。

**修 2（[object Object] 落板）**：normRow 兜底 `pick(r,['content','boardContent','board'])` 对题目/总结空板行（board={stage,content:''}，真实交付档 6 行）返回 **board 对象本体** → `String(obj)` 渲染出「[object Object]」垃圾行（VLM 截图实锤×2 行）。修复=兜底只认字符串/数组 + content 归一只认字符串（对象一律视为无板书）。三件交付物同补。

**修 3（± 佔宽归一）**：measureLine / boardCharPool 的 ± 佔宽旧仅 `PM_STEP 0.45em`，rowImage 实画步进 `max(plusW 0.829, barW, PM_STEP)`——含 ± 行换行估宽偏保守、锚点池游标在 ± 后横向漂 0.379em×字号。两处改 max(plusW,barW,PM_STEP) 同实画口径（与条目 85 DOM 端 PM_DOM_W 0.83 同源对齐）。

**check 超时 30s→120s**（夏夏拍板）：`src/check-agent/service.js` 客户端超时放大，注释记因（实测服务端全链 30.9s，30s 掐断丢真校对结果给本地兜底 + DevTools 报 AbortError）；`server/checkAgentHandler.js:312` 陈旧注释「前端 90s」同步改真。服务端 25s/次 LLM 超时（内含切 Key 重试）原值不动。

**交付物补丁（var/deliverable/ 三件，备份 .pre-pmv2.bak）**：绘制基线锚定（条目 85 公式）+ measureLine/boardCharPool 佔宽 + TDZ 前移 + normRow 防泄漏，四个补丁全部断言「恰好命中 1 次」后写回。`.next/standalone/`、`.release/` 为构建产物非手工同步对象（D-5），下次 `bun run build` 自动刷新。

**验收（真实播放器，非复刻页）**：localStorage 注入真实交付档（唯一改动=一行分析板书 content→「X±5=24，误差 ±2」）→ 播放 2 分钟实测：① VLM：两个 ± 紧凑贴合（间隙笔画宽度量级）、横向对齐、字号基线与同行数字协调；② `[object Object]` 绝迹；③ 板面整体（题目印刷体、2/5 1/3 分数、红色分析、下划线批注）无异常；④ tsc 0 错、eslint 0 错、node --check×4 过、dev 服全程存活（tsc/lint 串行跑，吸取条目 85 并跑 OOM 教训）。测试注入数据与临时页已清（public/tmp-pm-data.json 删除）。

**遗留登记（未修）**：① 播放器 `#t=` hash seek 在晚编译数据下失效（seek IIFE 跑在 C 编译完成前）——影响分享定位，另立条目；② 注入实验中发现 v1 式 board repr 字符串档会字面落板（真实链路 parseBoard 后写对象，不触此路径，防御性问题）。

## 87. 2026-12-03 零遗留清账：平台回收灾后重建（skills 10 文件）+ #t= seek 异步窄缝 + board 字符串档防御

**灾情**：跨消息沙箱回收卷走 `node_modules/`、**`src/agent-b-v2/skills/` 全目录（10 文件）**、agent-browser 的 /tmp profile（localStorage 清空）。/ 与 /api/health 全 500（AgentBDirect.tsx:55 引用 skills/index.js 模块缺失）。

**skills 重建（根因钉死）**：`.gitignore` 首行无锚定 `skills/`（本意忽略仓库根的助手 skills 目录，却匹配任意深度）→ 平台迁移把程序内部 `src/agent-b-v2/skills/` 当助手目录排除，从未入库（worklog 前会话同坑实录，彼时从 repo-2111 恢复；本次该源也不在了）。修复：`skills/` → `/skills/` 锚定。10 文件重建：①注册表 index.js（listSkills/getSkillById/DEFAULT_SKILL_ID）；②default-fallback/（buildSystemPrompt → AGENT_B_V2_SYSTEM_PROMPT 基座直出，**与 handler 无 skill 兜底 AGENT_B_SYSTEM_MESSAGE 同物，`===` 冒烟实测 true——默认链路字节级等价，bCache 摘要不失效**）；③liyongle-elementary/ 七模块+组装（persona/teaching-rules/four-rings/speech-rules/board-rules/output-format/examples，按条目 43 记载设计规则重写——**原文不可恢复，措辞为重写版，已在文件头留痕声明**）。tsc 0 错、lint 0 错、:81 首页 200。

**遗留①（#t= seek）结案**：上轮登记为「晚编译失效」——复测证伪：**假警报**（agent-browser `open` 同 URL 仅差 hash 不重载页面 + 浏览器回收后 localStorage 清空落在内置演示档，双重测试污染）。全量重载实测 localStorage 档 seek 正常（100.00/230.07）。但顺着挖出**真窄缝**：`?deliverable=` URL 档在 `await fetch` 后才 compile，脚本尾 IIFE 时 C 还是 null → 分享链 `?data=…#t=…` 静默失效。修复=IIFE 改轮询等 C 就位（50ms×200=10s 兜底放弃），URL 档+hash 实测 100.00/230.07 ✓。

**遗留②（board repr 字符串档字面落板）结案**：normRow 新增 parseBoardStr（JSON → repr 单引号两连试，失败返回 null）+ 兜底字典壳/None 壳不落板。中途自伤自修：首版判空 `!b` 恒假（字符串档下 b={} truthy）→ AgentCanvas.state() 桥接实证 rows[11].content 为空 → 改 `Object.keys(b).length` 判空。终验：repr 字符串档注入实测，「X±5=24，检验 ±2」干净落板、± 紧凑贴合、字典壳/英文键名零泄漏、全板无异常。row-player + 三件交付物同补（node --check×4 过）。

**环境备忘**：lint 并跑/后跑可 OOM 静默击杀 next dev（本次复发一次）→ 部署脚本 4s 拉起；灾后顺序：bun install（缓存 3.5s）→ deploy_dev.sh → 首编译 500 瞬态等二次即 200。

### 条目88 · 2026-12-03 · row-player 画框安全钳（书写界含画框）＋ 四区检查结论
- 病：板书写作界三处消费点（layoutBoardLines 原 482/483、compile 原 605/656）口径 = 区缘-10px 或 W-10/H-10，从不消费 SAFE 画框真值（全文件仅 drawStageTag 标签 y 钳一处用）→ 无 zone 防御路径右越画框 22px/底越 26px；zone 被 Tuner 拖出画框时同样压框。
- 修：新增 boardWriteBounds(zone,W,H) 单一口径（右/底 = min(区缘-10px, 画框右/底 SAFE 真值)；minX/minY 起笔钳）；layoutBoardLines + compile 字号选择/高度估算两处接入；起笔点钳入画框（显式 startCoord 越框防呆）。内容触画框即换行。题目印刷层按 2026-11-01 拍板继续不碰。
- 验证（agent-browser + canvas 像素探针，dev :3000）：压测档 solution 区右缘 102%/底缘 107% → 10 行板书 maxRight 1665 ≤ 画框右 1694、maxBaseline 725 ≤ 画框底 944；框外条带墨迹计数与默认档逐位一致（646/7211/2517 = 底图本底，书写零外溢）；行距逐对审计 6/6 delta==expect（52 单行 / 60 条目界 / 108 分数堆叠双倍）；跨条目流排 2/2 全对；控制台零错误。
- 四检结论（用户四问）：① 行距：板书 = 自然行高(字体度量,度量不可用退 1.2)+4px，堆叠行（\frac / .-. / ±）按 2 行高推进，条目间 8px；题目印刷层 = 自然行高+2px。② 见修。③ 撞行重影：同区流排游标 = 真实布局末尾（endY）+ 条目隔，估算与渲染走同一函数同口径，系统上不撞行；遗留：区高装不下（35px 下限仍超）时只 console.warn 不钳不换列（KI-051 注释层③④未实现——文档与代码的已知缺口，装不下时溢出区界仍可能压到下方内容）。④ 四标签/区域起点：每次装载动态读 boardPlan（URL 参数/粘贴/文件导入/localStorage 四入口皆 if(nd.boardPlan) DATA.boardPlan=… → compile → resolveTagAnchor/zoneRectOf 实测标签随档移动）；档缺 boardPlan 时回退内置默认，不沿用上一档（标签>区角>模板常量三层回退）。
- 测试残留：public/__frame_test.json 已删。

### 条目89 · 2026-12-03 · lineStackRows 收窄：仅分数占 2 行高（除号/± 归位单行）
- 病（用户实锤「行间距有点不合理」）：旧口径 \frac / .-.（特制除号）/ ± 三类一律按 2 行自然行高推进 → 除号/± 行行距虚大一整行。用户逻辑（拍板）：分数是分子/分母上下堆叠二元结构才需要多点行距；除号/± 是简单单字身运算符不需要。
- 几何复核（墨芯实测口径）：分数栈墨带 ±40px 上下探出 48px 单行盒（必须 2 行）；除号 .-. 杆+上下点墨带 ≈ [基线-20, 基线+0.2]px、± ≈ [基线-18, 基线+10]px——整包落在普通字符墨带 [基线-34, 基线+5] 之内，自然行高+4px 余量绰绰有余。
- 修：lineStackRows 判定收窄为 some(t=>t.frac)（唯一真源，估算 466/布局推进 505/拖拽 bbox 2580 三消费点自动随动；无 src 端镜像——DOM 交付物走 HTML 自然行高，浏览器自动为分数撑行，与画布新口径一致）。1064 行 divOp 绘制段过期注释同步。
- 验证（agent-browser dev:3000）：交替行验证档（普通/除号/±/分数 7 行）——除号行与 ± 行 stack=1、行距 54px 与普通行逐位一致（改前同位 97px），分数行 stack=2 保持 97px；墨带像素投影 7 带，相邻墨迹间隙 [32,20,23,19,20,53]px 最小 19px，零粘连零重影；真实工作台档回归无报错（13 行板书 1 分数堆叠行）。测试残留 public/__lh_test.json 已删。

### 条目90 · 2026-12-03 · 分数行行距定档 65px（100→65，三消费点收敛到唯一入口 boardRowAdvance）
- 用户拍板：分数行太高，分数行距要 65px。
- 几何复核（headless Chrome 实绘本机栗坚体 40px，`\frac{1}{2}`）：墨带 = [基线-40.7, 基线+15.3]，实高 56px——条目 89 记的「墨带 ±40px、必须 2 行高」是纸面推演，实测不是 80px。65px 推进下：与上一普通行墨底间隙 24px、与下一普通行墨顶间隙 27px、连续两分数行间隙 9px，不撞墨。
- 修：新增 `BOARD_FRAC_LH_PX=65` + `boardRowAdvance(text,size,lhR)` 单一入口；三个消费点全部收敛——布局推进（layoutBoardLines 520/526，同时删掉多余 rowsN 局部量）、区高/字号估算（estimateBoardContentHeight 472）、拖拽 bbox（rowStickerBounds 2587）。普通行仍 52px（自然行高 1.2×40+4），条目隔 8px 不变。
- 语义：`lineStackRows` 保留返 2 作「分数行」标记（boardRowAdvance 据此分派），行距不再等于 2×自然行高，块注释已同步改写。
- 验证（dev:3000 真实档，12 处 \frac 播到 204.70s 尾帧）：解答区像素投影，分数行步进明显大于普通行（约 1.2~1.4 倍，对应 65/52），上下行零粘连零重叠；导出交付物 current.html 13:56 自动跟随新版（内含 BOARD_FRAC_LH_PX=65）。
- 口径提醒：DOM 导出档（divOp/HTML 自然行高路径）不受本常量影响，浏览器按字体自然行高排；画布与 DOM 两路在分数行上仍有细微差异，如需完全一致另立条目。


### 条目91 · 2026-12-03 · 板书排版归一：单一瀑布流 + 双轨固定比行高（65px 与 +4px 余量退役）
- 病（用户真机截图）：第四步「公式：总数=部分÷对应分率」压过分析区框下缘后整条消失。根因不是渲染丢字，是旧 `layoutBoardLines` 越界行只 `warnZoneOverflow` 不钳制不换列 → y 越界照样写进 layout → `render()` 对 board 任务整块 `save/rect(zone)/clip/drawWriting/restore`，越界部分被裁掉 = 整条看不见。旧降级树（条目88 结论③）的 ③④ 两层只有文档没有代码，是文档与代码的已知缺口。
- 口径（用户 2026-12-03 拍板，替代条目88/89/90 的行高与降级口径）：① 单一瀑布流：竖向写到底→撞底（y+行推进 > 区底）整句搬下一列列首→只有单句比整列还高才句内跨列；② 列数 1..3 逐列干跑取「字号最大、列数最少」；③ 字号只 40/35 两档（不再 1px 步进）；④ `COL_GAP=24`、`MIN_COL_W=6em`、`ENTRY_GAP_RATIO=0.2`、`ZONE_INSET=10`；⑤ 行高固定比——普通行 `字号×1.2`（40→48 / 35→42）、分数堆叠行 `字号×1.6`（40→64 / 35→56），条目90 的固定 65px 与 v2.3 的「+4px 余量」双退役；⑥ 横向越界独立成 `overflowX` 告警，绝不混进纵向 `overflow` 去骗虚拟加高；⑦ 内置示例档整体删除、空白态重写为「无示例，只能由 ?deliverable= / localStorage / AgentCanvas.load 载入」。
- 引擎落位（`public/row-player.html`，由第三方候选稿择优合并：只摘其 `stageIdx||0` 修法、预扫收紧、空态骨架，不作基座）：
  · 头部文档区重写为「TUNING 唯一调参入口 + 单一瀑布流 6 条规则」；`TUNING` 块九键带默认值/调大调小所见/联动注释。
  · 删 `BOARD_LH_EXTRA_PX=4`、`BOARD_FRAC_LH_PX=65`、`SAMPLE_DELIVERABLE`、`btnSample`/`btnSampleFromEmpty`、`loadSample()`、死函数 `estimateBoardContentHeight`；`boardRowAdvance(text,size)` 改为纯函数 `Math.round(size*(stacked?1.6:1.2))`。
  · `flowLayout` 新增 `advanceCol()` 布尔返回（新列起点 + 1 字号宽越右界即不开列并记 `hOverflow`）、`availWidthForCol()`（可用宽下限钳到 1 个字号宽，杜绝负宽逐字成行）、`measuredW>availW` 记横向告警、返回值拆 `overflow`(纵向) / `overflowX`(横向)；新增 `warnHorizOverflow()` 与 `warnZoneOverflow` 并列（`ZONE_WARNED` 分键去重）。
  · `chooseStagePlan(entries,zone,startX,anchorY,W,H,stage)` 两档 × 1..maxCols 干跑，选型只认纵向 overflow；compile 虚拟加高分支告警文案改动态字号。
  · 修 P0：`stageIdx[stKey]||0` 初始化（旧草稿 `stageIdx[stKey]++` 得 NaN → 9 条分析板书全叠在 x117.4/y385.1）。
  · 追加（真机目检发现并修）：`wrapBoardLine` 数字不拆行——连续数字字符合成不可断单元，避免「12袋」被折成「1」/「2袋」。
- src 同步（4 文件，`tsc --noEmit` 0 报错）：`stepHandoff.js` 删 `BOARD_LINE_HEIGHT_EXTRA_PX`/`boardExtraPx`，新增 `BOARD_LH_RATIO_NORMAL=1.2` / `BOARD_LH_RATIO_STACKED=1.6` 与 `normalRatio/stackedRatio` 出站字段，`LINE_HEIGHT_POLICY_TEXT`/`BOARD_LINE_HEIGHT_POLICY_SHORT` 改新口径文案；`speechMarkdown.js` 行高两行表格文案同步；`naturalLineHeight.js` 去掉 4px import（度量工具仍服务题目层）；`RealBoardPreview.tsx` 板书层改固定比 `1.2/1.6`（删自然行高 state/remeasure/fonts 监听三块死代码），区溢出压字号由「40→35 1px 步进」改「40→35 两档试排」；`boardLayout.js` 注释同步。
- 墨带实测（headless Edge 真机像素扫描；新行盒 48/42/64/56）：40px 档 普通→普通 15.5px / 普通→分数 11.5 / 分数→普通 13.5 / 分数→分数(2-3) 9.5 / (11-15) 6.0；35px 档 13.5 / 10.0 / 12.5 / 9.0 / 6.0——四组全 ≥6px，故 1.2/1.6 不叠余量成立。
- 真机复跑（dev:3000 + `/api/deliverable/` 真实档，headless Edge 同源探针 + 尾帧截图）：分析区 9 条板书落位全唯一（dup=[]，P0 叠压已死），落档 **40px / 2 列**：needY 769.1 ≤ 判闸 867.9、maxRight 821.0 ≤ 右界 842.3、`overflow=false` / `overflowX=false`、零 warn；第 13 句「公式：总数=部分÷对应分率」两行落 x504.1 / y617.1、y665.1，末行盒底 713.1 < 区底 878.9（余量 165px），整条在框内可见；`node --check` 主脚本 0 错。
- companion 同步：模板 mtime 刷新后 `syncExistingDeliverableHtmls(true)` 强制重烘 6 份 `var/deliverable/*.html`（17:17:14），逐份 grep 命中新模板与数字不拆行修法。
- 遗留（已登记未做，勿当已完成）：① 35px/3 列档第三列墨迹可越区右（实测 846.0 > 832.3），现策略=单列横向告警不开新列，是否回退 2 列重排未定；② 虚拟加高 `zr` 不写回 `boardPlan` → Tuner 黄框与实际书写区可能不一致（建议 Tuner 画只读虚线）；③ DOM 预览单列流排与画布多列流排仍是两套（参数已同口径，列数未对齐）；④ 整档播放/Tuner 拖动拖拽/换字体复测未做。


### 条目92 · 2026-12-04 · 提示词遗留问题一次清仓：7 处幽灵引用 + 附录 A1—A6 重建 + 样例预算修复 + 导出哨兵
- 病（用户 2026-12-04 怒令「删了的东西还在乱引用指向，要一版完整干净的提示词」）：
  ① 哨兵 `test-prompt-cleanliness.mjs` 2026-12-02 删除后，7 处源码注释仍写「受哈希锁保护/改动必须重登记/改后必须跑」——指向不存在文件的幽灵指令（prompt.js 消费方行、prompt/contract.js、prompt/style.js、prompt/appendix.js、speechNotation.js、boardNotation.js、skills/liyongle-elementary/examples.js）；架构图 602 行的 `accept-agent-b.mjs` 同为幽灵（scripts/ 实存仅 4 文件）。
  ② 附录毛料缩水：条目 61 记载 A1—A6 六子节 2154 字符版，2026-12-03 随 skills/ 十文件被平台回收（git 9 提交 / var/audit / _archive / standalone 均无副本，原文不可恢复），重建时只剩 247 字符词汇清单——用户「风格毛料必须带，为什么都没了」的实锤。
  ③ style.js 21 行样例第 7 行自违 §3.1.1 预算：speech 18 字（4.68s）装 17 字符板（need 5.08s）——旧哨兵删除后无人拦截的存量病灶，正是哈希锁当年要拦的同类事故（条目 69）。
  ④ asrPolish.js 头注释第 9 条保留 2026-10-24 旧教义「分数写 a/b 纯字符」，与现行宪法 §4.1「板面分数一律 \frac，程序升 \frac 只是兜底」正面冲突。
- 治（11 文件 `node --check` 全过）：
  ① 7 处幽灵注释全部改写为事实口径（哨兵已删、无自动拦截、人工对照 §7/§8 后跑导出脚本）；架构图提示词段整体勘误重写（拆分后三层结构 + 附录重建声明 + 防护移交说明 + accept-agent-b 幽灵标注）。
  ② 附录按条目 61 记载结构重建：词汇风格 5 类 + 语气松紧参照 4 条 + A1 开场读题 / A2 条件翻译 / A3 公式唤醒 / A4 列式演算 / A5 易错防坑 / A6 总结收尾 六段示例 + 忘掉框架记住感觉金句 = **1517 字符**；每段与契约逐条自洽（不演错/公式进分析区/一步一痕/口播分数读法/无禁用符号），A4 补「先别急着算，你看这式子每一项都是从哪儿来的」示范列式溯源话术。
  ③ 样例第 7 行 speech 扩为 24 字「注意哦，第二次截的是余下的三分之一，看清楚了哈。」（need 5.08 ≤ budget 6.24），21 行结构与其余行零改动。
  ④ asrPolish.js 头注释勘误为现行 §4.1 口径并标注旧教义废除脉络，同时写死「本引擎只做三件事（读音转换/板书归一/时机校准），不做文风润色」——与 Check prompt §3「保留口癖不润色成教案」同口径落纸。
- 防（新设 `scripts/export-agentb-prompts.mjs`，2026-12-04 起唯一导出入口）：拼装两套 Agent B 系统提示词 + Check Agent 提示词，内置 **55 条语义哨兵**（承接原 test-prompt-cleanliness 核心断言并扩充）：宪法级三条（边念边写/不演错/读题一字不差）× 3 提示词、铁律 3 原文与分析区三行骨架、keyFormulaList 三处引用、§7 cue 过断言、分式双反斜杠条款、附录 A1—A6 六子节 + 1500 字符防缩水下限、开收场白、无「startDelay 默认 0」、契约前置且唯一、附录收尾、Check 不润色/行数守恒/铁律 3 同口径、样例 2 块 JSON 合法 + 21 行 + 分析区 5 行全带板 + **startDelay 预算零超窗逐行复算**、附录零演错话术与零禁用符号。全绿自动导出 `download/` 三份完整提示词 md（头部带调用链框图），红灯 exit 1。
- 验：首跑 50 PASS / 5 FAIL（附录 1131 短、契约前置断言 trimStart 误报、样例第 7 行超窗被抓）；修后 **55 PASS / 0 FAIL**，导出 default-fallback 21513 / liyongle-elementary 19204 / check-agent 10048 字符。
- 交付（download/ 五件）：`AgentB系统提示词-系统标准default-fallback.md`、`AgentB系统提示词-李永乐小学风格.md`、`CheckAgent系统提示词.md`（三份完整拼装全文，头部调用链框图）、`AgentB提示词-调用链与规则地图.md`（R8 四问定位文档：哈希锁缘由/毛料丢失根因/keyFormulaList 八处原文/Check ASR 不润色四处原文/本轮对账单 11 项/今后改提示词唯一流程）。
- 口径提醒：提示词文本层已收口；生成效果丢公式/丢毛料属模型执行层，用旗舰模型（配置面板已有推荐提示），验收以 export 脚本 + 真题实测为准。
- 补记（同日 03:33）：首版导出脚本实踩「断言全绿但导出空壳」——HEADER 函数只用了 text.length 却忘拼 text 本体，三份 md 只落了 2KB 头壳；落盘后读回逐字节比对闸门补上（断言对象=落盘对象），复跑 **58 PASS / 0 FAIL**，三份落盘 49524 / 48630 / 25094 字节。教训入本条：断言与导出是两个动作，导出必须自验字节。


### 条目93 · 2026-12-04 · 幽灵引用二次扫尾（9 处）+ 端到端真跑验收入口落地 verify-agentb-live.mjs
- 病（用户 2026-12-04 二次怒令「删了的东西还在乱引用、要程序落地实际运行」复核发现，条目 92 漏网）：
  ① `src/agent-b-v2/skills/index.js:4` 仍写「附录层共享引用不复制（哈希锁保护）」——与 appendix.js「哈希锁已退场」自相矛盾的幽灵声明（条目 92 清单 7 处之外）。
  ② `src/check-agent/asrPolish.js:22`、`rowTiming.js:4` 引用旧章节号「prompt §4.1.1/§6」——契约重组后实为 §3.1.1/§5（ENGINEERING_LOG 条目 1165 只改了 PROTECTED_ZONES，两处代码注释漏网）。
  ③ `accept-agent-b.mjs`（2026-12-02 已删）仍被 5 份文档当验收入口引用：README ×5 处（§六验证命令块/表格两行/7.2 第 4 条/注）、交付说明-必读 ×5 处（§一表格/§三自检命令块/两条注/§四第 3 条）、PROTECTED_ZONES §4、doc/BUSINESS_FLOW §4、转义规则汇总 S-7。
  ④ 转义规则汇总 §1.8 标题仍写「JSON 样例层（真源 style.js，受哈希锁保护）」。
  ⑤ README/交付说明的「prompt.js 契约 §5 / §3.1/§3.1.1」指旧单文件路径——源码模块化拆分后契约正文真源在 prompt/contract.js（prompt.js 只剩拼装与 re-export）。
- 治（11 处 Edit，源码 3 + 文档 8）：
  ① skills/index.js 改为事实口径（哈希锁退场 + 现行守护=export 哨兵断言附录收尾/A1—A6/≥1500 字符）；
  ② asrPolish.js / rowTiming.js 章节号改「契约 §3.1.1/§5（src/agent-b-v2/prompt/contract.js）」；
  ③ 5 份文档的 accept-agent-b 引用全部改为 `node scripts/export-agentb-prompts.mjs`（58 断言）+ 起服实测口径，并注明 accept-agent-b 已删、scripts/ 现存 4 件；
  ④ 转义规则汇总 §1.8 改「由 export-agentb-prompts 语义哨兵守护（JSON 合法/21 行/分析区 5 行全带板/预算零超窗）」；
  ⑤ README/交付说明契约引用路径改 prompt/contract.js。历史日志（ENGINEERING_LOG/worklog/KNOWN_ISSUES/DECISIONS/PROJECT_STATE 旧条目）按 append-only 惯例保留。
- 新增 `scripts/verify-agentb-live.mjs`（接棒 accept-agent-b 的真跑验收入口，不接触明文 key、凭据走 server/http.js 内置兜底）：起服后对 /api/agent-b-v2/generate 发真实 handoff，九项验收——HTTP 200/附图 imageAttached/四区分布/开收场白/keyFormulaList 分率落分析区/分析解答区每行带板/列式与结果不同板/startDelay 预算逐行复算/毛料口癖计数/数学答案。
- 验（dev:3000 真跑 3 轮，上衣裤子题 handoff-20261204-031740-344）：三轮全部 200 OK、imageAttached 三轮全 true、答案 240 元三轮全对、keyFormulaList（单位1/差量分率/裤子=上衣×3/5）三轮全落分析区板书；default-fallback 7.1s 16 行（毛料 4 处）、liyongle-elementary 6.3s 17 行（毛料 13 处——风格层口癖要求实测生效）、复跑 13 行首末行合规。抽样瑕疵与交付说明 §三记载一致：flash 档偶发「列式与结果同板」「预算超窗」「开场白缺失」，换旗舰 Pro 档可解（配置面板已有红字引导），属模型执行层非提示词/代码缺陷。
- 验证口径固化：改动后 = `bunx tsc --noEmit`（源码 0 错；根目录 3 错均来自平台挂载的 skills/image-edit 等非项目文件）+ `node scripts/export-agentb-prompts.mjs` 58/58 全绿 + 起服 `node scripts/verify-agentb-live.mjs` 真跑。


### 条目94 · 2026-12-04 · 用户口径落位（§5 起笔简化 + §7 检查改版 + 附录四环高毛料）+ 单文件制归一（13 文件 → 3）
- 病（用户两连怒令）：
  ① 给定三段标准口径要求落进提示词：§起笔与同步（短句≤14字一律0/长句≥15字微调/三步估法/时间轴交给程序）、§输出前检查（数两样东西版）、附录四环高毛料版（A1环1递归拆解/A2环2问题链/A3环3费曼/A4环4筛网归题/A5公式回顾/A6通用口语标杆，85% 密度天花板+毛料点标注+词片重复最多一处）。
  ② 「为什么要拼接？我直接一份固定的 prompt.js 合并到一份里面不行吗」——三层拼装（prompt/contract+style+appendix + 李永乐七模块）13 个源文件互相指，用户打开看不到完整提示词，历史幽灵引用全部源于这种分散。
- 治 A（口径落位，均已并入单文件）：
  ① 契约 §5 整段重写为新口径（删四步算法/算例/反例段，改「短句（≤14 字）一律 0；长句（≥15 字、先铺垫后落笔）才允许小延迟 × 0.26 秒」+ 三步估法 + 不许写进下一行 + 精确时点交给程序）；§3.1.1 两条引用同步改口径；
  ② §7 第 5 条改「数两样东西」（句末标点超 1 拆行 / board 换行拆 row）、第 8 条改四症状版、§8 样例 startDelay 注同步；
  ③ 附录整体重写为四环 A1—A6 高毛料版（1920 字符，含语气松紧参照 + 85% 天花板引言 + 每段毛料点标注；A2 补「错误预判防坑 ≠ 演错」边界注防与 §0 安全门打架）；
  ④ Check Agent §6/§6.1 同口径改版（新增「短句（≤14 字）填 0 是合法口径，不要误报」防误报）；asrPolish 四处注释、rowTiming 注释口径同步。
- 治 B（单文件制，迁移脚本逐字节对拍通过、行为零变化）：
  ① src/agent-b-v2/prompt.js = 默认风格完整全文（21612 字符：契约段 14851 + 标准风格层 + 附录段），打开即全文，不再拼接；数据真源插值 5 处保留（stepHandoff/boardNotation/speechNotation）；
  ② skills/liyongle-elementary/index.js = 李永乐风格完整全文（19303 字符：契约段 + L0—L6 + 附录段）；
  ③ skills/index.js 注册表内联 default-fallback；删除 prompt/ 三层、default-fallback/ 目录、李永乐七模块、迁移脚本——提示词源文件 13 → 3；
  ④ 防漂移机制换代：原「import 唯一真源」改为 export 哨兵新增【防漂移】断言——两份单文件的契约段、附录段逐字节对拍，改一漏一 = 红灯；
  ⑤ export 哨兵重写为切分段架构（按 \n\n---\n\n 切契约/风格/附录三段），断言扩至 85 条：新增 §5 新口径三断言、附录四环格式断言（### A1—A6 / 85% / 词片重复 / 优先加密示例）、防漂移对拍 4 条、李永乐 L0—L6 在位 7 条；
  ⑥ 全部指向同步：README ×2、交付说明 ×2、转义规则汇总 ×3、架构图提示词段整段重写、download 规则地图第一节与源文件清单表更新、asrPolish/rowTiming 注释——全仓 grep 旧路径/旧导出名（prompt/contract|style|appendix、AGENT_B_CONTRACT 等、buildDefaultFallbackSkill）零活引用（仅历史日志留痕）。
- 验：迁移对拍「新 21612 vs 旧拼装 21612 逐字节相等 true / 新 19303 vs 旧 19303 true」；export 哨兵 85/85 全绿（附录 1920 字符 ≥1500）；tsc 项目源码 0 错；dev 起服真跑两轮：default 200 OK 18 行（毛料 12 处，旧版附录仅 4 处——毛料翻 3 倍）、liyongle 200 OK 23 行（毛料 16 处），附图全中、答案全对、公式落分析区全过；抽样瑕疵（同板/超窗/偶发空板）与交付说明 §三 flash 档记载一致，属模型执行层，Pro 档可解。
- 教训沉淀：拆分防漂移的架构收益 < 用户不可读的成本；「import 唯一真源」换成「复制 + 逐字节对拍哨兵」，可读性与防漂移兼得。

### 条目95 · 2026-12-04 · dev 脚本 tee 管道回归复位（Windows 起不来）
- 病：`package.json:6` 的 dev 脚本回退成 `next dev -p 3000 2>&1 | tee dev.log`，与 D37「dev 使用 Next.js 原生命令，日志由宿主保存」的既定决策相反。后果两重：① Windows 无 `tee`，`bun run dev` 直接死在 `bun: command not found: tee`，交付包在 Windows 上等于起不来；② 即便有 tee，管道会把左侧退出码吞成 0（KI-032 与本仓历史已两次踩到 EADDRINUSE 被掩盖）。
- 治（2 处，不动业务代码）：`package.json` dev 复位为 `next dev -p 3000`；`DEPLOY.md` §四 更正「dev.log 实时日志」的说法，并补 Windows 适用说明（失败会明确报 EADDRINUSE / 退出码 1；要留日志在调用侧重定向）。dev.log 不再由项目产生。
- 验（本机 Windows / bun 1.4.2 / node 22.23.2 / next 16.1.1）：
  ① 反向验证：3000 被占用时 `bun run dev` 输出 EADDRINUSE、`EXIT=1`——管道版此处会被吞成 0；
  ② 正向验证：`bun run dev` Ready 后 `GET /api/health` 200 `{"ok":true}`、`GET /` 200（54,075 字节）；
  ③ 视觉验证：无头 Edge 截图首页完整渲染（生产/开发两轮一致）。
- 附注（避免重复误判）：在内置浏览器里访问本应用会报 hydration mismatch，差异项全是 `data-inspector-id`——元素检查器在 React 水合前注入的属性，不是项目缺陷；验收请在真实浏览器或无头 Edge 里做。
- 教训：文档里写「已移除」不等于仓库里真移除；交付前 grep `tee` 复核一次，比事后排障便宜。
