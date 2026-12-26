#!/bin/zsh -l
cd "${0:A:h}" || exit 1
scripts/production.sh start && open "$(scripts/production.sh url)"
echo; echo "You can close this window."
