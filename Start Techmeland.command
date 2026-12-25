#!/bin/zsh -l
cd "${0:A:h}" || exit 1
scripts/production.sh start && open "http://localhost:3110"
echo; echo "You can close this window."
