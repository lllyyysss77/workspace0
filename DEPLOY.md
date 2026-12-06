# 部署与交付标准 — 青花布讲题视频工作台

> 面向接手人 / 运维 / 交付负责人。本文 = 两种交付物的标准 + 部署全流程 + 验收口径。
> 原则：**没有验证过的代码不要说"好了"**——一切以本文验收口径为准。
> 基准：`qinghuabu-teaching-workbench 1.0.0` · Next.js 16.1.1（App Router + Webpack 回退模式，dev/build 显式 `--webpack`，R4 返修）· 2026-12-06 R5 复验
> **2026-12-05 校准**：`scripts/build-release.sh` 已不在仓内，程序交付包改走「四、启动」的生产链（`bun run build` → `build-zcode-stage.sh` → `build_delivery_package.py`）；标准成品包请走工作台 Agent B「下载标准交付包 (ZIP)」或 `GET /api/deliverable/export?projectCode=...`。`bunx tsc --noEmit` 全仓 0 错（examples 目录已删）。

---

## 零、解压即用（3 步上手）

> 拿到 `qinghuabu-teaching-workbench-v1.0.0-delivery.zip` 后，最快跑起来的路径：

```bash
# 1. 解压（zip 内含顶层目录 qinghuabu-teaching-workbench/）
unzip qinghuabu-teaching-workbench-v1.0.0-delivery.zip
cd qinghuabu-teaching-workbench

# 2. 启动（端口默认 3000，可改 PORT=xxxx；自动处理只读卷回退）
bash start.sh

# 3. 浏览器打开
#    http://localhost:3000        工作台首页
#    http://localhost:3000/api/health   健康检查（返回 "ok": true 即成功）
```

**前置条件**：只需 Node.js ≥ 20（无需 bun，无需联网安装依赖——standalone 已自带精简 node_modules）。
**预设 Key**：代码内置 Fish Audio 音色与大模型 Key，开箱即可用；要换 Key 见下方「三、环境变量清单」。
**数据库**：无数据库（Prisma 已彻底拆除，文件即数据库：`var/` + `public/` 运行时档）。

---

## 一、两种交付物（先分清）

| | 成品交付包（ZIP） | 程序交付包（ZIP） |
|---|---|---|
| **给谁** | 最终客户（老师/机构） | 部署运维（自建服务器） |
| **内容** | 单题微课：播放页+音频+题目图+验收清单 | 完整程序：standalone 运行时+start.sh+部署说明 |
| **怎么产** | 工作台 Agent B 弹窗「下载标准交付包 (ZIP)」<br>或 `GET /api/deliverable/export?projectCode=xxx` | `bun run build` → `bash scripts/build-zcode-stage.sh`<br>→ `python3 scripts/build_delivery_package.py` |
| **验收** | 包内 `manifest.json` 的 files[].md5 | 起服后回归 §七 1-3（健康检查/黄金路径） |
| **使用** | 解压 → 双击 `board/*.html` 即播（离线可用） | 解压 → `bash start.sh` |

### 成品交付包结构（格式 v1）

```
deliverable-{项目编码}/
  board/deliverable-{编码}.html   播放页（内嵌播放器+数据，入口）
  audio-cache/*.mp3               行口播音频（与 board/ 同级，勿拆散）
  pic/*.jpg                       题目图（同上）
  data/deliverable-{编码}.json    工程规格（对接/二次开发用）
  manifest.json                   交付清单（bytes+md5；missing/external 如实披露）
  README.txt                      客户使用说明（UTF-8 BOM，含 webm→MP4 转换指引）
```

- 播放页内资源引用为相对路径（`../audio-cache/`），**http 与 file:// 双击双协议均可命中**，离线可用（板书字体已本地化随包 `board/fonts/`，零 CDN 依赖）。
- `manifest.json` 的 `missing` 数组 = 档里引用了但文件已被清理的资源（如 cleanup 后的题目图）——**导出时如实披露，不炸包**；`external` = 外链资源（不入包）。
- 验收脚本口径：逐文件核对 `bytes` + `md5`（manifest 不含自身，自指不成立）。

---

## 二、环境要求

| 项 | 要求 |
|---|---|
| Node.js | ≥ 20（bun ≥ 1.x 更佳，本仓锁文件为 bun.lock） |
| 端口 | 3000（单端口，全部 API/页面同源） |
| 系统 | Linux / macOS / Windows（standalone 自带精简 node_modules） |

