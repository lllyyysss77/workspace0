#!/usr/bin/env bash
# 本地冒烟测试：用与云端完全一致的 start.sh 启动 stage，
# 验证健康检查、首页、运行期写盘是否落到 $DATA_DIR（而非 stage 内）。
set -u
STAGE="/home/z/my-project/.zcode-site/stage"
DATA="/tmp/zsite-data"
LOG="/tmp/zsite-smoke.log"

rm -rf "$DATA"
DATA_DIR="$DATA" PORT=3100 bash "$STAGE/start.sh" > "$LOG" 2>&1 &
SRV=$!
ok=0
for i in $(seq 1 45); do
  if curl -sf --max-time 3 http://localhost:3100/api/health >/dev/null 2>&1; then ok=1; break; fi
  sleep 1
done

echo "--- /api/health ---"
curl -s --max-time 5 http://localhost:3100/api/health; echo
echo "--- / ---"
curl -s -o /dev/null -w "HTTP %{http_code}  %{size_download} bytes\n" --max-time 30 http://localhost:3100/
echo "--- /api/handoff/list（触发 var/handoff 自建） ---"
curl -s --max-time 15 http://localhost:3100/api/handoff/list | head -c 300; echo
echo "--- /api/tts/info（stage 无 .env，预期 keyCount=0） ---"
curl -s --max-time 15 http://localhost:3100/api/tts/info | head -c 300; echo
echo "--- 静态资产抽查 ---"
curl -s -o /dev/null -w "row-player.html -> HTTP %{http_code}\n" --max-time 15 http://localhost:3100/row-player.html
curl -s -o /dev/null -w "fonts/board-local.css -> HTTP %{http_code}\n" --max-time 15 http://localhost:3100/fonts/board-local.css
curl -s -o /dev/null -w "board-result 经 rewrite -> HTTP %{http_code}\n" --max-time 15 http://localhost:3100/board-result/current.json
echo "--- DATA_DIR 落盘验证 ---"
find "$DATA" -maxdepth 3 | head -12
echo "--- stage 内误落盘检查（应无 var/data 目录内容） ---"
ls "$STAGE/var/" 2>/dev/null | head -5; ls "$STAGE/data" 2>/dev/null | head -5; echo "(检查完毕)"

kill "$SRV" 2>/dev/null
wait "$SRV" 2>/dev/null
if [ "$ok" = 1 ]; then echo "SMOKE OK"; else echo "SMOKE FAILED"; tail -n 40 "$LOG"; fi
