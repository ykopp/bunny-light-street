#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
export PORT=5213
address="http://127.0.0.1:$PORT/"
read_homepage() {
  curl --noproxy '*' --connect-timeout 1 --max-time 2 -s "$address"
}
if page=$(read_homepage); then
  if [[ "$page" == *'<title>小兔的光波大街</title>'* ]]; then
    echo "已打开运行中的版本。更新时请先在旧窗口按 Control+C 停止服务。"
    open http://localhost:5213/
    exit $?
  fi
  echo "5213 端口已被占用，请先关闭原服务。"
  exit 1
fi
if ! command -v node >/dev/null; then
  echo '请先安装 Node.js 22.12 或更新版本。'
  exit 1
fi
if [[ -f package.json ]]; then
  if [[ ! -x node_modules/.bin/vite ]] || ! node -e "process.exit(require('./package.json').devDependencies.vite===require('./node_modules/vite/package.json').version?0:1)"; then
    npm ci || exit 1
  fi
  npm run build || exit 1
fi
[[ -f dist/index.html ]] || exit 1
echo '此入口用于可信家庭网络，只分享游戏成品。按 Control+C 停止。'
if local_name=$(scutil --get LocalHostName 2>/dev/null); then
  echo "同一网络可打开 http://${local_name}.local:5213/"
fi
(
  for attempt in {1..60}; do
    if page=$(read_homepage) && [[ "$page" == *'<title>小兔的光波大街</title>'* ]]; then
      open http://localhost:5213/
      break
    fi
    sleep 0.25
  done
) &
exec node scripts/serve.mjs --lan
