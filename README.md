# 讲题视频工作台（Next.js 版）· 使用说明书

给小学数学老师 / 家长的 AI 讲题工具：**拍一道题 → 自动生成分步讲解（口播 + 手写板书）→ 一键配音 → 录成讲题视频**。

> 本项目免费开放使用，**开箱即用、零配置**——AI 识别 / 讲解生成 / 语音合成的密钥已内置在代码里，无需申请、无需填任何参数。
> **2026-12-05 校准**：`bunx tsc --noEmit` 全仓 0 错（曾报错的 `examples/websocket/*` 已随 examples 目录删除）；`public/board-preview.html` 与 `scripts/build-release.sh` 已不在仓。内置密钥是「开箱即用」的保命设计，公开仓库前必须轮换。
> **2026-12-06 R5 复验**：tsc 0 错、自检五脚本全绿、`node scripts/export-agentb-prompts.mjs` **122 断言全绿**（旧文档「58 断言」口径已过期修正）；dev 起服 `/`、`/board-preview`、`/api/health` 200。页面/组件/触发点分析见 `doc/页面与API分析.md`。

---

## 一、快速上手（三步出片）

1. **上传题目**：打开网页 → 拍照 / 上传题目图片（也可以直接手填题干）→ 点「识别」
2. **生成讲解**：确认题目后进入分镜表，点「生成」自动产出五字段（环节 / 口播稿 / 板书 / 动作 / 时长），不满意可整表重新生成或逐格手改
3. **出片**：
   - 点 **「一键语音」**：并发 3 路批量给所有行配音（绿勾 = 完成，失败行点行内 ↻ 重试）
   - 点 **「生成交付单页」**：得到离线播放页（音频 / 题目图随包）
   - 打开交付单页 → **1 ▶ 播放 → 2 ✍ 批注 → 3 ● 录制** → 得到讲题视频（WebM）

## 二、各功能区速查

| 位置 | 干什么用 |
|---|---|
| 第 1 步（上传 / 识别） | 题目图识别、知识点抽取、板书布局预览（📐 可拖拽调整） |
| 分镜表（Agent B） | 每行 = 一段讲解：口播稿、板书内容、强调动作、语音 |
| 「一键语音」按钮 | 批量补齐全部缺失行的配音（并发 3，对齐 3 枚 key 轮询） |
| Check Agent | 自动校对五字段（除号 / 分数 / 口播一致性），弹窗给修正建议 |
| 交付弹窗 | 下载离线播放页 / 标准 ZIP 交付包（解压双击即播，含字体） |
| 播放页（lite player） | 1 播放 → 2 批注 → 3 录制，支持四区手写字体切换 |

## 三、使用约定（双向尊重）

工具保证音色不串音，也请使用者遵守：

1. 先选音色，再生成。
2. 一条视频只用一种音色。
3. 中途换音色需重新生成。
4. 交付前确认音色一致。

> 界面音色下拉旁的「约定」可随时查看。

## 四、常见问题

- **识别不准 / 识别失败**：图片拍清楚一点（题干完整、光线充足）；或直接手填题干跳过识别
- **语音失败 / 某行没声**：多为免费接口瞬时限流，点该行 ↻ 重试即可；失败行汇总提示会告诉你是哪几行
- **录制没有声音**：录制走系统音频，需允许浏览器「分享标签页音频」；导出 WebM 后如需 MP4 请用任意在线转换器
- **除号 / 分数显示**：板书内部记法为除号 `.-.`、分数 `\frac{7}{15}`（手填时简单写法 `7/15` 也会自动升格为上下分结构），程序统一渲染成手写体，导出物自动转回 ÷ 与 a/b 给人看，无需手改

## 五、部署（给部署者）

零配置部署：密钥已内置代码，**不依赖任何 .env**（提供 env 仅作覆盖，见 DEPLOY.md）。

