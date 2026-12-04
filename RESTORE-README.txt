讲题视频工作台 · 完整源码备份（2026-12-03）
==========================================================

【这是什么】
小学数学讲题视频工作台的完整源码快照（Next.js + Agent A/B 双智能体 + 手写板书播放器）。
本包已包含全部源码、配置、资产、最近交付物与工程文档；仅排除了可再生物：
  node_modules/  → bun install 按 bun.lock 秒级重装
  .next/         → 启动/构建时自动重建的编译缓存
  tsconfig.tsbuildinfo → tsc 增量缓存

【恢复三步】
  1. 解压本包，进入目录
  2. bun install            （或 npm install / pnpm install，推荐 bun，最快）
  3. bun run dev            → http://localhost:3000 即工作台
     生产部署：bun run build && bun run start
     手写板书播放器直开：public/row-player.html（可独立运行，双击即可）

【关键路径】
  src/components/teaching/   工作台 UI（AgentBDirect 等）
  src/agent-b-v2/            Agent B（剧本生成）+ skills/ 讲课风格注册表
    ├ default-fallback/      系统标准风格（基座直出，行为字节级等价）
    └ liyongle-elementary/   李永乐小学风格（2026-12-03 按工程日志条目43重写，非原文）
  src/check-agent/           质检 Agent（校验生成的剧本行）
  server/                    API 路由 handler（agentBV2Handler 等）
  public/row-player.html     手写板书微课播放器（含 #t= 定位、?deliverable= 换档）
  var/deliverable/           最近一次交付物（HTML 直开版 + JSON）
  ENGINEERING_LOG.md         工程日志（87 条，含全部修复史）
  worklog.md / DECISIONS.md / PROTECTED_ZONES.md / KNOWN_ISSUES.md

【注意】
  .env 含你的 API key 配置（NEXT_PUBLIC_*_API_KEY 等）——本包请私存，勿外传。
  git 提交前确认 .gitignore 首行是 /skills/（锚定根目录版），
  否则 src/agent-b-v2/skills/ 会被误排除（2026-12-03 灾情根因，详见日志条目87）。
  建议把本 zip 下载到本机留存，不要只存沙箱。
