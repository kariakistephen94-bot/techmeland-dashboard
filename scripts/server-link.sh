#!/bin/zsh
# Keeps a private connection open so http://localhost:<port> on this Mac shows Techmeland on the server. Started by production.sh.
SERVER="$1"; PORT="$2"; child=0
trap 'kill $child 2>/dev/null; exit 0' TERM INT HUP
while true; do
  ssh -N -o BatchMode=yes -o ConnectTimeout=15 -o ExitOnForwardFailure=yes -o ServerAliveInterval=15 -o ServerAliveCountMax=3 -L "127.0.0.1:$PORT:127.0.0.1:3110" "$SERVER" &
  child=$!; wait $child; sleep 3
done
