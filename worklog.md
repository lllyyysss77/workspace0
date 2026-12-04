# 项目工作日志（worklog）

> 本文件为多agent共享的单一工作日志，append-only，禁止覆盖已有内容。

---
Task ID: 1
Agent: main-agent
Task: 初始化"SKILL提示词 vs 系统规则一致性校验"运行环境

Work Log:
- 确认 /home/z/my-project/skills/ 下共 67 个 skill，每个含 SKILL.md 提示词文件
- 创建 /home/z/my-project/analysis/ 目录用于各片区agent输出独立报告（避免并发写冲突，最终由主agent统一合并回本日志）
- 制定分片方案：67 个 skill 分为 6 个片区（2-a ~ 2-f），并行派发分析agent

分片方案：
- 2-a（11个）: ASR, LLM, TTS, VLM, agent-browser, ai-news-collectors, aminer-academic-search, aminer-daily-paper, aminer-deep-search, aminer-free-academic, anti-pua
- 2-b（11个）: auto-target-tracker, blog-writer, charts, cheat-sheet, coding-agent, content-strategy, contentanalysis, design, docx, dream-interpreter, experiment-suite
- 2-c（11个）: finance, fullstack-dev, gaokao-collect-student-info, gaokao-fetch-volunteers, gaokao-generate-report, gaokao-recommend-majors, gaokao-recommend-schools, get-fortune-analysis, gift-evaluator, image-edit, image-generation
- 2-d（11个）: image-search, image-understand, interview-designer, interview-prep, jd-resume-tailor, job-intent-tracker, literature-survey, market-research-reports, marketing-mode, mindfulness-meditation, multi-search-engine
- 2-e（11个）: pdf, podcast-generate, pptx, qingyan-research, quiz-html, quiz-mastery, research-explorer, resume-builder, seo-content-writer, skill-creator, skill-finder-cn
- 2-f（12个）: stock-analysis-skill, storyboard-manager, study-buddy, task-review, ui-ux-pro-max, version-management, video-generation, video-understand, visual-design-foundations, web-shader-extractor, writing-plans, xlsx

Stage Summary:
- 环境就绪，等待 6 个并行agent回写 /home/z/my-project/analysis/agent-2-{a..f}.md

---
Task ID: 4
Agent: main-agent
Task: 汇总6个片区分析结果，抽检复核关键矛盾点，合并入worklog

Work Log:
- 6个片区agent全部完成（2-a初派2次被上游400拒绝，改写提示词后成功；2-f同法一次成功），报告落盘 /home/z/my-project/analysis/agent-2-{a..f}.md
- 主agent抽检6个关键❌点全部属实：charts SKILL.md L242 "always call plt.tight_layout()" vs L334 "Prefer constrained_layout=True"（自相矛盾+踩R11）；quiz-html L53/59/62/134/153/157 写 /tmp 与 ~/Desktop；xlsx engines/chart.md L64 tight_layout+loc='best'+L69 SimHei；skill-creator L369/440-441 写 /tmp；coding-agent L17/20/24 写 ~/code；web-shader-extractor L28 解压 /usr/local、L55 ~/.claude、L56/59/64 /tmp
- 汇总统计（67个skill）：✅一致13 ｜ ⚠️轻微/潜在36 ｜ ❌矛盾18

各片区结果：
- 2-a: ✅3/⚠️7/❌1（aminer-deep-search交付物outputs/违规；SDK四件套示例相对路径；LLM/TTS子文件路径失实）
- 2-b: ✅2/⚠️4/❌5（coding-agent ~/code；cheat-sheet 根目录+UniSong字体；charts L242自相矛盾+SimHei；experiment-suite output/；blog-writer 仅Notion不落盘）
- 2-c: ✅2/⚠️8/❌1（gaokao-generate-report终步交付output/；gaokao链/image-*示例路径未锚定download/；fullstack-dev与R1/R14咬合良好）
- 2-d: ✅4/⚠️5/❌2（literature-survey output/+/tmp；market-research-reports writing_outputs/+5个幽灵依赖+sty损坏+正文\newpage踩R5）
- 2-e: ✅1/⚠️5/❌5（pdf子文件briefs/report.md:1406+typesetting/charts.md要求Always tight_layout()踩R11；quiz-html/quiz-mastery /tmp+~/Desktop；research-explorer默认英文踩R7；skill-creator /tmp；pptx路径笔误skills/ppt/+Beamer模块缺失）
- 2-f: ✅1/⚠️7/❌4（version-management 我的项目/+不存在的send_file；xlsx图表引擎tight_layout/SimHei/loc='best'/bbox_inches tight四连踩R11；web-shader-extractor /tmp+/usr/local+~/.claude；storyboard-manager ~/.claude路径）

五大矛盾模式：
1. 交付物路径未锚定download/（R3/R9，约15个❌+大量⚠️）——最普遍
2. matplotlib布局引擎冲突（R11，charts/pdf/xlsx/literature-survey）
3. 中文字体规范不同步（R6/R11，SimHei/UniSong/PingFang vs Noto Sans SC+DejaVu Sans）
4. 幽灵依赖/悬空引用（market-research-reports 5个、marketing-mode 23个、seo-content-writer 20处等）
5. 语言一致性硬编码（R7，research-explorer默认英文、ai-news-collectors/anti-pua固定中文）

