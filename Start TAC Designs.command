#!/bin/sh
set -eu
cd "$(dirname "$0")"
PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
node_bin="./runtime/node-$(uname -m)"
if [ ! -x "$node_bin" ]; then
  node_bin=node
fi
if ! command -v "$node_bin" >/dev/null 2>&1; then
  printf '%s\n' 'TAC Designs needs Node.js. Extract the full release or get Node.js from https://nodejs.org/' >&2
  exit 1
fi
exec "$node_bin" launch.cjs
