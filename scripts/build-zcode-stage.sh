#!/usr/bin/env bash
# 构建 ZCode Sites 发布 stage（只含运行所需，剔除整仓拷贝的杂物）
set -euo pipefail
# 脚本位于 <项目根>/scripts/，ROOT 由脚本位置推导（不再硬编码绝对路径）
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/.next/standalone"
STAGE="$ROOT/.zcode-site/stage"

# 0) R9 闸门：外链资产清零（用户明令硬规则——页面素材一律本地 public/，禁止 i.ibb.co 等
#    任何外部图床/CDN 引用；违规即中止组包，站点永不带外链资源上线）
python3 "$ROOT/scripts/check-external-assets.py"

rm -rf "$STAGE"
mkdir -p "$STAGE"

# 1) standalone 运行时核心
cp "$SRC/server.js"            "$STAGE/server.js"
cp "$SRC/package.json"         "$STAGE/package.json"
cp -a "$SRC/.next"             "$STAGE/.next"
cp -a "$SRC/node_modules"      "$STAGE/node_modules"
# src/ 与 server/ 统一取项目根源码：Turbopack standalone 会把源码文件原样带进产物，
# Webpack standalone 则整体打进 chunk、产物里没有这两个目录；统一从项目根取源，
# 保证两种打包器下 stage 布局一致（多余文件不被读取，惰性无害）
cp -a "$ROOT/src"              "$STAGE/src"
cp -a "$ROOT/server"           "$STAGE/server"

# 2) cwd 相对读取的运行期资源
# var/ 是 gitignore 产物，干净克隆 / 沙箱回收后不存在：组包前补齐空目录
# （应用运行期按「文件系统即存储、指针自愈」设计自建，这里只保证组包不挂）
mkdir -p "$ROOT/var/handoff" "$ROOT/var/deliverable"
cp -a "$SRC/public"            "$STAGE/public"     # fonts/row-player/pic/audio-cache/board-result
cp -a "$ROOT/var"              "$STAGE/var"        # handoff + deliverable 种子数据
cp -a "$ROOT/doc"              "$STAGE/doc"        # 知识库 knowledge-a.compact.json（运行期读取）

# 3) 清理 stage 内不该上云的内容（若 public/var/doc 里有垃圾）
rm -rf "$STAGE/doc/figures" 2>/dev/null || true

# 4) sharp 只留 linux-x64（glibc）变体，删 musl 变体瘦身（云端 Debian/glibc）
rm -rf "$STAGE/node_modules/@img/sharp-linuxmusl-x64" \
       "$STAGE/node_modules/@img/sharp-libvips-linuxmusl-x64" 2>/dev/null || true

# 5) start.sh（canonical 版本存 scripts/zcode-start.sh）
cp "$ROOT/scripts/zcode-start.sh" "$STAGE/start.sh"
chmod +x "$STAGE/start.sh"

echo "=== stage 构建完成 ==="
du -sh "$STAGE"
echo "文件数: $(find "$STAGE" -type f | wc -l)"
echo "顶层:"
ls "$STAGE"
