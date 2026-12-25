#!/bin/zsh -l
cd "${0:A:h}" || exit 1
scripts/production.sh password
echo; echo "You can close this window."