## 三、环境变量清单（.env / .env.local）

> 优先级：`.env.local` > `.env`；**本仓 .env 已随库（私有仓库口径，严禁转公开）**——公开前必须完成密钥轮换 + git 历史清洗（内置明文 key 的全部位置见 `doc/问题清单.md`）。

| 变量 | 用途 | 缺省行为 |
|---|---|---|
| `FISH_AUDIO_API_BASE_URL` | Fish Audio TTS 接入点 | `https://api.fish.audio` |
| `FISH_AUDIO_API_KEYS` | TTS 密钥（**多枚半角逗号分隔，逐请求轮询+故障自动切换**） | 未配置时走代码内置 3 把演示密钥兑底（问题清单 0-2，P0 不可动区） |
| `FISH_AUDIO_MODEL` | TTS 模型 | `s2.1-pro-free` |
| `FISH_AUDIO_REFERENCE_ID` | 复刻音色参考 | 内置默认 |
| `NEXT_PUBLIC_AI_API_ENDPOINT` | Agent A/B 大模型接入点（前端读） | 用户在工作台「Agent 配置」抽屉填写（localStorage 持久化） |
| `NEXT_PUBLIC_AI_API_KEY` | 大模型密钥（前端读） | 同上 |
| `NEXT_PUBLIC_AI_API_MODEL` | 多模态识别模型名（前端读） | 同上 |
| `NEXT_PUBLIC_AI_CHECK_MODEL` | 审校 Agent 专用模型（前端读） | 同上 |
| `RUNTIME_DATA_ROOT` | 运行期数据根目录覆盖（server/runtimeStorage.js 唯一真源；自托管定制/持久卷接入用） | 自动探测：cwd 可写且含 package.json 用 cwd，否则落 `/tmp/qinghuabu-runtime`（无服务器形态） |

> 大模型密钥可走 env 预设，也可走页面配置（后者优先，适合逐客户交付）。TTS 密钥可走 env，未配置时用内置演示密钥池（转公开前必须轮换）。

## 四、启动

**开发模式**（沙箱/本机）：
```bash
bun install
bun run dev          # http://localhost:3000，dev.log 实时日志
```

**生产模式**（standalone，推荐交付形态）：
```bash
bun run build                            # 产 .next/standalone（postbuild 自动拷入 static + public）
node .next/standalone/server.js         # 单机直接起服；或走下面的交付包链：
bash scripts/build-zcode-stage.sh       # 产 .zcode-site/stage（standalone + public/var/doc + start.sh）
python3 scripts/build_delivery_package.py   # 产 download/*-delivery.zip（内含 start.sh）
# 部署机上（交付包形态）：
unzip qinghuabu-teaching-workbench-v1.0.0-delivery.zip && cd qinghuabu-teaching-workbench
export PORT=3000                         # 或用反代
bash start.sh                            # 内部 exec node server.js（自动处理只读卷回退）
```

## 五、反向代理（对外只暴露一个端口）

Caddy 最小示例：
```
example.com {
    reverse_proxy localhost:3000
}
```
Nginx 最小示例：
```
location / { proxy_pass http://127.0.0.1:3000; proxy_set_header Host $host; proxy_http_version 1.1; }
```
> WebSocket 当前未使用（全部交互为 HTTP API），无需 upgrade 配置。

## 六、无服务器平台部署（Vercel / Bolt 等）

> 2026-12-06 R6 落地：旧代码假设「cwd = 可写项目根」，无服务器平台（Vercel 函数包根 `/var/task` 只读）下 mkdir 直接 ENOENT（用户实报：`mkdir '/var/task/public/pic'`、`mkdir '/var/task/var/handoff'`），截图存档/题目存档/音频落盘全链路断裂。现由 `server/runtimeStorage.js` 统一治理，业务代码零感知。

| 项 | 行为 |
|---|---|
| 可写根判定 | 真实写探测（非 env 猜测）：`RUNTIME_DATA_ROOT` 显式覆盖 → cwd 可写且含 package.json（dev/自托管/standalone）→ `/tmp/qinghuabu-runtime` 兑底 |
| 写读同根 | 截图/handoff/board-result/deliverable/音频全部写方与 `/api/asset` 读方同根，任何平台不漂移（dev 路径与旧版完全一致，零迁移） |
| repo 只读资产 | 字体/播放器模板/知识库/package.json 走 cwd 相对读，`outputFileTracingIncludes` 已显式随函数包分发（Vercel 包内可见） |
| dev 域名 | allowedDevOrigins 已整体移除（未配置 = 仅告警不拦截），任何预览网关/反代域名均可访问 |

