# Project memory

## Product intent & audience

- 应用：小学数学讲解视频生成工作台（Next.js）
- 核心流程已包含：板书预览页（/board-preview）、交付物（HTML/JSON 下载）、交接单页面、健康检查接口、TTS 音频缓存服务

## Brand personality & voice

- 未从对话中推断出明确的品牌/语气设定。

## Visual design & UX direction

- 未从对话中推断出具体视觉/交互方向。

## Decisions, constraints & rationale

- 沙箱环境仅支持 WASM 版构建工具：dev 模式（Turbopack 热更新）无法运行；用 webpack 模式或生产构建 + 服务器启动来验证。
- 服务器绑定到容器内部地址；预览跑在 3000 端口。
- TTS 音频 404 问题已通过重写规则修复，且生效中。
- 已知行为（非 bug）：`/deliverable/current` 不带扩展名会 404，需用 `/deliverable/current.html`。

## Open questions & assumptions

- 用户侧是否有可用预览窗口尚未确认。
- 交付物不带扩展名 404 是有意设计还是待改进，待用户反馈。