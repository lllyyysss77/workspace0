# 发布交接 — 讲题工作台 → ZCode Sites（2026-12-04）

## 状态：万事俱备，仅差凭证

本地发布物已 100% 就绪并通过全部验证，只在最后上传一步被
`UNAUTHENTICATED`（上游 zcode-server 401）挡住。换新会话后直接执行下述命令即可。

## 一步发布（新会话中执行）

```bash
cd /home/z/my-project && node skills/site-deploy/scripts/zcode-site.mjs deploy .zcode-site/stage --new --name "讲题工作台" --prefix "math-lecture-workbench"
```

- 若提示 `.zcode-site.json` 已存在且站点已链接：去掉 `--new` 直接 `deploy .zcode-site/stage`。
- 成功标准：输出最后一条 `{"event":..., "result":..., "url":...}`，随后
  `curl -s <url>/api/health` 返回 `{"ok":true,...}`。
- 若仍报 `UNAUTHENTICATED`：不是 stage 的问题，是账号侧凭证/权限问题
  （确认 ZCode 已登录且 Sites 功能开通）。

## stage 内容（已验证，勿重做）

- 位置：`.zcode-site/stage/`（85MB / 1790 文件 / 打包后 28.9MB）
- 来源：`bun run build` + `bun run postbuild` 产出的 Next.js standalone
  （自带 linux x86-64 精简 node_modules，与云端 Debian 12 兼容）
- 已排除：`.env`、`upload/`、`download/`、`skills/`、`.next/cache`、
  `var/` 与 `public/{audio-cache,audio,pic,board-result}` 内容（运行期生成物）、
  musl 版 libvips（16MB 冗余）
- `start.sh`：绑定 `0.0.0.0:$PORT`，`NODE_OPTIONS=--max-old-space-size=768`，
  并把运行期写盘目录（`var/`、`public/audio-cache|audio|pic|board-result`）
  以符号链接重定向到 `$DATA_DIR`（`rm -rf` 只删链接不删数据，幂等）
- 重建 stage（如需）：`bash scripts/zcode/build_stage.sh`
  （注意：重跑后需把 smoke/check 产生的 stage 内符号链接删掉再打包）
- 本地冒烟：`bash scripts/zcode/smoke_test.sh`（用 3100 端口，不动 3000）

## 已核验的事实（向用户汇报时可直接引用）

- 本地 `zcode-site check`：`{"status":"live","httpStatus":200}`（69ms 就绪）
- 冒烟实测：`/` 200、`/api/health` ok、`/api/handoff/list` ok 且写盘正确落 `$DATA_DIR`、
  `row-player.html` 与字体 200
- TTS 与 LLM 密钥池均内置在编译产物（`/api/tts/info` 实测 `keyCount:3`；
  `server/http.js` 的 `DEFAULT_PRESET_*` / `server/fishAudioHandler.js` 的 `DEFAULT_API_KEYS`），
  **发布站功能完整，不依赖 .env**
- 上线须知（务必告知用户）：
  1. 站点公开可访问，访客使用会消耗内置 LLM/TTS 配额（项目"保命设计"，未剔除）；
  2. 云端 `$DATA_DIR` 为实例临时盘，回收即清空，冷启动为全新工作台；
  3. 单实例 1GB / 1 vCPU，上限 200 并发，多实例模式不共享内存与数据。

## 相关脚本

- `scripts/zcode/dev-keeper.sh`：本地预览保活（start/ensure/status/restart/stop/down）
- `scripts/zcode/build_stage.sh`：从 standalone 组装 stage
- `scripts/zcode/smoke_test.sh`：云端同款启动方式冒烟测试
