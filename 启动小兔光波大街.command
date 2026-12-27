#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
export PORT=5214
address="http://127.0.0.1:$PORT/"
read_homepage() {
  curl --noproxy '*' --connect-timeout 1 --max-time 2 -s "$address"
}
if page=$(read_homepage); then
  if [[ "$page" == *'<title>小兔的光波大街</title>'* ]]; then
    echo "已打开运行中的版本。更新时请先在旧窗口按 Control+C 停止服务。"
    open http://localhost:5214/
    exit $?
  fi
  echo "5214 端口已被占用，请先关闭原服务。"
  exit 1
fi
if ! command -v node >/dev/null || ! node -e 'const [maj,min]=process.versions.node.split(".").map(Number);process.exit(maj>22||maj===22&&min>=12?0:1)'; then
  echo '请安装 Node.js 22.12 或更新版本。试玩包也可直接打开「双击开始游戏.html」。'
  exit 1
fi
if [[ -f package.json ]]; then
  if [[ ! -x node_modules/.bin/vite ]] || ! node -e "process.exit(require('./package.json').devDependencies.vite===require('./node_modules/vite/package.json').version?0:1)"; then
    npm ci --ignore-scripts || exit 1
  fi
  npm run build || exit 1
fi
[[ -f dist/index.html ]] || { echo '请先完整解压试玩包。'; exit 1; }
echo '仅本机可以访问。按 Control+C 停止。'
(
  for attempt in {1..60}; do
    if page=$(read_homepage) && [[ "$page" == *'<title>小兔的光波大街</title>'* ]]; then
      open http://localhost:5214/
      break
    fi
    sleep 0.25
  done
) &
exec node scripts/serve.mjs
