#!/bin/sh
# Install this repo's safety hooks into your local git. Run once after cloning:
#   sh scripts/install-git-hooks.sh
# pre-push: blocks direct pushes to the production branch and to main.
set -e
hooks=$(git rev-parse --git-path hooks)
mkdir -p "$hooks"
cp scripts/git-hooks/pre-push "$hooks/pre-push"
chmod +x "$hooks/pre-push"
echo "Installed $hooks/pre-push (blocks pushes to claude/relaxed-galileo-vspgn and main)"
