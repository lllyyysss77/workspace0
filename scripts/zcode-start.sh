#!/usr/bin/env bash
# ZCode Sites start.sh — 青花布小学数学讲题工作台（Next.js 16 standalone）
# 说明：standalone server.js 启动时会 process.chdir(__dirname)，
#       因此所有运行期写入（var/、public/pic|audio-cache|board-result）
#       都落在本包根目录，必须保证该目录可写。
set -euo pipefail
APP="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

export NODE_ENV=production
export PORT="${PORT:-3000}"
# 不同框架读取的绑定地址变量不同，全部设置
export HOST=0.0.0.0 HOSTNAME=0.0.0.0
# 实例 1GB 内存，为非堆内存留余量
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=768}"

# 运行期写入目录
ensure_dirs() {
  mkdir -p "$1/var/handoff" "$1/var/deliverable" \
           "$1/public/pic" "$1/public/audio-cache" "$1/public/board-result"
}

if touch "$APP/.writable-test" 2>/dev/null; then
  # 包目录可写：原地启动（zcode-site check / 本地运行走此分支）
  rm -f "$APP/.writable-test"
  ensure_dirs "$APP"
  cd "$APP"
  exec node server.js
fi

# /app 只读（云端可能形态）：整包复制到可写卷 $DATA_DIR 再启动
DATA="${DATA_DIR:-/data}"
mkdir -p "$DATA"
RUN="$DATA/app"
rm -rf "$RUN"
mkdir -p "$RUN"
cp -a "$APP/." "$RUN/"
ensure_dirs "$RUN"
cd "$RUN"
exec node server.js
