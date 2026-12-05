#!/usr/bin/env bash
# 解压部署包（后缀 .zip，实际是 tar 归档）到项目根目录。
# 根目录原有的 .env / .gitignore 会被归档覆盖，这里把原有内容合并回去。
set -euo pipefail

ROOT="/home/z/my-project"
ARCHIVE="${1:?usage: extract_package.sh <archive-path>}"

cd "$ROOT"
orig_env="$(cat .env 2>/dev/null || true)"
orig_gitignore="$(cat .gitignore 2>/dev/null || true)"

if ! tar -xf "$ARCHIVE" -C "$ROOT" --no-same-owner --no-same-permissions; then
  # 解压失败：把原文件恢复原样
  printf '%s\n' "$orig_env" > .env
  printf '%s\n' "$orig_gitignore" > .gitignore
  echo "解压失败，已恢复原有 .env / .gitignore" >&2
  exit 1
fi

# .env：归档里没有的变量（沙箱原有的 DATABASE_URL）追加回去
missing_env="$(
  printf '%s\n' "$orig_env" \
    | grep -v '^[[:space:]]*#' || true
)" || true
missing_env="$(
  printf '%s\n' "$missing_env" \
    | grep -v '^[[:space:]]*$' || true
)" || true
appended_env="$(
  printf '%s\n' "$missing_env" | while IFS= read -r line; do
    [ -z "$line" ] && continue
    key="${line%%=*}"
    grep -q "^${key}=" .env || printf '%s\n' "$line"
  done
)"
if [ -n "$appended_env" ]; then
  {
    printf '\n# --- 沙箱原有配置（解压时保留） ---\n'
    printf '%s\n' "$appended_env"
  } >> .env
fi

# .gitignore：沙箱原有的忽略规则保留（比较时忽略首尾的 "/"，/skills/ 与 skills/ 视为同一条）
norm_ignore() { printf '%s' "$1" | sed -E 's#^/##; s#/$##'; }
appended_ignore="$(
  printf '%s\n' "$orig_gitignore" | while IFS= read -r line; do
    [ -z "$line" ] && continue
    found=0
    while IFS= read -r existing; do
      [ "$(norm_ignore "$existing")" = "$(norm_ignore "$line")" ] && found=1 && break
    done < .gitignore
    if [ "$found" -eq 0 ]; then printf '%s\n' "$line"; fi
  done
)"
if [ -n "$appended_ignore" ]; then
  {
    printf '\n# --- 沙箱原有规则（解压时保留） ---\n'
    printf '%s\n' "$appended_ignore"
  } >> .gitignore
fi

echo "解压完成：$(find "$ROOT" -path "$ROOT/.git" -prune -o -path "$ROOT/skills" -prune -o -path "$ROOT/upload" -prune -o -type f -newer "$ARCHIVE" -print | wc -l) 个文件"
echo ".env 中补回的变量名："
printf '%s\n' "$appended_env" | sed -E 's/=.*$/=<redacted>/'
echo ".gitignore 中补回的规则："
printf '%s\n' "$appended_ignore"
