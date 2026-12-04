#!/usr/bin/env bash
# 组装 ZCode Sites stage：从 .next/standalone 挑选运行必需物，排除敏感/无关内容。
# 用法: bash /home/z/my-project/scripts/zcode/build_stage.sh
set -euo pipefail

ROOT="/home/z/my-project"
SRC="$ROOT/.next/standalone"
STAGE="$ROOT/.zcode-site/stage"

rm -rf "$STAGE"
mkdir -p "$STAGE"

echo "[stage] 复制 standalone（含排除项）..."
rsync -a \
  --exclude '.env' \
  --exclude '.env.*' \
  --exclude 'upload/' \
  --exclude 'download/' \
  --exclude 'skills/' \
  --exclude 'data/' \
  --exclude '.next/cache/' \
  --exclude 'var/' \
  --exclude 'public/audio-cache/' \
  --exclude 'public/pic/' \
  --exclude 'public/board-result/' \
  --exclude 'node_modules/@img/sharp-libvips-linuxmusl-x64' \
  "$SRC/" "$STAGE/"

# start.sh 由 write_start_sh 步骤单独写入（见 zcode/start_sh）——这里只做占位校验
if [ ! -f "$STAGE/start.sh" ]; then
  echo "[stage] 提示: start.sh 尚未写入，稍后由独立步骤添加"
fi

echo "[stage] 体积: $(du -sh "$STAGE" | cut -f1)  文件数: $(find "$STAGE" -type f | wc -l)"
echo "[stage] 残留 .env 检查: $(find "$STAGE" -name '.env*' | wc -l) 个"
echo "[stage] 最大文件 top5:"
find "$STAGE" -type f -size +5M -exec ls -lh {} \; | awk '{print $5, $9}' | sort -rh | head -5
echo "[stage] 符号链接检查（应为 0）:"
find "$STAGE" -type l | wc -l
