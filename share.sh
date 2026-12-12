#!/bin/bash
# Start VectorCraft locally and open a temporary public HTTPS URL (no account needed).
# Keep this window open while you use it; Ctrl+C stops both the server and the tunnel.
cd "$(dirname "$0")" || exit 1
PORT="${1:-8770}"

# cloudflared is not committed; fetch it on first use.
if [ ! -x ./cloudflared ]; then
  case "$(uname -m)" in
    arm64) CF=arm64 ;;
    *)     CF=amd64 ;;
  esac
  echo "Downloading cloudflared ($CF)…"
  curl -sL -o /tmp/cloudflared.tgz \
    "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-darwin-$CF.tgz" || exit 1
  tar -xzf /tmp/cloudflared.tgz -C . cloudflared && chmod +x cloudflared || exit 1
fi

python3 serve.py "$PORT" >/tmp/vectorcraft-server.log 2>&1 &
SERVER_PID=$!

./cloudflared tunnel --url "http://127.0.0.1:$PORT" --no-autoupdate >/tmp/vectorcraft-tunnel.log 2>&1 &
TUNNEL_PID=$!

cleanup() { kill "$SERVER_PID" "$TUNNEL_PID" 2>/dev/null; }
trap cleanup EXIT INT TERM

URL=""
for _ in $(seq 1 45); do
  URL=$(grep -oE "https://[a-z0-9-]+\.trycloudflare\.com" /tmp/vectorcraft-tunnel.log | head -1)
  [ -n "$URL" ] && break
  sleep 1
done

if [ -n "$URL" ]; then
  echo
  echo "  VectorCraft 已上線：$URL"
  echo "  （保持呢個視窗開住；Ctrl+C 就停。Mac 睡眠會斷線。）"
  echo
else
  echo "開唔到 tunnel，詳情：/tmp/vectorcraft-tunnel.log"
  exit 1
fi

wait "$TUNNEL_PID"
