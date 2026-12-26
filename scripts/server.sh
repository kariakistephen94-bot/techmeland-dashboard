#!/bin/zsh
# Runs Techmeland on a server over SSH. `.run/server` holds the login, e.g. root@203.0.113.5.
#   scripts/server.sh deploy     copy the code, build it there and restart
#   scripts/server.sh settings   copy .env.local and gateway/.env there and restart
#   scripts/server.sh status | logs | stop | start
set -eu
cd "${0:A:h}/.."
SERVER="$(<.run/server)"; DIR=/opt/techmeland
on() { ssh -o BatchMode=yes -o ConnectTimeout=15 "$SERVER" "$@"; }
# `.run/app-url` holds the public address once there is one, e.g. https://dashboard.example.com.
URL="$(cat .run/app-url 2>/dev/null || true)"
dc() { on "cd $DIR/app/deploy && APP_URL='$URL' docker compose $*"; }
code() { on "mkdir -p $DIR/app"; rsync -az --delete --exclude-from=- ./ "$SERVER:$DIR/app/" <<< $'node_modules\n.next*\n.env*\n.git\n.run\n.DS_Store\n/leads\n/gateway/auth_state\n/gateway/data\n*.tsbuildinfo'; }
settings() {
  # Written into the existing file, not swapped: a running container keeps hold of the file it was started with.
  local put="umask 077; mkdir -p $DIR/private/state; cat >"
  on "$put $DIR/private/web.env" < .env.local; on "$put $DIR/private/gateway.env" < gateway/.env
  on "cd $DIR/private && chown -R 10001:10001 web.env gateway.env state && chmod 700 . state && chmod 600 web.env gateway.env"
}
case "${1:-}" in
  code) code;;
  build) dc build;;
  deploy) code; dc build; dc up -d;;
  settings-only) settings;;
  settings) settings; dc restart;;
  status) dc ps;;
  logs) dc logs --tail "${2:-60}";;
  stop) dc stop;;
  start) dc up -d;;
  *) echo "Use: deploy, settings, status, logs, stop or start"; exit 1;;
esac
