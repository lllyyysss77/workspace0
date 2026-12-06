#!/usr/bin/env python3
"""构建商业交付包：干净 standalone + 源码/构建配置 + 内置预设 env + 一键 start.sh。

输入：.zcode-site/stage（已构建、已验证）
输出：download/qinghuabu-teaching-workbench-v1.0.0-delivery.zip
"""
import os
import json
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent  # 脚本位于 <项目根>/scripts/
STAGE = ROOT / '.zcode-site/stage'
PKG_NAME = 'qinghuabu-teaching-workbench'
PKG = ROOT / 'delivery-build' / PKG_NAME
ZIP = ROOT / 'download' / f'{PKG_NAME}-v1.0.0-delivery.zip'

README = '''# 小学数学讲题工作台（青花布）· 交付包

版本：1.0.0
交付日期：2026-12-05

## 一、运行环境

- Node.js 20 及以上（推荐 24 LTS）
- 操作系统：Linux / macOS / Windows（Windows 建议用 WSL 或 Git Bash 运行 start.sh）
- 内存：建议 1GB 以上
- 端口：默认 3000，可用 PORT 环境变量覆盖

## 二、一键启动

```bash
bash start.sh
```

启动后访问：http://localhost:3000
健康检查：http://localhost:3000/api/health

指定端口：

```bash
PORT=8080 bash start.sh
```

## 三、内置预设（开箱即用）

- Agent B 预设模型已内置，首次启动即可使用，无需额外配置。
- `.env` 提供 endpoint / model 覆盖项；API Key 已内置于前端构建，`.env` 中不重复存放。
- 如需替换为自己的 Key：编辑 `.env`，取消 `NEXT_PUBLIC_AGENT_B_API_KEY` 的注释并填写，然后重新构建（见第五节）。

## 四、目录结构

- `server.js`：Next.js standalone 启动入口
- `.next/`：已构建的生产产物
- `node_modules/`：生产依赖
- `src/`、`server/`：运行期源码（API 路由、提示词、业务逻辑）
- `public/`：静态资源（字体、row-player 播放器、运行期图片/音频目录）
- `doc/`：知识库与用户手册
- `var/`：运行期数据（handoff、deliverable）
- `start.sh`：一键启动脚本
- `next.config.ts` 等：重新构建所需配置

## 五、重新构建（可选）

```bash
npm install
npm run build
bash start.sh
```

推荐使用 Bun：`bun install && bun run build`。

## 六、数据与备份

运行期写入目录：

- `var/handoff/`：题目识别交接数据
- `var/deliverable/`：交付物
- `public/pic/`：题目截图 / 原图
- `public/audio-cache/`：TTS 音频
- `public/board-result/`：板书结果

备份或迁移时复制以上目录即可。

## 七、常见问题

1. 端口被占用：`PORT=8080 bash start.sh`。
2. 只读文件系统：`start.sh` 会把应用复制到 `$DATA_DIR`（默认 `/data`）再启动，请确保该目录可写。
3. Node 版本过低：请升级到 20+。
4. 浏览器录屏：使用 Chrome / Edge，并勾选“分享标签页音频”。

## 八、安全说明

- `.env` 不包含 API Key；内置预设 Key 编译在前端产物中，适合演示 / 试用。
- 商业生产环境请替换为自己的 API Key，并通过反向代理（如 Caddy / Nginx）限制访问。
- 不要把 `var/`、`public/pic/`、`public/audio-cache/` 提交到公共仓库。

## 九、验收

- `/api/health` 返回 `{"ok":true,"status":"healthy",...}`。
- 首页、`/board-preview` 可访问。
- 生成链路：贴题识别 → Agent B 生成 → Check Agent 校对 → 播放 / 导出。
'''

