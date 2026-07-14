#!/bin/sh
set -eu
DIR=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
node "$DIR/javascript/npc-ai-repair.js" "${1:-$DIR/shared/sample-damaged-npcs.json}"