Stage Summary:
- 校验完成：67个skill全量比对15条系统规则，18个skill存在明确矛盾、36个有轻微问题、13个完全一致
- 各agent报告存于 /home/z/my-project/analysis/，抽检证实结论可信
- 待办：生成汇总报告文档到download/

---
Task ID: 5
Agent: main-agent
Task: 生成一致性校验汇总报告文档并交付

Work Log:
- 按docx skill完整流程执行：加载create路由+docx-js-core+design-system(R1配方/DM-1调色板)+common-rules(Profile A)+report场景(Template A)+toc规范
- 图表：scripts/audit_chart.py 生成判定分布堆叠柱状图（constrained_layout单引擎+Sarasa Mono SC中文字体回退+图例bbox_to_anchor图外，R11合规；环境无静态NotoSansSC，回退Sarasa）
- 文档：scripts/report_lib.js（组件库：R1封面配方原样移植+表格/正文组件）+ scripts/gen_audit_report.js（三节架构：封面0边距→目录罗马页码→正文阿拉伯页码从1起）
- 后处理链：add_toc_placeholders.py（21条占位，exit 0）→ scripts/fix_toc_dup.py（修复docx-js TableOfContents自带的首条目与占位条目重复问题：域起始run合并入首条目段落+删除残留hyperlink）→ scripts/patch_footers.py（页脚instrText补PAGE \* ROMAN / \* arabic + 删封面空pgNumType）
- 质检：postcheck.py 9/9全过（0错误0警告）；LibreOffice转PDF抽检：10页、目录无重复、正文第3页起、封面像素级验证（深色底95.9%+白标题+青色强调线）

Stage Summary:
- 交付物：/home/z/my-project/download/SKILL提示词与系统规则一致性校验报告.docx（10页，含封面/目录/摘要/七章正文/5表1图）
- 核心结论：67个skill → 一致13（19.4%）/轻微36（53.7%）/矛盾18（26.9%）；提示词更新"主干完成、收尾未竟"；五大根因+P0/P1/P2分档整改建议
- 中间产物：analysis/agent-2-{a..f}.md 六片区详报 + verdict_distribution.png；可复用脚本：audit_chart.py、report_lib.js、gen_audit_report.js、fix_toc_dup.py、patch_footers.py

---
Task ID: 7
Agent: main-agent（Z.ai）
Task: 讲题视频工作台灾难恢复 + v10-v18 修复全量重放（夏夏「先把没有修复到位的东西修复上去，确认都生效」）