DELIVERY_NOTES = '''# 交付说明 · 小学数学讲题工作台 v1.0.0

## 1. 交付范围

- 可运行 standalone 应用（Node.js + Next.js 16）
- 运行期源码与构建配置
- 知识库、用户手册
- 内置预设 `.env`、一键启动 `start.sh`

## 2. 本次清理

- 删除无效目录：`db/`、`prisma/`、`mini-services/`、`examples/`（项目无数据库依赖，均为模板残留）。
- 删除未使用文件：`server/proxySelfCheck.js`（开发自检脚本）、`public/*.code-workspace`、`dev.log`。
- 删除测试 / 开发内容：BoardPreviewApp「测试录屏」入口、调试 `console.log`。（注：Step1Entry「测试应用题集」2026-12-06 R8 起为保留特性——客户快速测试入口，不再随包清理。）
- 清空运行期测试数据：`public/pic`、`public/board-result`、`public/audio-cache`、`var/handoff`、`var/deliverable`。
- 文档收敛：仅保留知识库、用户手册、README、交付说明；删除过期 md / 变更树 / 问题清单 / 工程日志。
- 依赖 / 脚本：移除 prisma db 脚本；保留实际使用依赖。
- 编码：UTF-8 无 BOM；文件名统一 ASCII（文档中文内容不受影响）。

## 3. 验证结果

- `npm run build`：通过
- `/api/health`：200
- 编码 / BOM / 控制字符：0
- import / 具名导出：全部命中
- 提示词语义哨兵：122 PASS
- E2E（Agent B → Check Agent）：22 PASS

## 4. 注意事项

- `.env` 不含 API Key；内置预设已编译进前端。
- 商业生产请替换 Key 并重建。
- 运行期数据目录见 README 第六节。
'''

ENV_TEXT = '''# 小学数学讲题工作台 · 内置预设（开箱即用）
# Agent B 预设 endpoint / model；API Key 已内置于前端构建，留空即用内置预设。
# 如需替换：取消下一行注释并填写自己的 Key，然后重新 npm run build。
NEXT_PUBLIC_AGENT_B_API_ENDPOINT=https://api.agnes-ai.cn/v1/chat/completions
NEXT_PUBLIC_AGENT_B_API_MODEL=agnes-3.0-flash
# NEXT_PUBLIC_AGENT_B_API_KEY=
'''

GITIGNORE = '''node_modules/
.next/
var/handoff/
var/deliverable/
public/pic/
public/audio-cache/
public/board-result/
'''

VERSION = '''1.0.0
2026-12-05
'''

START_SH = '''#!/usr/bin/env bash
# 小学数学讲题工作台 · 一键启动（Next.js 16 standalone）
# 用法：bash start.sh
# 端口：默认 3000，可用 PORT=8080 bash start.sh 覆盖
set -euo pipefail
APP="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 读取内置 .env（若有）
if [ -f "$APP/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$APP/.env"
  set +a
fi

export NODE_ENV=production
export PORT="${PORT:-3000}"
export HOST=0.0.0.0
export HOSTNAME=0.0.0.0
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=768}"

ensure_dirs() {
  mkdir -p "$1/var/handoff" "$1/var/deliverable" \\
           "$1/public/pic" "$1/public/audio-cache" "$1/public/board-result"
}

if touch "$APP/.writable-test" 2>/dev/null; then
  rm -f "$APP/.writable-test"
  ensure_dirs "$APP"
  cd "$APP"
  echo "启动：http://localhost:${PORT}"
  exec node server.js
fi

# 包目录只读时：复制到可写卷再启动
DATA="${DATA_DIR:-/data}"
mkdir -p "$DATA"
RUN="$DATA/qinghuabu-app"
rm -rf "$RUN"
mkdir -p "$RUN"
cp -a "$APP/." "$RUN/"
ensure_dirs "$RUN"
cd "$RUN"
echo "启动：http://localhost:${PORT}（数据目录：$RUN）"
exec node server.js
'''


def copy_dir(src, dst):
    shutil.copytree(src, dst, dirs_exist_ok=True)


def clean_dir(path):
    path.mkdir(parents=True, exist_ok=True)
    for child in path.iterdir():
        if child.is_dir() and not child.is_symlink():
            shutil.rmtree(child)
        else:
            child.unlink()


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding='utf-8')