开工前先读 `doc/BUSINESS_FLOW.md`（业务流图谱·API 映射表）、`doc/页面与API分析.md`（页面/组件/触发点分析）与 `doc/sop/00-系统全景设计规划图.mmd`（全景架构图）；问题清单见 `doc/问题清单.md`，变更记录见 `doc/变更树.md`。

## 六、调板书书写速度（唯一流程见 §七）

**当前基准：240ms/字（≈4.2 字/秒）。** 改速度的固定顺序、提示词同步、验证**全部以 §七 7.2 为唯一口径**——本节不再单列改动点清单，避免两份清单漂移打架（2026-12-01 归一：原 5 处改动点表中 ③⑤ 已是派生值，禁止手改）。

**改完怎么验（照抄即可）**

```bash
bunx tsc --noEmit                        # 类型零错
bun run build                            # 构建通过
node scripts/export-agentb-prompts.mjs   # 提示词侧 122 条断言全绿（含 startDelay 预算零超窗）
```

> 注：原哨兵测试体系（`scripts/test-*.mjs` 18 项）与 `accept-agent-b.mjs` 已于 2026-12-02 全部删除（夏夏拍板）；改动验证改为 tsc + build + 手测 + 提示词侧 export-agentb-prompts.mjs 全绿。

**三条容易踩的坑**

1. 别只改 `row-player.html`：AgentB 按提示词里的秒数估 `startDelay`，估算口径不跟着改，模型就会把板估晚。
2. **压窗会让实际书写变快**：本行音频装不下板书时，播放器会把书写时长压到窗口内（下限 300ms），此时实际速度高于 240ms/字——这是防越行，不是速度设定。
3. `public/skills-hub/` 演示页（含旧 220ms/字口径归档）已于 2026-12-02 整目录删除，零入口零引用。

> 落笔时间 `startDelay` 的规则同源：短句（≤14 字）为 0，长句才允许小延迟，且 `startDelay + 板书书写时长 ≤ 本行口播时长 − 1 秒（抬笔）`；本行没写完不许排下一行，全页同一时刻只允许一处落笔。详见 `src/agent-b-v2/prompt.js` §5（单文件完整提示词）。

---

## 七、时间口径（改速度前必读，改完必验证）

板书和口播的时序全项目只有一套尺。**任何“手写约 4.2 字/秒”“约 240ms”的副本都是 bug**，已统一为派生值。

### 7.1 三把尺

| 口径 | 值 | 唯一真源 | 谁在读它 |
|---|---|---|---|
| 板书书写 | 240ms/字（≈4.2 字/秒） | `src/agent-b-v2/timing.js` → `BASE_CHAR_WRITE_MS` | 播放器 `public/row-player.html`（`BASE_CHAR_MS` 镜像）、`stepHandoff`（字数/秒派生）、两份提示词文案、`rowTiming`、`export-agentb-prompts`（预算断言） |
| 口播预算 | 0.26 秒/字（≈3.8 字/秒） | `timing.js` → `RHYTHM_SPEECH_SEC_PER_CHAR` | Agent B 契约 §4.3/§6、Check prompt、`asrPolish`（起笔）、`rowTiming`（行窗）、`export-agentb-prompts`（预算断言） |
| 抬笔 | 1000ms | `boardToolTiming.js` → `MIN_HAND_LIFT_GAP_MS`（真源）→ `timing.js` → `HAND_LIFT_GAP_MS`（转发） | row-player（`HAND_LIFT_MS` 镜像）、两份提示词、行时间轴 |

另有两条**不要混用**的口径：
- `AGENT_B_V2_SPEECH_RATE = 160 字/分`（0.375 秒/字）：**只在没有音频时凑演示时长**，不参与起笔、不参与行窗预算。
- `AGENT_B_V2_ROW_GAP_MS = 1000`：行与行之间的播放停顿；与抬笔不是一回事，但默认同值。

### 7.2 改速度的固定顺序（少一步都会漂）

