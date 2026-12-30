#!/bin/sh
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if command -v node >/dev/null && node -e 'process.exit(Number(process.versions.node.split(".")[0]) < 18 ? 1 : 0)'; then
    exec node ./Server/rooms.mjs --open
fi
if command -v python3 >/dev/null; then
    exec python3 ./Server/local.py --open
fi
echo "请安装 Node.js 18 或更新版本，或者使用已装 Python 3 的电脑。"
exit 1