**已知物理限制（如实披露）**：`/tmp` 跨实例不共享、冷启动清空——单实例连续操作整条业务流可用
（拍题→生成→配音→交付在同一热实例内闭环）；**跨实例/重启持久化需接外部存储**
（Vercel Blob/KV、S3 等），属后续施工项（接入点：落盘层换持久卷 + `RUNTIME_DATA_ROOT` 指向，业务代码零改动）。

部署后验收（3 分钟）：
1. `curl -s https://<域名>/api/health` → `"ok":true`
2. 工作台第 1 步拍题 → 截图存档不再报 ENOENT
3. F12 网络面板：`POST /api/screenshot` 与 `GET /pic/shot-*.jpg` 均 200

## 七、目录职责

| 目录 | 职责 | 运行时写入 |
|---|---|---|
| `src/` | 前端组件 + 服务层（agent-b-v2 技能包/check-agent/共享 lib） | 否 |
| `server/` | /api 路由的业务 handler（Node 风格，经 compat 层接入，共 16 个 js；路由 12 条 /api + /deliverable 档服务 1 条） | 否 |
| `public/row-player.html` | 板书播放器单文件（自包含，不走构建；三胞胎机制守护） | 否 |
| `public/audio-cache/` | TTS 合成缓存（md5 命名，跨项目复用） | 是 |
| `public/pic/` | 题目截图 | 是 |
| `var/handoff/` `var/deliverable/` | 交接档与交付物实体（current.json 指针 + 时间戳档） | 是 |
| `doc/` | 文档 + 运行期领域知识库 knowledge-a.compact.json（识别链路读取） | 否（只读） |

> `server/productionServer.js`（Vue 时代遗留死文件）已随 2026-12-01 纯净包清理删除，Next 部署不使用。

## 八、验收口径（收工六步之"测试通过/验证无误"）

1. **健康检查**：`curl -s :3000/api/health` → `{"ok":true,"status":"healthy","service":"qinghuabu-nextjs",...}`（service 名以 `src/app/api/health/route.ts:11` 为准，不带 `-dev` 后缀）
2. **TTS 配置**：`curl -s :3000/api/tts/info` → `keyCount` 与部署密钥数一致
3. **黄金路径**（浏览器）：输入题目 → 识别落位 → 生成执行表 → 一键语音 → 生成交付单页 → 下载标准交付包
4. **成品包验收**：解压 → 核对 manifest.json md5 → 双击 `board/*.html` 离线播放（音频在）
5. **程序包验收**：解压 delivery.zip → `bash start.sh` 起服 → 回归 1-3

## 九、运维 FAQ

- **TTS 报限流/并发**：免费档有并发限制；多枚 key 自动轮询，批量合成已按 3 并发波次推进，勿调高。
- **交付物被清了**：`/api/cleanup` 按档引用保活清理 audio-cache/pic/board-result；误清后重走交付链路即恢复（export 对缺失资源如实披露进 manifest.missing）。
- **板书字体不对**：字体已本地化（`public/fonts/` 本地 TTF + `board-local.css`，零 CDN 依赖）；交付包内含 `board/fonts/`，解压后若字体异常先检查包完整性（manifest md5）。
- **改了播放器**：`public/row-player.html` 是唯一真身，改后交付物模板随 renderDeliverableHtml 生效；var/deliverable 内嵌副本不回写。
- **无服务器上存档丢了**：/tmp 冷启动即清，属平台物理限制（§六）；不报错只丢档 = 正常形态；要持久接 Blob/KV（后续施工项）。报 ENOENT = 部署的还是旧代码（R6 之前的提交），拉最新分支。
- **沙箱网关**：本仓开发环境经 Caddy 网关（XTransformPort 查询参数机制），生产部署无此层。

---
*本文件随交付链路变更同步更新；变更记录见 `doc/变更树.md`，施工进展见 `doc/sop/07-施工进展图.mmd`，问题清单见 `doc/问题清单.md`。*