1. 改 `src/agent-b-v2/timing.js` 的 `BASE_CHAR_WRITE_MS`（板书）、`RHYTHM_SPEECH_SEC_PER_CHAR`（口播预算）、`HAND_LIFT_GAP_MS`（抬笔）。
2. 同步 `public/row-player.html` 的 `BASE_CHAR_MS`、`HAND_LIFT_MS`——它跑在浏览器里，import 不了 TS，只能镜像，必须同值。
3. 同步两份提示词里的数字文案：`src/agent-b-v2/prompt.js`（默认风格单文件全文）§4.3/§6 与 `src/agent-b-v2/skills/liyongle-elementary/index.js`（李永乐风格单文件全文）同段、`src/check-agent/prompt.js`（同款）——契约段在两份单文件里是同一段文本，改一处必须同步另一处，export 脚本逐字节对拍。模型只读文本，文本不改等于没改。
4. `stepHandoff`、`asrPolish`、`rowTiming` 都是派生/import，**不用手改**；发现谁又写死数字，直接删掉改成 import。
5. 验证：`bunx tsc --noEmit` 零错 + 手测播放器节奏（哨兵测试体系已于 2026-12-02 删除，无自动回归）。
6. 重新 `bun run build`、重启 standalone、重打交付包。

### 7.3 常见坑

- **只改代码不改提示词**：模型仍按旧的 240/0.26 算，生成表和播放器各说各话。
- **只改提示词不改播放器**：文案说 4.2 字/秒，实际按旧值写，越算越偏。
- **拿 0.375 当预算**：那是演示兜底语速，比预算宽 1.4 倍，会把“装不下”误判成“装得下”。
- **startDelay 填 0 交差**：音画同步铁律——口播到哪、笔就写到哪，0 只允许「开口即板」（规则真源 `src/agent-b-v2/prompt.js` §5；播放器侧钳制见 `public/row-player.html` compile 的 startDelay 兜底）。

## 八、参数修改总地图（要改参数，看这一节就够）

**一条总规则**：参数有三个来源，优先级 **界面「Agent 配置」面板填写 > `.env` 文件 > 代码内置默认**。界面留空、`.env` 留空 = 用内置默认（开箱即用）。

**生效方式（关键）**：
- `.env` 里的 `NEXT_PUBLIC_*`（AI 三路）是 **build 期内联**——改完必须重新 `bun run build` 并重启才生效，只重启没用；
- `.env` 里的 `FISH_AUDIO_*`（语音）是 **运行时读取**——重启服务即生效，不用 build；
- 界面面板填写即时生效，存浏览器 localStorage。

### 8.1 AI 三路参数（识别 / 讲解生成 / 校对：endpoint、apiKey、model）

**改法一：`.env` 文件（推荐，不用动代码）**。`.env` 里已按块排好，照着注释填即可：

| 块 | 变量 | 管谁 |
|---|---|---|
| 【一】 | `NEXT_PUBLIC_AGENT_A_API_ENDPOINT / _KEY / _MODEL` | 只换 Agent A 识题 |
| 【二】 | `NEXT_PUBLIC_AI_API_ENDPOINT / _KEY / _MODEL` | 共享层：A / B / Check **三个一起换** |
| 【三】 | `NEXT_PUBLIC_AGENT_B_API_ENDPOINT / _KEY / _MODEL` | 只换 Agent B 讲解生成 |
| 【四】 | `NEXT_PUBLIC_CHECK_API_ENDPOINT / _KEY / _MODEL` | 只换 Check 校对 |

- **三层链**：专属变量 > 共享变量 > 内置默认。想换一路填专属，想整体换上游填共享层。
- **撞墙轮换**：`_KEY` 一栏可填**多把 key 用英文逗号隔开**（全角"，"也认）——自动轮询，某把 429 限流自动换下一把。
- **约束**：【二】共享层 3 项与【五】Fish 4 项绑定「全填或全空」，只填一半会导致该路配置不完整（运行时可能整体走内置默认）；专属层【一】【三】【四】不受约束，可单独只填一块。

