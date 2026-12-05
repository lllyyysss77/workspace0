#!/usr/bin/env bash
# dev-keeper.sh —— 讲题工作台（Next.js dev :3000）保活脚本
#
# 两层保活的第 1 层（沙箱内存活期）：
#   守护循环每 INTERVAL 秒做一次健康检查，服务挂了自动清理残留并拉起。
# 第 2 层（跨沙箱回收）由定时巡检任务调用 `ensure` 完成。
#
# 用法:
#   dev-keeper.sh start     启动守护循环（应配合 setsid 脱离终端；已在跑则提示）
#   dev-keeper.sh ensure    单次检查：健康则不动，不健康则拉起（供定时任务/手动）
#   dev-keeper.sh status    查看守护与服务器状态
#   dev-keeper.sh restart   手动重启 dev server
#   dev-keeper.sh stop      停止守护循环（dev server 保持运行）
#   dev-keeper.sh down      停止守护循环并关闭 dev server
set -u

ROOT="/home/z/my-project"
BIN_DIR="$ROOT/scripts/zcode"
DEV_LOG="$BIN_DIR/dev-server.log"
KEEPER_LOG="$BIN_DIR/dev-keeper.log"
PIDFILE="$BIN_DIR/dev-keeper.pid"
LOCK="$BIN_DIR/dev-keeper.lock"
HEALTH_URL="http://localhost:3000/api/health"
INTERVAL=15
STARTUP_TIMEOUT=90
# 命中这些关键字的进程视为 dev server（注意别包含本脚本名，避免自杀）
DEV_PATTERNS=("next dev -p 3000" "next-server")

log() { echo "$(date '+%F %T') $*" >> "$KEEPER_LOG"; }

healthy() { curl -sf --max-time 5 "$HEALTH_URL" >/dev/null 2>&1; }

kill_dev() {
  local p
  for p in "${DEV_PATTERNS[@]}"; do pkill -f "$p" 2>/dev/null || true; done
  sleep 1
  for p in "${DEV_PATTERNS[@]}"; do pkill -9 -f "$p" 2>/dev/null || true; done
  sleep 1
}

wait_healthy() {
  local i
  for i in $(seq 1 "$STARTUP_TIMEOUT"); do
    healthy && return 0
    sleep 1
  done
  return 1
}

start_dev() {
  # flock 防止守护循环与定时巡检并发拉起两台
  (
    flock -w 60 9 || exit 1
    if healthy; then
      log "start_dev: 服务已健康，无需拉起"
      exit 0
    fi
    log "start_dev: 健康检查失败，清理残留进程后拉起"
    kill_dev
    cd "$ROOT" || exit 1
    setsid nohup bun run dev >> "$DEV_LOG" 2>&1 &
    log "start_dev: 已执行 bun run dev，等待就绪（最多 ${STARTUP_TIMEOUT}s）"
    if wait_healthy; then
      log "start_dev: ✅ dev server 已就绪 ($HEALTH_URL)"
      exit 0
    fi
    log "start_dev: ❌ 等待超时，未能就绪，请查看 $DEV_LOG"
    exit 1
  ) 9>>"$LOCK"
}

keeper_running() {
  [ -f "$PIDFILE" ] || return 1
  local pid
  pid=$(cat "$PIDFILE" 2>/dev/null) || return 1
  [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null
}

cmd_start() {
  if keeper_running; then
    echo "keeper 已在运行 (pid $(cat "$PIDFILE"))，无需重复启动"
    return 0
  fi
  echo $$ > "$PIDFILE"
  log "keeper: 守护循环启动 (pid $$, 每 ${INTERVAL}s 巡检)"
  echo "keeper 已启动 (pid $$)，日志: $KEEPER_LOG"
  start_dev || true
  while true; do
    sleep "$INTERVAL"
    healthy || { log "keeper: 巡检发现服务不可用"; start_dev || true; }
  done
}

cmd_ensure() {
  if healthy; then
    echo "HEALTHY"
    return 0
  fi
  echo "DOWN，尝试拉起..."
  if start_dev; then
    echo "RECOVERED"
    return 0
  fi
  echo "FAILED"
  return 1
}

cmd_status() {
  if keeper_running; then
    echo "keeper  : 运行中 (pid $(cat "$PIDFILE")，每 ${INTERVAL}s 巡检)"
  else
    echo "keeper  : 未运行"
  fi
  if healthy; then
    echo "dev     : 健康"
    curl -s --max-time 5 "$HEALTH_URL" | head -c 200
    echo
  else
    echo "dev     : 不可用"
    ss -ltnp 2>/dev/null | grep ':3000' || echo "端口 3000 无监听"
  fi
  echo "--- keeper 最近日志 ---"
  tail -n 5 "$KEEPER_LOG" 2>/dev/null || echo "(无日志)"
}

cmd_restart() {
  log "restart: 手动重启 dev server"
  kill_dev
  start_dev
}

cmd_stop() {
  if keeper_running; then
    kill "$(cat "$PIDFILE")" 2>/dev/null || true
    rm -f "$PIDFILE"
    log "keeper: 已停止（dev server 保持运行）"
    echo "keeper 已停止（dev server 保持运行）"
  else
    echo "keeper 未在运行"
  fi
}

cmd_down() {
  cmd_stop
  log "down: 关闭 dev server"
  kill_dev
  echo "dev server 已关闭"
}

case "${1:-}" in
  start) cmd_start ;;
  ensure) cmd_ensure ;;
  status) cmd_status ;;
  restart) cmd_restart ;;
  stop) cmd_stop ;;
  down) cmd_down ;;
  *) echo "用法: $0 {start|ensure|status|restart|stop|down}" >&2; exit 2 ;;
esac
