#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
clang "$ROOT/c/npc_ai_repair.c" -o "$ROOT/macos/npc-ai-repair-c"
clang++ -std=c++17 "$ROOT/cpp/npc_ai_repair.cpp" -o "$ROOT/macos/npc-ai-repair-cpp"
if command -v swift >/dev/null 2>&1; then
  swiftc "$ROOT/ios/NpcAIRepair.swift" -o "$ROOT/macos/npc-ai-repair-swift"
fi
printf 'Built macOS C/C++'
if command -v swift >/dev/null 2>&1; then printf '/Swift'; fi
printf ' outputs.\n'