Work Log:
- 【灾情】上一会话沙箱随上下文耗尽被回收，「讲题视频工作台」程序全部丢失；用户粘贴完整上下文存档（upload/粘贴了内容_1793170340228.txt，1989行）到本会话
- 【恢复】git clone https://github.com/zo4xia/2111.git（HEAD 4e01e88，Oct27 17:09）→ rsync 迁移到工作区根目录（平台部署约定）→ bun install 912包 → prisma generate → dev server 启动 health 200
- 【鉴定】仓库停在 Oct27 17:09：v10乘号双分支/v12-13教风/v14一步一行/v16苏格拉底/v17问题链/v18对齐 全部未推送；字体已在 public/fonts/（lijian+shaohua）
- 【派发事故】3个并行修复agent（R1渲染链/R2提示词层/R3组件层）Task调用返回上游网络错误，但服务端实际部分执行（superFilter 50行/board-doctrine 16行/timing 22行/prompt 19行/AgentBDirect 24行/layout防御/题库提取脚本 已落），中途被掐；主agent接管逐项补齐
- 【R1 渲染链补齐】row-player.html 17处：UNICODE2SAFE分家（·保留）/LATEX2SAFE词边界+cdot→·/BOARD_SAFE_RE补·/SYM加DOT_SCALE 1.57+DOT_STACK_Y 0.349+DOT_BASE_Y 0.011+DOT_STEP 0.28/tokenizeLine识别·/measureLine+boardCharPool+rowImage布局绘制dotOp墨芯锚定（字体轮廓常数解算，防Chrome曲线字形actualBoundingBox虚增）/gap=0（Task52「234统一」补落地：音频行零间隔onended紧接）/注释口径×2/声音体检HUD（CSS+DOM+auditAudio装载审计+startRow/seekTo挂点，未配音行琥珀徽标警示防「截断」误判）；mathAsrConverter ·→乘以；asrPolish 读法补·+双分支×3
- 【R2 提示词层】prompt.js 4处（教风铁律L153稳重核对/示例2稳重化/乘号双分支/自检清单）；check-agent 8处（1.2读法补·+X/1.3双分支重写/1.6双分支/开场句保护/挤行+落板检查/教风清除/四列对齐）；liyongle套13处（persona/four-rings/speech-rules教风+行间隔1秒+·念法/board-rules乘号双分支+一步一行/four-rings环1苏格拉底落板/output-format/examples乘号+示例2落板示范+示例5题面交代修数字断裂）；contract五字段→四列×2；skillViolations口播·÷禁令+教风正则+挤行启发式（竖式横线豁免）
- 【R3 组件层】题库data.ts（extract脚本生成：111题1-120缺号保真/8分节/39处图片占位/第28题4小题）+TestQuestionBank.tsx+css（悬浮球青蓝/搜索题号关键词/分节折叠跨开关保留/点击复制+message+闪光/图片占位琥珀高亮/Esc关闭）+page.tsx接线（Skills{false&&}隐藏不删）
- 【重大发现①】page.tsx 疑似语法损坏（const andoff, setHandoff]）为 Bash 工具输出渲染层剥离 [h 序列的显示假象——字节级验证 0x5b 0x68 在场，文件完好；所有修复脚本 count==1 断言成功拦截误修（方法论沉淀：显示层不可信，字节断言是唯一防线）
- 【重大发现②】dev server 三连静默死亡（日志无错误直接消失）= Bash 工具会话结束清理子进程 + 4GB内存无swap OOM 双因；对策 setsid 脱离进程组 + NODE_OPTIONS max-old-space-size=1536 + 串行预热，此后稳定
- 【验证】tsc 0错误/eslint 0错误/superFilter五项冒烟（·保留/×归x/cdot3词边界/div词边界/除号在场）/skillViolations四项冒烟（挤行132字4步报/教风哦不对报/稳重话术零误伤/口播·报板书·零误伤）/row-player JS语法/SSR验证（题库按钮tqb-fab渲染+Skills链接元素不在+health 200+首页200+row-player 200）

Stage Summary:
- 程序复活：https://github.com/zo4xia/2111.git 恢复到根目录并跑通，v10-v18 全部修复重放完成
- 增量资产：题库111题小纸条（测试自用）、声音体检HUD、乘号双分支全链（真源+两套提示词+CheckAgent+程序化+渲染）
- 遗留：skills/ 目录 67 个 SKILL.md 的审计修复线（fix-6-a/b/c 未执行，审计报告 analysis/agent-2-{a..f}.md 在，备份 skills-backup-pre-fix-20261028.tar.gz 在）；本会话全部修复未推送 GitHub（建议夏夏验收后推送防再丢）
- 教训：①显示层 [h 剥离假象——字节断言是唯一防线 ②会话结束杀后台进程——setsid ③修复必须及时推送远端

---
Task ID: 8
Agent: main-agent
Task: 夏夏定调「程序是主线、skills 不修不留」——修 500、推 GitHub 备份、清场

Work Log:
- 【定调】夏夏指示：程序是重点（"是程序是程序"），skills 修复线整体关闭，与程序无关的内容删除
- 【500根因】/ 与 /api/health 全 500：AgentBDirect.tsx:59 引用 '@/agent-b-v2/skills/index.js' 但文件缺失——根目录 .gitignore 被上次会话追加无锚定 `skills/` 行（匹配任意深度目录），平台迁移 clone→工作区根目录时把程序内部 src/agent-b-v2/skills/ 当助手 skills 目录排除，从未落进根工作区
- 【恢复】GitHub 仓库（main@4e01e88）本就跟踪全部 10 个 skills 文件；从 repo-2111/src/agent-b-v2/skills/ 原样 cp -a 恢复：index.js + default-fallback/ + liyongle-elementary/（李永乐小学讲课风格 8 文件，上会话 R2 修复的对象）
- 【修复】①删 .gitignore 无锚定 skills/ 行 ②next.config.ts allowedDevOrigins 加 "*.space-z.ai"（修复预览页 /_next/* 资源 403 被拦）③diff -rq 全量比对确认除 skills 外无其他文件被迁移丢失
- 【验证】/ → 200、/api/health → 200、/row-player.html → 200、带预览域 Origin 请求 /_next 静态资源 → 200、bunx tsc --noEmit 退出码 0
- 【推送】repo-2111 白名单 rsync（排除 node_modules/.next/顶层skills/analysis/download/.env/tarball），64 文件 8862 行，commit d7c2b42 以 xiaxia 身份推送 github.com/zo4xia/2111 main：4e01e88..d7c2b42；平台根仓库另提交 f038c77
- 【清场】删除：skills/（61M，67个SKILL.md）、skills-backup-pre-fix-20261028.tar.gz（41M）、analysis/ 六片区审计报告、download/审计docx、scripts/ 五个审计脚本；抢救 extract-question-bank-r3.mjs 入 scripts/ 已一并推送

Stage Summary:
- 程序全绿可用，双重备份（GitHub d7c2b42 + 平台git f038c77），预览跨域放行生效
- skills 审计修复线正式关闭：67 skills 文件夹已删（日后需文档/图表能力可随时重装）
- 遗留提示：GitHub Dependabot 报 3 个依赖高危漏洞（历史存在非本次引入）；GitHub token 已在对话中出现，建议夏夏撤销轮换

---
Task ID: fix-player-load
Agent: main
Task: 修复播放页参数不传输（夏夏报告"播放页面参数都没有传过去"）

Work Log:
- 无头浏览器复现：/deliverable/current.html 报 TypeError: Cannot read properties of null (reading 'W') at render:1661，13 行注入数据被 catch 吞掉降级内置示例
- 定位：load() 函数丢失 C=compile(data) 赋值行 → C 恒 null → render(0) 炸
- git 考古实锤：d7c2b42 提交加 auditAudio(data) 时误把 C=compile(data) 整行替换掉（diff: -C=compile(data); +auditAudio(data);）
- 修复 public/row-player.html load() 补回 C=compile(data)（带回归注释）
- 手动触发 syncExistingDeliverableHtmls(true) 全量重渲染 var/deliverable/ 全部 companion HTML（8 个，旧快照含坏代码必须刷新）
- Playwright 三通道验收全绿：current.html / row-player.html?deliverable= / deliverable-*.html 均 C compiled 13 rows total 90199ms，0 pageerror
- 播放实测：playing=true，音频播放中，时间轴推进正常
- 主仓 + repo-2111 备份仓双提交

Stage Summary:
- 根因：d7c2b42 回归，load() 丢 compile 咽喉行，四条装载通道（URL/localStorage/注入/导入JSON）全部失效
- 附带发现未修：/deliverable/fonts/board-local.css 相对路径 404（仅影响 /deliverable/*.html 场景的字体，row-player.html 主场景正常）；旧图 shot-20261027-170633-017.jpg 404 系用户浏览器 localStorage 旧数据残留，无害
---
Task ID: 10
Agent: main-agent
Task: 清理按钮502根治 + PROTECTED_ZONES改动宪法 + 四模块分工审计 + 网关HTML裸吐收口（夏夏两轮指令）

Work Log:
- 【报障分诊】夏夏报页面2「清理垃圾」`Unexpected token '<', "<!DOCTYPE"`。curl /api/health 000 → 无 next 进程 → dmesg 实锤 OOM killer 杀 next-server(1.85G RSS)——真凶是 dev server 死亡（沙箱挤兑/回收），不是代码回归
- 【夏夏规矩固化】PROTECTED_ZONES.md 落地：全局第一规矩（先懂运行逻辑、逐模块锁死作用/入参/出参契约才许改）+ 符号/手写字体/转义绝对保护区零乱动；模块A审计后纠偏宪法内过时常量（SUP_SCALE 实为 0.6/24px、SUP_BASE_Y 0.35、DOT_STACK_Y 三端分叉挂待裁）
- 【分工】四只读审计 agent：10-a 符号字体保护区（资产完好/哨兵基线旧账KI-044）、10-b API配置全链（空值穿透无裸奔、服务端兜底矩阵完整）、10-c 前端fetch健壮性（7处裸res.json()）、10-d 服务端路由契约（12路由零断链、三哨兵绿）
- 【修复】7处裸fetch→safeJsonFetch（清理按钮/TTS×4/交付单页/page.tsx入口），toFriendlyRefineError升格文件级toFriendlyGatewayError；TTS加120s客户端超时；一键语音归因中性化+原文进console；Step1Entry 747-766死代码块移除；.gitkeep复原
- 【验收】tsc零新错（存量4条不动）/eslint 0/四契约哨兵全绿（cleanup+refine-slim+handoff-route+empty-passthrough 24/24）/dev server重编译200/POST /api/cleanup 200 JSON（首轮清378文件38.7MB当前档全保）
- 【文档】KNOWN_ISSUES +KI-044/+KI-045；ENGINEERING_LOG +条目48；PROJECT_STATE 头部换新；本条

Stage Summary:
- 清理按钮功能恢复（服务重启+前端人话兜底双保险）；预览502分诊口径：先查/api/health，dev server死亡≠代码回归
- 待夏夏裁定：DOT_STACK_Y 0.349 vs 0.254 取哪端归一；哨兵白名单0.6/24px档未收尾（KI-044）

---
Task ID: 11
Agent: main-agent
Task: 归一基线落库 + dev server 保活根治 + 10-d 审计 + 脚本仓库清仓（夏夏指令：先一件一件清理旧的没有收尾做好的东西；当前画布端正确状态归一；该记录的记录）

Work Log:
- 【分诊】会话开始 dev server 进程在场但挂死（R 态 111% CPU、accept 队列 33、health 超时）→ kill 全链（bun/node next/next-server/postcss）干净重启
- 【保活根治】单层 setsid 在非交互 shell 不 fork、仍属 bash 子树，工具调用结束被平台回收（3 次实证：调用内 100s 存活/跨调用必死）；双 fork 过继 tini 后跨调用存活——重启口径写死进 ENGINEERING_LOG 条目 49
- 【归一】上轮全部未提交修复落库 commit 1ebf6a3 + tag canvas-baseline-20261130（37 文件 8528 行）；哨兵 17 项正典 12 绿背书，5 红逐一证明与改动零关联（import 面求交空 + b1f6d79 剔出 v1x + examples.js 指纹钉旧）
- 【审计】派 10-d 只读审计（死代码/旧注释/拼写，锁死入出参）：拼写 0 错、TODO 0、26 份逐字节副本 + 2 份危险旧版、board-preview.html「死文件」误记纠正；报告归档 var/audit/audit-10d-deadcode-20261130.md
- 【清仓】删 28 份根目录冗余脚本（20 副本 + 2 无警告旧版 + 6 v1x 副本，cmp/rg 亲核）、归档 44 件一次性脚本至 _archive/oneoff/（零接线逐一验证）；scripts/README 重写：正典 17 项 + 红绿现状 + 辅助验收 5 件 + 真源注记纠错（DOT_STACK_Y 真源 0.349/镜像 0.254）
- 【水合闭环】e2e-hydration-check 活服务器实测绿（控制台 0 警告）——Step1Entry 水合旧账闭环
- 【宪法纠偏】PROTECTED_ZONES §1.3/§4 移除已归档的 v10 哨兵引用；§5 board-preview.html 纠偏为活 shim
- 【文档】PROJECT_STATE 头部换新+新段；ENGINEERING_LOG +条目49；KNOWN_ISSUES +KI-046；DECISIONS +D45；本条

Stage Summary:
- 画布端正确状态钉死为可回滚基线（git tag canvas-baseline-20261130），出问题先 git diff 对账
- dev server 重启口径统一为双 fork 命令（条目49），单层 setsid 废弃
- 脚本仓库与 README「根下不留一次性」声明首次一致；剩余待裁清单集中 KI-046（字体保护区项须夏夏明示批准）

---
Task ID: 50
Agent: main-agent
Task: 依赖瘦身——17 个零引用包下线（880→563 包 / 684→537MB）

Work Log:
- 取证：274 个文件（src/server/scripts/public/prisma + 7 个配置文件）对待删包名正则求交，零命中；react-dom（Next peer）/tailwindcss-animate（tailwind.config 插件）/roughjs（4 文件）/uuid（1 文件）保留
- 下线 17 项：@mdxeditor/editor（连带 @codesandbox/sandpack-react ≈65MB）、next-auth、next-intl、@tanstack/react-query、@tanstack/react-table、@dnd-kit/{core,sortable,utilities}、@reactuses/core、framer-motion、date-fns、zod、zustand、react-markdown、react-syntax-highlighter、@hookform/resolvers、z-ai-web-dev-sdk
- 执行：改 package.json → bun install（只改锁文件不剪磁盘）→ 清 node_modules 干净重装（Windows 递归删 1667s）→ bun run build 通过（65s compiled，postbuild 齐）
- 结果：563 包（-317）、顶层目录 574→378、536.7MB（-147.7MB）；date-fns 仍在因 react-day-picker/antd peer 引用，非残留
- 验证：/api/health ok、/ 200（54895B）；17 哨兵 12 绿 5 红，红项与条目49 基线逐一对上（KI-044 旧基线 / .env 缺 AI_API_ENDPOINT / 脚本 mock 缺陷），零 Cannot find module
- 坑：哨兵必须 bun 跑（node 会 bun: 协议批量假红）；bun install 不剪磁盘
- 回滚备份：%TEMP%\qhbbak-20261130（package.json + bun.lock）

Stage Summary:
- 依赖面收敛完成并验证，服务在 3000 正常运行；哨兵红项沿用既有旧账，非本轮引入

Agent: main-agent
Task: 死规则与垃圾清理（死 CSS -283 行 / 删构建垃圾 2 个）

Work Log:
- 判据：按「谁产出类名」判死，不靠字符串匹配。ant-message 25 条（已全走 sonner 层）、ant-modal 块（无 antd Modal 导入）、qh-handoff-stats+ant-statistic（src 引用 0）确认死
- 纠错 1：.ant-typography 误删——Step1Entry 实有 22 处 Typography JSX，已还原 import 与选择器，tsc 回到 4 条存量
- 纠错 2：首轮切出悬空选择器块；用 .next/standalone 的 670 行原版作基座重建，只按确证清单重删
- 死类审计：666 个类名前缀级复核，33 候选里 act-*/slip-theme-*/tape-theme-*/board-region-layer-* 属动态拼串保留；17 类零引用整块删除
- 改动量：style-origin 670→513、AgentBDirect -86、BoardPreviewApp -19、VisualTimeline -21；括号全平衡
- 垃圾：删 build.log、tsconfig.tsbuildinfo(599KB)；dev.log 被 dev 进程占用暂留
- 验证：build exit 0(102s)、17 哨兵 12 绿 5 红与基线一致、health+首页+tts 全 200、线上 CSS typography 在 / message+modal 为 0

Stage Summary:
- 死规则与构建垃圾已清，五红沿用既有旧账，服务 3000 正常
Agent: main-agent
Task: 死组件与依赖清仓（ui 49→10 / 依赖 52→19 / 磁盘 -32MB）+ dev 编译态复位

Work Log:
- 修测量：路径分隔符与 GetFullPath 规范化后重算依赖图，src/app 为根，97/145 可达
- 删 39 个不可达 shadcn 组件 + 2 个 hook（备份 %TEMP%\qhbbak-20261130\ui-20261130）
- 依赖 52→19：删 23 radix + 7 组件库 + roughjs/uuid；保留 dialog/select/separator/slot
- bun install 不剪盘 → 按锁差集删 78 个陈旧目录 + 2 空 scope，536.7→504.6MB，顶层 378→336
- 修 package.json 尾逗号（Next 报 Expected double-quoted property name）；postcss 校验 12 个 CSS 全通过
- dev 复位：停 4 进程、删 .next、重启；health / / / tts/info 全 200，无 CssSyntaxError
- 验证：tsc 4 存量、build exit 0(180s)、17 哨兵 12 绿 5 红与基线一致、手写链 5 项哈希未变

Stage Summary:
- 组件层与依赖面收敛完成，运行态已恢复；红线资产零改动
Work Log:
- 提示词归一：prompt.js 拆 AGENT_B_CONTRACT（唯一真源）+ AGENT_B_STYLE_STANDARD，风格包前置契约后只拼差异
- 删 output-format.js、coordinate-rules.js 两个重复模块（备份 %TEMP%\qhbbak-20261130\prompt-refactor）
- 化解冲突：铁律3 统一为"推荐"、样例 startDelay 归零口径、分式补第④档"分母是整体算式"、π 表补 S=πr²、"揉一行"退出
- Check Agent 重编号 §0—§7 与 Agent B 对称，夏夏特注→§5.1 语境优先补充提示
- 踩坑：prompt 正文禁写 ```json 序列（哨兵 fence 配对）、改标题先查哨兵提取锚点
- 验证：17 哨兵 12 绿 5 红与基线一致（红: board-doctrine/key-fallbacks/math-consistency/prompt-cleanliness/row-uid-stability），/api/health 200
- 未验：未实跑完整生成（LLM+TTS 成本），examples.js 围栏哈希旧账待拍板

Stage Summary:
- 两套提示词同构：同一份契约 + 各自风格层，冲突点清零，规则不再双份漂移

Work Log:
- 加约束「一句话/一个内容一个 row」：铁律2 双侧判定 + 新 §4.1 拆行尺度（反例 vs 四行正例）
- 清掉旧「小句群」口径、环2 巨型示例改 7 行分镜、§7 检查项合并，避免自我打折
- Check Agent §2 同步：口播多句挤行给 structure 建议（不改行数）
- 验证：契约 +935 字符（约 +340 token），四处提示词均命中新规则；17 哨兵 12 绿 5 红同基线；health 200
- 未验：未实跑生成；未加程序级口播挤行阈值（易误伤正常短连说）

Work Log:
- 查链：contract/handler 不按 stage 丢板，normalizeBoard 只归一字段 → 问题在提示词不在程序
- 铁律3 由"推荐"改"必须"：口播提到条件/公式/关系，同行 board 必须写出；只有纯提问/铺垫/过渡可空板
- 新增 §4.2 同频规则：分析区三件套分步落板、解答区留四段痕迹、判定"单看 board 能否复述解题链"
- 统计发现锁死样例本身 11 行仅 77 字符板书（分析 4 行 1 空）→ §8 明写"示例密度是下限不是上限"
- Check Agent 同步：丢细节 + 分析区密度（连续两行只说不写=空转）
- 验证：契约 9753 字符，四处含新规则，17 哨兵 12 绿 5 红同基线，health 200
- 待办：真正治本需重写被哈希锁的完整样例并更新哨兵基线（需登记/拍板）

Work Log:
- §7 出前检查加两条硬项：8 边讲边写（板必须本行口播讲到才出现，禁讲完补板/板先于口播/提前写后几行）
- 9 板书独立性：抽掉 speech 单看 board，必须能看到条件（逐条带单位）、原理公式（中文口径+对号）、步骤过程（列式→代入→计算→结果）、总结；缺项补板且补的板要被本行口播讲到
- Check Agent §4 同步两条，错拍走 board_timing/board 报告，独立性缺项走 board 建议
- 验证：契约 10164 字符，17 哨兵 12 绿 5 红同基线，health 200

Work Log:
- 按"错误的示例就改、不要问"重写被哈希锁住的完整样例：11 行稀疏版 → 21 行稠密版（题目 4 行 + 分析 5 行落条件/公式/思路 + 解答 9 行五段留痕 + 总结 3 行）
- examples.js 七个围栏块全文重写，7/7 JSON 合法；board-rules 两个块字节未动
- 附录被第一轮重写误删，从 var/audit/tmp/old-1.body.txt 复原为 AGENT_B_APPENDIX，系统提示词改"契约 + 风格层 + 附录"三段拼装
- 转义病灶：单反斜杠 \frac 在模板字面量里变成换页符（9 处），批量修正为双反斜杠，哨兵复检控制字符 0
- 新增硬约束：单行板书（两件事拆两 row）、解答两行制（列式一行 / =结果一行）、读题锚定 0 个 underline 即重写、板书禁用 ✓ ✗ ≠ ± √ 等装饰符号、分析区落板五行正例、§7 数句末标点与换行的机械自检
- Check Agent §5 同步三条检查：符号禁令 / 读题锚定缺失 / 单板两件事
- 哨兵基线登记：附录改读常量 + 新哈希 2301b723…；sampleHashes 全量换新；补 Check 的 30X·3=90X 口径
- 验证：17 哨兵 13 绿 4 红（prompt-cleanliness 转绿，其余 4 红为存量）；新增 scripts/accept-agent-b.mjs 真跑生成，末轮 38 行六项全过

Work Log:
- 上标口径查证：两端实际 0.6（24px@40px）；0.3333 是过期注释、0.45 从未落地
- superFilter 上标 px 改为由真源算（视觉零变化），改系数即两端同步
- 真 bug：真源 DOT_STACK_Y 0.349 未跟 11-01 画布 0.254，DOM 乘号点偏高约 3.8px；真源归位 0.254
- 两条哨兵断言改写为动态对拍 / 旧档绝迹，避免再被过期期望误导
- 验证：17 哨兵 15 绿 2 红（key-fallbacks 环境、row-uid-stability 脚手架），tsc 4 条存量，health 200

### 2026-12-01 · 音画同步硬口径（条目 60）
- 契约 §6 从「关键词前字数×0.375」改为「边说边写 + 自估装得下」：220ms/字为书写基准，短句 0、长句小延迟、不越行、全页单手互斥。
- 代码三处钳制（contract 合法化、timing 显示轴、player 实播轴），Check Agent 同口径；样例与七块示例 startDelay 归零。
- 真跑 12 次通过 3 次；残余为模型挤行/两行制遵守度，非代码缺陷。

### 2026-12-01 · 板书速度回调（条目 61）
- 实测偏快，BASE_CHAR_MS 220→240（±9%），四处镜像同改（player / timing / stepHandoff / prompt / accept）。
- 哨兵 15/17（存量两红不变），真跑生成未受速度改动影响。

### 2026-12-01 · 速度全链核查 + README 速查（条目 62）
- 6 处运行链路统一 240ms/字，三套提示词 220/0.22 残留为 0；Check Agent 补同尺判定。
- README 新增第六节改动清单与验证命令；technical-guide 三处同步。

### 2026-12-01 · 两条存量红哨兵归零（条目 63）
- key-fallbacks：A/B 组改条件校验（零配置），D 组跟 `DEFAULT_PRESET_*`，Fish 池 ≥3；断言改 assert.ok 防明文 key 入日志。
- row-uid：safeJsonFetch 桩替换 fetch 桩；弹窗 key 断言按现状（__key/rowKey）修正。
- 全量 17/17 绿；仅测试脚本变更，src 未动。

### 2026-12-02 · ± 板书拼接 v2 墨芯解算修复（条目 85）
- 用户截图实锤「+ 与一上下分离」：DOM PM_HTML 裸常数致间隙 0.75em、画布旧「栈心居基线」压低 0.26em；按除号 v6 同法改「先正常写加号」基线锚定 + PM_GAP 墨芯间隙，SYM 新增 5 个 DOM 实测常数，DOM/画布两端几何归一。
- 三重验收：页面自测量 29.6px→2px、PIL 墨带 30px→3px（数字带落位）、VLM 视觉评判通过；tsc/lint 0 错。转义规则一字未动；PROTECTED_ZONES §0.0 陈旧 ± 行同步修正。
- 登记：row-player ± 估宽 0.45em vs 实画 0.829em 漂移、check 客户端 30s 超时 vs 服务端 30.9s（AbortError 来源）均待拍板未修；dev 服疑似 OOM 死亡一次已幂等恢复。

### 2026-12-02 · row-player 三连修 + check 120s（条目 86）
- 「row player 也得修」实勘：播放器 TDZ 加载即死（BOARD_FONT_SIZE 声明晚于顶层消费）、[object Object] 落板（normRow 兜底收 board 对象本体）、± 佔宽 0.45em vs 实画 0.829em 漂移——三处存量 bug 连交付物三件全修（备份 .pre-pmv2.bak），tdz_scan.py 全库扫描仅此一处违例。
- check 客户端超时 30s→120s + checkAgentHandler「90s」陈旧注释改真；服务端 25s/次原值不动。
- 真实播放器 2 分钟实测验收：± 紧凑贴合、基线协调、垃圾字绝迹、全板无异常；tsc/lint 0 错。遗留：#t= seek 晚编译失效已登记。

### 2026-12-03 · 零遗留清账（条目 87）
- 平台回收卷走 node_modules + skills/10 文件 + 浏览器 profile：.gitignore 无锚定 skills/ 根因改 /skills/；default-fallback 字节级等价重建（=== 实测）、liyongle 七模块按条目 43 重写（原文已失，文件头声明）；tsc/lint 0 错。
- 遗留① #t= seek：假警报结案（hash-only 不重载 + profile 清空双重污染），真窄缝（?deliverable= 异步路径）轮询修复实测过；遗留② board 字符串档：parseBoardStr 防御 + 修自家 !b truthy bug，VLM 终验干净落板零泄漏。
- lint 后 OOM 击杀 dev 服一次，deploy 脚本 4s 复活；零遗留收官。

### 2026-12-03 · 完整源码备份 zip（防丢）
- 产出 download/讲题视频工作台-完整备份-20261203.zip（202 文件 18.1MB → 11.7MB，含源码/资产/交付物/文档/.env/bun.lock，排 node_modules+.next 可再生物）；包内统一根目录 + RESTORE-README.txt 三步恢复说明。
- 验收：testzip PASS、skills×10/row-player/配置全在、无 node_modules 泄漏、row-player.html 与 skills/index.js 字节级一致（sha256 比对）、/tmp 解包演练通过。

### 2026-12-03 · row-player 四项检查 + 画框安全钳修复
- 修 row-player.html：板书写作界三处接入画框 SAFE 钳（boardWriteBounds 单一口径），触框即换行、起笔钳入画框；压缩测试档（区缘 102%/107%）像素探针零书写外溢。
- 审计通过：行距 6/6 对、跨条目 2/2 对 delta==expect；堆叠行双倍正确；四标签/区域动态读 boardPlan 实锤（标签随档移位）。
- 交付：download/row-player.html（修复版拷贝）+ 备份 zip 重打（含本修复）。遗留：区高溢出只 warn 不换列（KI-051 ③④未实现）。

### 2026-12-03 · lineStackRows 收窄（用户拍板行距常识归位）
- 除号 .-. / ± 不再占 2 行高（墨带实测都在普通字符墨带内），仅分数保持双倍；行距虚大病根拔除。
- 验证：交替行档 delta 审计 + 墨带投影最小间隙 19px；真实档回归零报错。
- 交付：download/row-player.html 更新 + 备份 zip 重打。

### 2026-12-04 · 提示词 v3 全新整理（用户拍板重写 + 错误规则删除）
- 用户两连指令：①「列式一行、等号结果另写一行」是错误规则必须删（上轮我只对比了贴文新增项、漏了删除项，导致旧规则残留 + §1.2 与铁律重复，本轮认账重做）；②全文重写、编号全换新、旧 §0/宪法级游离/§3.1.1 三级编号废止。
- 病灶全清 6 处：prompt.js 铁律1/§3.2/§8、liyongle 同步 2 处、check-agent L40「列式与结果绝不同板→拆两行」主动拆行错误规则；新口径「一步算式连同等号与结果连写同行（如 10-7=3（米））是标准板书」写入铁律 3.2 / §4.4 / check-agent 2；完整样例 21→17 行（解答区 9 行拆写改 5 行连写，逐行预算复算全过）。
- 新结构：§1 宪法（1.1 安全门/1.2 字符冻结/1.3 节奏）→§2 输入→§3 铁律→§4 输出格式→§5 读法符号→§6 起笔同步→§7 四环→§8 检查 12 条→§9 示例边界；用户贴文内容 47/47 逐条在位；两份单文件契约段/附录段逐字节同源（15196/1922 字符）。
- 配套更新：export 断言 85→95 条（新增连写口径/无旧规则残留负向哨兵/17 行/解答区 5 行连写）、verify-agentb-live 验收哨兵反转为新口径、check-agent 编号引用同步（§2→§3、§4→§5、§4.1⑤→§5.1⑤）、liyongle timingPolicy 幽灵引用修复、四份文档 + 调用链地图旧编号批量更新（含旧→新映射表）；新增 scripts/sync-liyongle-v3.mjs 同步工具；改动前四文件 .pre-rewrite.bak 备份。
- 验证：export 95/95 全绿、tsc src/ 0 错、lint 0 错、内部 § 引用零悬空（17 个引用全有对应标题）、dev 真跑两轮（default + liyongle）10/10 全绿——连写口径生效、startDelay 零超窗、答案 240 对、公式落分析区、毛料 19/14 处。

---
### 2026-12-04 · 用户贴文 §1/四环 两缺口落位（R11 收尾）
- 用户问「prompt.js 补充完毕了吗」：逐条对拍贴文 vs prompt.js —— §1 输入说明 4 条、§1.1 核心字段表 5 行、§1.2 前两点、四环环 1/环 2 骨架与问题链三类均已在位；真缺口仅 2 处。
- 缺口① §1.2 外显逻辑补「循序渐进，不跳步……孩子必须能从题目条件一步步跟到答案」全段；缺口② 环 2 递进式引导示例 row4 补「那……我们来算一算～」毛料前缀（贴文 ASCII 省略号/波浪号按文件惯例归一为 …… 与 ～）。
- 两处同步改 prompt.js 与 liyongle/index.js（各 +111 字符），export 85/85 全绿、契约段两份逐字节同源（14962 字符）、三份成品重导出 download/；tsc src/ 0 错、lint 0 错。

---
Task ID: 2
Agent: main-agent
Task: 幽灵引用二次扫尾（9 处）+ verify-agentb-live.mjs 端到端真跑验收入口

Work Log:
- 复核条目 92 清单，抓出 9 处漏网幽灵引用：skills/index.js「哈希锁保护」矛盾声明、asrPolish/rowTiming 旧章节号 §4.1.1/§6、accept-agent-b.mjs 被 5 份文档（README/交付说明/PROTECTED_ZONES/BUSINESS_FLOW/转义规则汇总）当验收入口引用、转义规则汇总 §1.8 哈希锁口径、README/交付说明 prompt.js 契约旧路径——11 处 Edit 全部改为事实口径
- 新增 scripts/verify-agentb-live.mjs：接棒已删 accept-agent-b 的真跑验收入口（九项验收，凭据走内置兜底不碰 key）
- dev:3000 真跑 3 轮全通：200 OK / imageAttached true / 答案 240 对 / keyFormulaList 公式落分析区；liyongle 风格毛料 13 处 vs default 4 处（风格层生效实锤）；flash 档抽样瑕疵（同板/超窗/开场白偶缺）与交付说明记载一致，Pro 档可解
- 复跑 export-agentb-prompts.mjs 58/58 全绿；三份完整提示词已重导出 download/

Status: DONE

---
Task ID: 3
Agent: main-agent
Task: 用户口径落位（§5/§7/附录四环毛料）+ 单文件制归一（13 文件 → 3）

Work Log:
- 契约 §5 重写为「短句≤14字一律0 / 长句微调 / 时间轴交给程序」口径，§3.1.1/§7/§8 联动更新；附录重写为四环 A1—A6 高毛料版（85% 天花板 + 毛料点标注）；Check Agent §6/6.1 同口径（短句 0 合法不误报）
- 单文件制落地：迁移脚本逐字节对拍通过（默认 21612 / 李永乐 19303 与旧拼装全等），prompt.js 与 liyongle/index.js 各为一份完整全文；删除 prompt/ 三层、default-fallback/、李永乐七模块（13 → 3 文件）
- export 哨兵重写为切分段 + 防漂移对拍架构，85/85 全绿；README/交付说明/转义规则汇总/架构图/规则地图全部指向归一，全仓旧路径零活引用
- dev 真跑：default 200 OK 18 行毛料 12 处、liyongle 200 OK 23 行毛料 16 处（附录毛料密度翻 3 倍生效）；flash 档抽样瑕疵与已知记载一致

Status: DONE
