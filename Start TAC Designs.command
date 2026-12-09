#!/bin/sh
set -eu
PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  printf '%s\n' 'TAC Designs needs Node.js 20 or later. Get it from https://nodejs.org/' >&2
  exit 1
fi
url='http://127.0.0.1:41783/'
if /usr/bin/curl --silent --fail --max-time 1 "$url" >/dev/null 2>&1; then
  /usr/bin/open "$url"
  exit
fi
node transfer.cjs &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT HUP INT TERM
for count in 1 2 3 4 5 6 7 8 9 10; do
  if /usr/bin/curl --silent --fail --max-time 1 "$url" >/dev/null 2>&1; then
    /usr/bin/open "$url"
    printf '%s\n' 'TAC Designs is running. Close this window when you are finished.'
    wait "$server_pid"
    exit
  fi
  sleep .35
done
printf '%s\n' 'Could not start TAC Designs on this Mac.' >&2
exit 1