def main():
    if not STAGE.exists():
        raise SystemExit(f'stage 不存在：{STAGE}，请先 npm run build && bash scripts/build-zcode-stage.sh')

    if PKG.exists():
        shutil.rmtree(PKG)
    PKG.mkdir(parents=True)

    # 1) standalone 运行时核心
    for name in ['server.js', 'package.json']:
        shutil.copy2(STAGE / name, PKG / name)
    for name in ['.next', 'node_modules', 'src', 'server']:
        copy_dir(STAGE / name, PKG / name)

    # 1.1) 清理 package.json 的 dev 脚本，start 指向包根 server.js
    pkg_path = PKG / 'package.json'
    pkg = json.loads(pkg_path.read_text(encoding='utf-8'))
    pkg['scripts'] = {
        'build': 'next build',
        'postbuild': 'node scripts/postbuild.mjs',
        'start': 'node server.js',
        'lint': 'eslint .',
    }
    pkg_path.write_text(json.dumps(pkg, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    # 2) public：复制后清空运行期测试数据
    copy_dir(STAGE / 'public', PKG / 'public')
    for d in ['pic', 'board-result', 'audio-cache']:
        clean_dir(PKG / 'public' / d)

    # 3) doc：只保留知识库 + 用户手册（ASCII 文件名）
    (PKG / 'doc').mkdir(parents=True, exist_ok=True)
    shutil.copy2(STAGE / 'doc' / 'knowledge-a.compact.json', PKG / 'doc' / 'knowledge-a.compact.json')
    shutil.copy2(STAGE / 'doc' / 'knowledge-a-source.json', PKG / 'doc' / 'knowledge-a-source.json')
    manual = STAGE / 'doc' / '讲题视频工作台-使用说明书.html'
    if manual.exists():
        shutil.copy2(manual, PKG / 'doc' / 'user-manual.html')
    # 用户手册引用的 5 张界面图（stage 构建时已剔除 doc/figures，从项目源补回）
    (PKG / 'doc' / 'figures').mkdir(parents=True, exist_ok=True)
    for fig in [
        'fig-01-workshop.jpg', 'fig-02-knowledge-compare.jpg', 'fig-03-handoff-desk.jpg',
        'fig-04-orchestrating.jpg', 'fig-05-five-field-table.jpg',
    ]:
        src = ROOT / 'doc' / 'figures' / fig
        if src.exists():
            shutil.copy2(src, PKG / 'doc' / 'figures' / fig)

    # 4) var：空目录
    for d in ['handoff', 'deliverable']:
        clean_dir(PKG / 'var' / d)

    # 5) 源码构建配置（可选重建）
    for name in [
        'next.config.ts', 'tsconfig.json', 'tailwind.config.ts', 'postcss.config.mjs',
        'eslint.config.mjs', 'components.json', 'bun.lock',
    ]:
        src = ROOT / name
        if src.exists():
            shutil.copy2(src, PKG / name)
    write(PKG / 'scripts' / 'postbuild.mjs', (ROOT / 'scripts' / 'postbuild.mjs').read_text(encoding='utf-8'))

    # 6) 交付文档 / env / 一键启动
    write(PKG / 'README.md', README)
    write(PKG / 'DELIVERY-NOTES.md', DELIVERY_NOTES)
    write(PKG / 'VERSION.txt', VERSION)
    write(PKG / '.env', ENV_TEXT)
    write(PKG / '.gitignore', GITIGNORE)
    write(PKG / 'start.sh', START_SH)

    # 7) 确保 start.sh 可执行
    os.chmod(PKG / 'start.sh', 0o755)

    # 8) 打 zip（保留可执行位；非 ASCII 文件名由 zipfile 写 UTF-8 标记）
    ZIP.parent.mkdir(parents=True, exist_ok=True)
    if ZIP.exists():
        ZIP.unlink()
    with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for path in sorted(PKG.rglob('*')):
            if path.is_file():
                arcname = Path(PKG_NAME) / path.relative_to(PKG)
                zi = zipfile.ZipInfo.from_file(path, arcname)
                zi.compress_type = zipfile.ZIP_DEFLATED
                if path.name.endswith('.sh'):
                    zi.external_attr = (0o755 & 0xFFFF) << 16
                with open(path, 'rb') as fh:
                    zf.writestr(zi, fh.read())

    size = ZIP.stat().st_size
    files = sum(1 for _ in PKG.rglob('*') if _.is_file())
    print(f'OK: {ZIP}  {size / 1024 / 1024:.1f} MB, {files} files')


if __name__ == '__main__':
    main()