**改法二：改代码内置默认（三处真源）**：

| 用途 | 文件 | 要改的位置 | 当前默认上游 |
|---|---|---|---|
| Agent A 识题 | `src/lib/userApiConfig.js` | `DEFAULT_USER_API_CONFIG` 三字段（约 L38-42） | `apihub.agnes-ai.com` |
| Agent B 生成 | `src/lib/agentBApiConfig.js` | 预设三件套（约 L16-21） | `api.agnes-ai.cn` |
| Check 校对 | `src/lib/checkAgentApiConfig.js` | `FALLBACK_CHECK_AGENT_PRESET` 三字段（约 L21-25） | `apihub.agnes-ai.com` |

`server/http.js` 的 `DEFAULT_PRESET_*`（L76-78）是从 `FALLBACK_CHECK_AGENT_PRESET` 派生的，**不用单独改**，写了就是第四份副本。

### 8.2 Fish 语音参数（base_url、keys、model、音色）

四参数都有 env 覆盖（`.env`【五】块）+ 代码内置（全在 `server/fishAudioHandler.js` L15-21）：

| 参数 | env 变量 | 代码内置 | 说明 |
|---|---|---|---|
| 接口地址 | `FISH_AUDIO_API_BASE_URL` | `https://api.fish.audio` | 一般不动 |
| API key 池 | `FISH_AUDIO_API_KEYS` | `DEFAULT_API_KEYS` 数组（L15-19，3 把） | **逗号隔开多把 = 轮换**，设了 env 则整池替代内置 |
| 模型 | `FISH_AUDIO_MODEL` | `s2.1-pro-free` | |
| 音色 | `FISH_AUDIO_REFERENCE_ID` | `fcee4dd83484...` | 换音色就是换这个 ID |

### 8.3 时序 / 书写速度参数

板书速度、口播预算、抬笔间隔——**唯一口径见 §七**（真源 `src/agent-b-v2/timing.js`，改动有固定六步流程），本节不重复。

### 8.4 换默认 Key 的固定动作（少一步都会留下旧 key）

1. 改 8.1 里对应处（env 或代码，推荐 env；改代码则三处都看）。
2. 若 `.env` 里设过同名变量，清掉或改成新值——env 优先级高于内置默认，残留旧值会一直盖住你的新 key。
3. 生效：AI 三路必须重新 `bun run build` 并重启；Fish 只需重启服务。
4. 验证：`bunx tsc --noEmit` 零错 + AI 三路重启后实测一次生成；Fish 重启后实测语音。

> 历史说明：2026-11-30 曾设「历代预设迁移表 LEGACY_PRESETS」帮助 loomex 时代老用户自动迁移；2026-12-02 夏夏拍板删除（交付后用户全是全新浏览器，无旧快照，过期机制不留代码）。从此换预设直接改即可；若未来某代预设更换时存在大量存了旧快照的老用户，届时再评估是否重建迁移机制。

### 8.5 换 Key 的常见坑

- **改了 `NEXT_PUBLIC_*` 只重启不 build**：build 期内联，旧值还焊在产物里，必须重新 `bun run build`。
- **老用户浏览器里存着旧快照**：表单留空才走内置默认；老用户若曾手填过配置，localStorage 里存的是他们自己填的值，换内置默认对他们不生效（需自行清空或改填）。
- **`.env` 残留旧值**：优先级高于内置默认，盖住你新改的 key。
- **三路各改各的、互不知道**：Agent A/B/Check 三个文件各自一套预设，换上游时三处一起看。
- **`server/http.js` 再写死一份 key**：那里是派生，不是真源。

> 安全提醒：内置 key 是「开箱即用」的保命设计；交付/外发前若要公开仓库，先轮换 key，再把 `DEFAULT_*` 改成只读环境变量。
